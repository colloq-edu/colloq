/**
 * Materialized Python harness for Trainers & Tests (`trainer_harness.py`).
 *
 * Security architecture — Two-Process Zygote Sandbox:
 * 1. At startup — BEFORE reading any job JSON, `hiddenChecks`, or `referenceCode` —
 *    PID 1 pre-imports `numpy` and `pandas` and forks a clean Zygote process
 *    connected via a private `AF_UNIX` control socketpair (`SCM_RIGHTS`).
 *    The Zygote's heap and stack NEVER contain `hiddenChecks` or `referenceCode`.
 * 2. For each test case (`openExamples` and `hiddenChecks`), PID 1 asks the Zygote
 *    to fork an ephemeral worker that closes the Zygote control socket, redirects
 *    OS `stdin`/`stdout` to `/dev/null`, `chdir("/work")`, and drops privileges to
 *    `nobody` (65534).
 * 3. Assertions (`openExamples`, `hiddenChecks`, `assert_allclose`, `assert_frame_equal`)
 *    execute EXCLUSIVELY in PID 1 (`root`), calling student functions/expressions via
 *    `RemoteSolutionProxy` over a custom zero-pickle `safe_pack` / `safe_unpack` wire
 *    protocol (`None`, `bool`, `int`, `float`, `complex`, `str`, `bytes`, `list`,
 *    `tuple`, `set`, `dict`, `np.ndarray`, `np.generic`, `pd.Index`, `pd.Series`,
 *    `pd.DataFrame`). Student code can never inspect `sys._getframe()`, `gc.get_objects()`,
 *    `/secret`, monkey-patch `np.testing`, return custom `__eq__` objects, or forge a
 *    verdict pipe.
 * 4. Supports single-job stdin mode, `--warm-daemon` persistent container pool mode,
 *    and Kubernetes `--broker-student` / `--broker-grade` split-Pod execution.
 */
import path from 'node:path'
import { createHash } from 'node:crypto'
import { dataDir } from '../../data-dir.js'
import { createAnchoredFilesystem } from '../../secure-files.js'

export const trainersDir = path.join(dataDir, 'trainers')
export const trainersFs = createAnchoredFilesystem(trainersDir)

export const TRAINER_HARNESS_SOURCE = String.raw`"""Colloq trainer Python unit-check harness (Zygote two-process sandbox)."""
import ast
import base64
import gc
import io
import json
import math
import os
import re
import resource
import shutil
import signal
import socket
import struct
import sys
import time
import traceback
import types

NOBODY = 65534
STDOUT_CAP = 16384
MAX_PACK_BYTES = 16 * 1024 * 1024
MAX_PACK_DEPTH = 32

# Pre-import numpy & pandas before Zygote fork so Copy-on-Write pages are warm.
try:
    import numpy as _NP
except Exception:
    _NP = None

try:
    import pandas as _PD
except Exception:
    _PD = None


# ---------------------------------------------------------------------------
# Zero-pickle binary serializer (safe_pack / safe_unpack)
# ---------------------------------------------------------------------------

class PackError(TypeError):
    pass


def _w_u32(buf, n):
    buf.write(struct.pack("<I", n))


def _w_bytes(buf, b):
    _w_u32(buf, len(b))
    buf.write(b)


def _w_str(buf, s):
    _w_bytes(buf, s.encode("utf-8", errors="surrogatepass"))


def _r_exact(buf, n):
    data = buf.read(n)
    if len(data) != n:
        raise PackError("Truncated packed payload")
    return data


def _r_u32(buf):
    return struct.unpack("<I", _r_exact(buf, 4))[0]


def _r_bytes(buf):
    n = _r_u32(buf)
    if n > MAX_PACK_BYTES:
        raise PackError("Packed field exceeds limit")
    return _r_exact(buf, n)


def _r_str(buf):
    return _r_bytes(buf).decode("utf-8", errors="replace")


def _pack_node(buf, obj, depth):
    if depth > MAX_PACK_DEPTH:
        raise PackError("Maximum nesting depth exceeded")
    if buf.tell() > MAX_PACK_BYTES:
        raise PackError("Packed value exceeds 16 MiB limit")

    if obj is None:
        buf.write(b"N")
        return
    if isinstance(obj, bool):
        buf.write(b"T" if obj else b"F")
        return
    if isinstance(obj, int) and type(obj) is int:
        buf.write(b"I")
        _w_str(buf, str(obj))
        return
    if isinstance(obj, float) and type(obj) is float:
        buf.write(b"D")
        buf.write(struct.pack("<d", obj))
        return
    if isinstance(obj, complex) and type(obj) is complex:
        buf.write(b"C")
        buf.write(struct.pack("<dd", obj.real, obj.imag))
        return
    if isinstance(obj, str) and type(obj) is str:
        buf.write(b"S")
        _w_str(buf, obj)
        return
    if isinstance(obj, (bytes, bytearray)) and type(obj) in (bytes, bytearray):
        buf.write(b"B")
        _w_bytes(buf, bytes(obj))
        return
    if type(obj) is list:
        buf.write(b"L")
        _w_u32(buf, len(obj))
        for item in obj:
            _pack_node(buf, item, depth + 1)
        return
    if type(obj) is tuple:
        buf.write(b"U")
        _w_u32(buf, len(obj))
        for item in obj:
            _pack_node(buf, item, depth + 1)
        return
    if type(obj) in (set, frozenset):
        buf.write(b"Z" if type(obj) is frozenset else b"E")
        _w_u32(buf, len(obj))
        for item in obj:
            _pack_node(buf, item, depth + 1)
        return
    if type(obj) is dict:
        buf.write(b"M")
        _w_u32(buf, len(obj))
        for k, v in obj.items():
            _pack_node(buf, k, depth + 1)
            _pack_node(buf, v, depth + 1)
        return

    # NumPy types
    if _NP is not None:
        if isinstance(obj, _NP.generic):
            dt = obj.dtype
            if not dt.hasobject:
                buf.write(b"G")
                _w_str(buf, dt.str)
                _w_bytes(buf, obj.tobytes())
                return
            _pack_node(buf, obj.item(), depth + 1)
            return
        if isinstance(obj, _NP.ndarray) and type(obj) is _NP.ndarray:
            shape = [int(s) for s in obj.shape]
            if not obj.dtype.hasobject:
                contig = _NP.ascontiguousarray(obj)
                raw = contig.tobytes()
                if len(raw) > MAX_PACK_BYTES:
                    raise PackError("Returned ndarray exceeds 16 MiB limit")
                buf.write(b"A")
                _w_str(buf, contig.dtype.str)
                _w_u32(buf, len(shape))
                for s in shape:
                    _w_u32(buf, s)
                _w_bytes(buf, raw)
                return
            else:
                buf.write(b"O")
                _w_u32(buf, len(shape))
                for s in shape:
                    _w_u32(buf, s)
                flat = list(obj.flat)
                _w_u32(buf, len(flat))
                for item in flat:
                    _pack_node(buf, item, depth + 1)
                return

    # Pandas types
    if _PD is not None:
        if isinstance(obj, _PD.DataFrame) and type(obj) is _PD.DataFrame:
            buf.write(b"W")
            _pack_node(buf, obj.index, depth + 1)
            _pack_node(buf, obj.columns, depth + 1)
            ncols = int(obj.shape[1])
            _w_u32(buf, ncols)
            for c in range(ncols):
                _pack_node(buf, obj.iloc[:, c], depth + 1)
            return
        if isinstance(obj, _PD.Series) and type(obj) is _PD.Series:
            buf.write(b"P")
            _pack_node(buf, obj.index, depth + 1)
            _pack_node(buf, obj.name, depth + 1)
            dt_str = str(obj.dtype)
            _w_str(buf, dt_str)
            if isinstance(obj.dtype, _PD.CategoricalDtype):
                buf.write(b"c")
                _pack_node(buf, obj.cat.categories, depth + 1)
                _pack_node(buf, _NP.asarray(obj.cat.codes, dtype=_NP.int64), depth + 1)
                buf.write(b"\x01" if obj.cat.ordered else b"\x00")
            else:
                arr = obj._values
                if _NP is not None and isinstance(arr, _NP.ndarray):
                    buf.write(b"n")
                    _pack_node(buf, arr, depth + 1)
                else:
                    buf.write(b"e")
                    items = [
                        None if _PD.isna(v) else (v.item() if hasattr(v, "item") else v)
                        for v in obj.tolist()
                    ]
                    _pack_node(buf, items, depth + 1)
            return
        if isinstance(obj, _PD.MultiIndex):
            buf.write(b"X")
            buf.write(b"m")
            _w_u32(buf, len(obj.levels))
            for lvl in obj.levels:
                _pack_node(buf, lvl, depth + 1)
            _w_u32(buf, len(obj.codes))
            for code_arr in obj.codes:
                _pack_node(buf, _NP.asarray(code_arr, dtype=_NP.int64), depth + 1)
            _pack_node(buf, list(obj.names), depth + 1)
            return
        if isinstance(obj, _PD.RangeIndex) and type(obj) is _PD.RangeIndex:
            buf.write(b"X")
            buf.write(b"r")
            _pack_node(buf, (int(obj.start), int(obj.stop), int(obj.step)), depth + 1)
            _pack_node(buf, obj.name, depth + 1)
            return
        if isinstance(obj, _PD.Index):
            buf.write(b"X")
            buf.write(b"i")
            _w_str(buf, str(obj.dtype))
            _pack_node(buf, obj.name, depth + 1)
            arr = obj._values
            if _NP is not None and isinstance(arr, _NP.ndarray):
                buf.write(b"n")
                _pack_node(buf, arr, depth + 1)
            elif isinstance(obj.dtype, _PD.CategoricalDtype):
                buf.write(b"c")
                _pack_node(buf, obj.categories, depth + 1)
                _pack_node(buf, _NP.asarray(obj.codes, dtype=_NP.int64), depth + 1)
                buf.write(b"\x01" if obj.ordered else b"\x00")
            else:
                buf.write(b"e")
                items = [
                    None if _PD.isna(v) else (v.item() if hasattr(v, "item") else str(v))
                    for v in obj.tolist()
                ]
                _pack_node(buf, items, depth + 1)
            return
        if isinstance(obj, _PD.Timestamp):
            buf.write(b"K")
            _w_str(buf, "ts")
            _pack_node(buf, int(obj.value), depth + 1)
            return
        if isinstance(obj, _PD.Timedelta):
            buf.write(b"K")
            _w_str(buf, "td")
            _pack_node(buf, int(obj.value), depth + 1)
            return
        if obj is _PD.NA:
            buf.write(b"K")
            _w_str(buf, "na")
            _pack_node(buf, 0, depth + 1)
            return

    raise PackError(f"Неподдерживаемый тип данных результата: {type(obj).__name__}")


def _unpack_node(buf, depth):
    if depth > MAX_PACK_DEPTH:
        raise PackError("Maximum unpack depth exceeded")
    tag = _r_exact(buf, 1)
    if tag == b"N":
        return None
    if tag == b"T":
        return True
    if tag == b"F":
        return False
    if tag == b"I":
        s = _r_str(buf)
        if len(s) > 10000:
            raise PackError("Integer literal too large")
        return int(s)
    if tag == b"D":
        return struct.unpack("<d", _r_exact(buf, 8))[0]
    if tag == b"C":
        r, im = struct.unpack("<dd", _r_exact(buf, 16))
        return complex(r, im)
    if tag == b"S":
        return _r_str(buf)
    if tag == b"B":
        return _r_bytes(buf)
    if tag == b"L":
        n = _r_u32(buf)
        return [_unpack_node(buf, depth + 1) for _ in range(n)]
    if tag == b"U":
        n = _r_u32(buf)
        return tuple(_unpack_node(buf, depth + 1) for _ in range(n))
    if tag in (b"E", b"Z"):
        n = _r_u32(buf)
        items = [_unpack_node(buf, depth + 1) for _ in range(n)]
        return frozenset(items) if tag == b"Z" else set(items)
    if tag == b"M":
        n = _r_u32(buf)
        out = {}
        for _ in range(n):
            k = _unpack_node(buf, depth + 1)
            v = _unpack_node(buf, depth + 1)
            out[k] = v
        return out
    if tag == b"G":
        dt_str = _r_str(buf)
        raw = _r_bytes(buf)
        if _NP is None:
            raise PackError("numpy unavailable")
        dt = _NP.dtype(dt_str)
        if dt.hasobject:
            raise PackError("Object generic dtype refused")
        return _NP.frombuffer(raw, dtype=dt, count=1)[0]
    if tag == b"A":
        dt_str = _r_str(buf)
        ndim = _r_u32(buf)
        shape = tuple(_r_u32(buf) for _ in range(ndim))
        raw = _r_bytes(buf)
        if _NP is None:
            raise PackError("numpy unavailable")
        dt = _NP.dtype(dt_str)
        if dt.hasobject:
            raise PackError("Object ndarray tag mismatch")
        return _NP.frombuffer(raw, dtype=dt).reshape(shape).copy()
    if tag == b"O":
        ndim = _r_u32(buf)
        shape = tuple(_r_u32(buf) for _ in range(ndim))
        count = _r_u32(buf)
        items = [_unpack_node(buf, depth + 1) for _ in range(count)]
        if _NP is None:
            raise PackError("numpy unavailable")
        arr = _NP.empty(count, dtype=object)
        for i, item in enumerate(items):
            arr[i] = item
        return arr.reshape(shape)
    if tag == b"W":
        if _PD is None:
            raise PackError("pandas unavailable")
        idx = _unpack_node(buf, depth + 1)
        cols_idx = _unpack_node(buf, depth + 1)
        ncols = _r_u32(buf)
        cols = [_unpack_node(buf, depth + 1) for _ in range(ncols)]
        if ncols == 0:
            df = _PD.DataFrame(index=idx)
            df.columns = cols_idx
            return df
        df = _PD.DataFrame({i: s for i, s in enumerate(cols)}, index=idx)
        df.columns = cols_idx
        return df
    if tag == b"P":
        if _PD is None:
            raise PackError("pandas unavailable")
        idx = _unpack_node(buf, depth + 1)
        name = _unpack_node(buf, depth + 1)
        dt_str = _r_str(buf)
        sub = _r_exact(buf, 1)
        if sub == b"c":
            cats = _unpack_node(buf, depth + 1)
            codes = _unpack_node(buf, depth + 1)
            ordered = _r_exact(buf, 1) == b"\x01"
            cat = _PD.Categorical.from_codes(codes, categories=cats, ordered=ordered)
            return _PD.Series(cat, index=idx, name=name)
        elif sub == b"n":
            arr = _unpack_node(buf, depth + 1)
            return _PD.Series(arr, index=idx, name=name)
        else:
            items = _unpack_node(buf, depth + 1)
            return _PD.Series(items, index=idx, name=name, dtype=dt_str)
    if tag == b"X":
        if _PD is None:
            raise PackError("pandas unavailable")
        sub = _r_exact(buf, 1)
        if sub == b"m":
            nlvl = _r_u32(buf)
            levels = [_unpack_node(buf, depth + 1) for _ in range(nlvl)]
            ncode = _r_u32(buf)
            codes = [_unpack_node(buf, depth + 1) for _ in range(ncode)]
            names = _unpack_node(buf, depth + 1)
            return _PD.MultiIndex(levels=levels, codes=codes, names=names)
        if sub == b"r":
            start, stop, step = _unpack_node(buf, depth + 1)
            name = _unpack_node(buf, depth + 1)
            return _PD.RangeIndex(start=start, stop=stop, step=step, name=name)
        dt_str = _r_str(buf)
        name = _unpack_node(buf, depth + 1)
        kind = _r_exact(buf, 1)
        if kind == b"n":
            arr = _unpack_node(buf, depth + 1)
            return _PD.Index(arr, name=name)
        if kind == b"c":
            cats = _unpack_node(buf, depth + 1)
            codes = _unpack_node(buf, depth + 1)
            ordered = _r_exact(buf, 1) == b"\x01"
            cat = _PD.Categorical.from_codes(codes, categories=cats, ordered=ordered)
            return _PD.Index(cat, name=name)
        items = _unpack_node(buf, depth + 1)
        return _PD.Index(items, name=name, dtype=dt_str)
    if tag == b"K":
        if _PD is None:
            raise PackError("pandas unavailable")
        kind = _r_str(buf)
        val = _unpack_node(buf, depth + 1)
        if kind == "ts":
            return _PD.Timestamp(val)
        if kind == "td":
            return _PD.Timedelta(val)
        return _PD.NA
    raise PackError(f"Unknown packed tag: {tag!r}")


def safe_pack(obj):
    buf = io.BytesIO()
    _pack_node(buf, obj, 0)
    raw = buf.getvalue()
    if len(raw) > MAX_PACK_BYTES:
        raise PackError("Packed payload exceeds 16 MiB limit")
    return raw


def safe_unpack(raw):
    if len(raw) > MAX_PACK_BYTES:
        raise PackError("Packed payload exceeds 16 MiB limit")
    buf = io.BytesIO(raw)
    return _unpack_node(buf, 0)


def send_frame(sock, obj):
    payload = safe_pack(obj)
    header = struct.pack("<I", len(payload))
    sock.sendall(header + payload)


def recv_exact_sock(sock, n):
    chunks = []
    got = 0
    while got < n:
        chunk = sock.recv(min(65536, n - got))
        if not chunk:
            return None
        chunks.append(chunk)
        got += len(chunk)
    return b"".join(chunks)


def recv_frame(sock):
    hdr = recv_exact_sock(sock, 4)
    if hdr is None:
        return None
    (size,) = struct.unpack("<I", hdr)
    if size > MAX_PACK_BYTES:
        raise PackError("Incoming RPC frame exceeds 16 MiB limit")
    body = recv_exact_sock(sock, size)
    if body is None:
        return None
    return safe_unpack(body)


# ---------------------------------------------------------------------------
# In-place mutation detection & replay for mutable arguments
# ---------------------------------------------------------------------------

def _is_mutable_arg(v):
    if type(v) in (list, dict, set):
        return True
    if _NP is not None and isinstance(v, _NP.ndarray):
        return True
    if _PD is not None and isinstance(v, (_PD.DataFrame, _PD.Series)):
        return True
    return False


def _snapshot_mutable(v):
    try:
        return safe_pack(v)
    except Exception:
        return None


def _apply_inplace_mutation(target, updated):
    try:
        if type(target) is list and type(updated) is list:
            target[:] = updated
        elif type(target) is dict and type(updated) is dict:
            target.clear()
            target.update(updated)
        elif type(target) is set and type(updated) is set:
            target.clear()
            target.update(updated)
        elif _NP is not None and isinstance(target, _NP.ndarray) and isinstance(updated, _NP.ndarray):
            if target.shape == updated.shape and target.dtype == updated.dtype:
                target[...] = updated
        elif _PD is not None and isinstance(target, _PD.DataFrame) and isinstance(updated, _PD.DataFrame):
            if list(target.columns) == list(updated.columns) and len(target) == len(updated):
                for c in range(target.shape[1]):
                    target.iloc[:, c] = updated.iloc[:, c].values
        elif _PD is not None and isinstance(target, _PD.Series) and isinstance(updated, _PD.Series):
            if len(target) == len(updated):
                target.iloc[:] = updated.values
    except Exception:
        pass


# ---------------------------------------------------------------------------
# Zygote process & isolated nobody per-case worker
# ---------------------------------------------------------------------------

def _worker_main(sock, no_sandbox):
    """Runs inside the freshly forked per-case child after closing Zygote socket."""
    try:
        devnull = os.open(os.devnull, os.O_RDWR)
        os.dup2(devnull, 0)
        os.dup2(devnull, 1)
        os.dup2(devnull, 2)
        if devnull > 2:
            os.close(devnull)
    except OSError:
        pass

    try:
        if not no_sandbox:
            os.chdir("/work")
            os.setgroups([])
            os.setgid(NOBODY)
            os.setuid(NOBODY)

        init_msg = recv_frame(sock)
        if init_msg is None:
            return
        item_kind, student_code, entry_name, cpu_sec = init_msg
        resource.setrlimit(resource.RLIMIT_CPU, (max(1, int(cpu_sec)), max(2, int(cpu_sec) + 1)))

        buf = io.StringIO()
        sys.stdout = buf
        sys.stderr = buf

        if item_kind == "expr":
            compiled_expr = compile(student_code.strip(), "expr.py", "eval")
            del student_code, init_msg
            send_frame(sock, ("ready_expr", "", [], {}))
            while True:
                req = recv_frame(sock)
                if req is None or req[0] == "stop":
                    break
                _, fixture_dict = req
                start_len = buf.tell()
                try:
                    ns = {}
                    if _NP is not None:
                        ns["np"] = _NP
                    if _PD is not None:
                        ns["pd"] = _PD
                    ns.update(fixture_dict)
                    val = eval(compiled_expr, ns)
                    out_piece = buf.getvalue()[start_len:]
                    if len(out_piece) > STDOUT_CAP:
                        out_piece = out_piece[:STDOUT_CAP] + "\n… (вывод обрезан)"
                    send_frame(sock, ("ok", val, [], {}, out_piece))
                except MemoryError:
                    send_frame(sock, ("ml", "MemoryError: превышен лимит памяти", ""))
                except PackError as pe:
                    send_frame(sock, ("re", f"TypeError: {pe}", buf.getvalue()[start_len:][:STDOUT_CAP]))
                except BaseException as exc:
                    tb = "".join(traceback.format_exception_only(type(exc), exc)).strip()[:600]
                    send_frame(sock, ("re", tb, buf.getvalue()[start_len:][:STDOUT_CAP]))
            return

        # code item: load student module once for this case
        sol_mod = types.ModuleType("sol")
        try:
            sol_compiled = compile(student_code, "solution.py", "exec")
            del student_code, init_msg
            exec(sol_compiled, sol_mod.__dict__)
        except MemoryError:
            send_frame(sock, ("init_ml", "MemoryError: превышен лимит памяти", ""))
            return
        except BaseException as exc:
            tb = "".join(traceback.format_exception_only(type(exc), exc)).strip()[:600]
            send_frame(sock, ("init_re", tb, buf.getvalue()[:STDOUT_CAP]))
            return

        callable_names = []
        const_exports = {}
        for k, v in sol_mod.__dict__.items():
            if k.startswith("__") or isinstance(v, types.ModuleType):
                continue
            if callable(v):
                callable_names.append(k)
            else:
                try:
                    safe_pack(v)
                    const_exports[k] = v
                except Exception:
                    pass

        init_out = buf.getvalue()
        if len(init_out) > STDOUT_CAP:
            init_out = init_out[:STDOUT_CAP] + "\n… (вывод обрезан)"
        send_frame(sock, ("ready", init_out, callable_names, const_exports))

        while True:
            req = recv_frame(sock)
            if req is None or req[0] == "stop":
                break
            cmd = req[0]
            if cmd == "call":
                _, fn_name, args, kwargs = req
                start_len = buf.tell()
                try:
                    if not hasattr(sol_mod, fn_name):
                        raise AttributeError(f"Функция '{fn_name}' не найдена в решении")
                    fn = getattr(sol_mod, fn_name)
                    pos_list = list(args)
                    pos_snaps = {
                        i: _snapshot_mutable(v)
                        for i, v in enumerate(pos_list)
                        if _is_mutable_arg(v)
                    }
                    kw_snaps = {
                        k: _snapshot_mutable(v)
                        for k, v in kwargs.items()
                        if _is_mutable_arg(v)
                    }
                    ret = fn(*pos_list, **kwargs)
                    mut_pos = []
                    for i, snap in pos_snaps.items():
                        if snap is not None and _snapshot_mutable(pos_list[i]) != snap:
                            mut_pos.append((i, pos_list[i]))
                    mut_kw = {}
                    for k, snap in kw_snaps.items():
                        if snap is not None and _snapshot_mutable(kwargs[k]) != snap:
                            mut_kw[k] = kwargs[k]
                    out_piece = buf.getvalue()[start_len:]
                    if len(out_piece) > STDOUT_CAP:
                        out_piece = out_piece[:STDOUT_CAP] + "\n… (вывод обрезан)"
                    send_frame(sock, ("ok", ret, mut_pos, mut_kw, out_piece))
                except MemoryError:
                    send_frame(sock, ("ml", "MemoryError: превышен лимит памяти", ""))
                except PackError as pe:
                    send_frame(sock, ("re", f"TypeError: {pe}", buf.getvalue()[start_len:][:STDOUT_CAP]))
                except BaseException as exc:
                    tb = "".join(traceback.format_exception_only(type(exc), exc)).strip()[:600]
                    send_frame(sock, ("re", tb, buf.getvalue()[start_len:][:STDOUT_CAP]))
    except BaseException:
        pass
    finally:
        try:
            sock.close()
        except Exception:
            pass
        os._exit(0)


def _zygote_loop(z_sock, no_sandbox):
    try:
        devnull = os.open(os.devnull, os.O_RDWR)
        os.dup2(devnull, 0)
        os.dup2(devnull, 1)
        if devnull > 2:
            os.close(devnull)
    except OSError:
        pass

    active_pid = None
    while True:
        try:
            msg, fds, _, _ = socket.recv_fds(z_sock, 16, 1)
        except Exception:
            break
        if not msg:
            break
        op = msg[:1]
        if op == b"Q":
            break
        if op == b"F" and fds:
            child_fd = fds[0]
            child_sock = socket.socket(fileno=child_fd)
            pid = os.fork()
            if pid == 0:
                try:
                    z_sock.close()
                except Exception:
                    pass
                _worker_main(child_sock, no_sandbox)
                os._exit(0)
            child_sock.close()
            active_pid = pid
            z_sock.sendall(struct.pack("<i", pid))
        elif op == b"W":
            wstatus = 0
            mem_kb = 0
            if active_pid is not None:
                try:
                    _, wstatus, wrusage = os.wait4(active_pid, 0)
                    max_rss = getattr(wrusage, "ru_maxrss", 0) or 0
                    mem_kb = int(max_rss // 1024) if sys.platform == "darwin" else int(max_rss)
                except ChildProcessError:
                    pass
                active_pid = None
            sig = os.WTERMSIG(wstatus) if os.WIFSIGNALED(wstatus) else 0
            code = os.WEXITSTATUS(wstatus) if os.WIFEXITED(wstatus) else -1
            z_sock.sendall(struct.pack("<iii", code, sig, mem_kb))
    try:
        z_sock.close()
    except Exception:
        pass
    os._exit(0)


class ZygoteHandle:
    def __init__(self, pid, sock, no_sandbox):
        self.pid = pid
        self.sock = sock
        self.no_sandbox = no_sandbox

    def spawn_case_worker(self):
        parent_sock, child_sock = socket.socketpair(socket.AF_UNIX, socket.SOCK_STREAM)
        try:
            socket.send_fds(self.sock, [b"F"], [child_sock.fileno()])
        finally:
            child_sock.close()
        raw = recv_exact_sock(self.sock, 4)
        if raw is None:
            parent_sock.close()
            raise RuntimeError("Zygote failed to spawn worker")
        (worker_pid,) = struct.unpack("<i", raw)
        return worker_pid, parent_sock

    def reap_worker(self, worker_pid, kill_first=False):
        if kill_first and worker_pid > 0:
            try:
                os.kill(worker_pid, signal.SIGKILL)
            except OSError:
                pass
        socket.send_fds(self.sock, [b"W"], [])
        raw = recv_exact_sock(self.sock, 12)
        if raw is None:
            return -1, 0, 0
        return struct.unpack("<iii", raw)

    def close(self):
        try:
            socket.send_fds(self.sock, [b"Q"], [])
        except Exception:
            pass
        try:
            self.sock.close()
        except Exception:
            pass
        try:
            os.waitpid(self.pid, 0)
        except OSError:
            pass


def start_zygote(no_sandbox):
    p_sock, z_sock = socket.socketpair(socket.AF_UNIX, socket.SOCK_STREAM)
    pid = os.fork()
    if pid == 0:
        p_sock.close()
        _zygote_loop(z_sock, no_sandbox)
        os._exit(0)
    z_sock.close()
    return ZygoteHandle(pid, p_sock, no_sandbox)


# ---------------------------------------------------------------------------
# AST Check, Previews, Semantic Comparisons & Cleanup
# ---------------------------------------------------------------------------

def check_ast(code, rules, item_kind="code"):
    if item_kind == "expr":
        stripped = code.strip()
        if not stripped:
            return "CE", {
                "rule": "syntax",
                "line": 1,
                "construct": "empty",
                "message": "Введите однострочное Python-выражение.",
            }
        try:
            tree = ast.parse(stripped, filename="expr.py", mode="eval")
        except SyntaxError as exc:
            msg = f"Ожидается одно Python-выражение (строка {exc.lineno or 1}): {exc.msg}"
            return "CE", {
                "rule": "syntax",
                "line": exc.lineno or 1,
                "construct": "syntax",
                "message": msg,
            }
    else:
        try:
            tree = ast.parse(code, filename="solution.py")
        except SyntaxError as exc:
            msg = f"Синтаксическая ошибка в строке {exc.lineno or 1}: {exc.msg}"
            return "CE", {
                "rule": "syntax",
                "line": exc.lineno or 1,
                "construct": "syntax",
                "message": msg,
            }

    forbid_loops = bool(rules.get("forbidLoops"))
    forbid_comp = bool(rules.get("forbidComprehensions"))
    forbid_imports = [str(x).strip() for x in (rules.get("forbidImports") or []) if str(x).strip()]
    max_stmts = rules.get("maxStatements")

    stmt_count = 0
    for node in ast.walk(tree):
        if isinstance(node, ast.stmt) and not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Import, ast.ImportFrom)):
            if not (isinstance(node, ast.Expr) and isinstance(getattr(node, "value", None), ast.Constant) and isinstance(node.value.value, str)):
                stmt_count += 1
        if forbid_loops and isinstance(node, (ast.For, ast.AsyncFor, ast.While)):
            kind = "while" if isinstance(node, ast.While) else "for"
            return "STYLE", {
                "rule": "loop",
                "line": getattr(node, "lineno", None),
                "construct": kind,
                "message": f"Цикл {kind} в строке {getattr(node, 'lineno', '?')} запрещён — решите задачу векторизацией.",
            }
        if forbid_comp and isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            return "STYLE", {
                "rule": "comprehension",
                "line": getattr(node, "lineno", None),
                "construct": type(node).__name__,
                "message": f"Comprehension в строке {getattr(node, 'lineno', '?')} запрещён правилами задачи.",
            }
        if forbid_imports:
            if isinstance(node, ast.Import):
                for alias in node.names:
                    for banned in forbid_imports:
                        if alias.name == banned or alias.name.startswith(banned + "."):
                            return "STYLE", {
                                "rule": "import",
                                "line": getattr(node, "lineno", None),
                                "construct": banned,
                                "message": f"Импорт {banned} в строке {getattr(node, 'lineno', '?')} запрещён.",
                            }
            elif isinstance(node, ast.ImportFrom):
                mod = node.module or ""
                for banned in forbid_imports:
                    if mod == banned or mod.startswith(banned + "."):
                        return "STYLE", {
                            "rule": "import",
                            "line": getattr(node, "lineno", None),
                            "construct": banned,
                            "message": f"Импорт {banned} в строке {getattr(node, 'lineno', '?')} запрещён.",
                        }

    if isinstance(max_stmts, int) and max_stmts > 0 and stmt_count > max_stmts:
        return "STYLE", {
            "rule": "statements",
            "line": None,
            "construct": f"{stmt_count} > {max_stmts}",
            "message": f"Слишком много операторов ({stmt_count} при лимите {max_stmts}).",
        }

    return None, None


def fmt_scalar(val):
    if isinstance(val, float) or (_NP is not None and isinstance(val, _NP.floating)):
        fval = float(val)
        if math.isnan(fval):
            return "nan"
        if math.isinf(fval):
            return "inf" if fval > 0 else "-inf"
        return f"{fval:.6g}"
    s = str(val)
    return s[:48] + "…" if len(s) > 48 else s


def extract_preview(obj):
    if obj is None:
        return None
    mod = type(obj).__module__ or ""
    tname = type(obj).__name__

    if tname == "ndarray" and mod.startswith("numpy"):
        shape = [int(x) for x in obj.shape]
        dtype = str(obj.dtype)
        truncated = False
        rows = []
        if obj.ndim == 0:
            rows = [[fmt_scalar(obj.item())]]
        elif obj.ndim == 1:
            n = min(int(obj.shape[0]), 8)
            truncated = int(obj.shape[0]) > n
            rows = [[fmt_scalar(obj[i].item() if hasattr(obj[i], "item") else obj[i]) for i in range(n)]]
        else:
            flat2d = obj if obj.ndim == 2 else obj.reshape(-1, obj.shape[-1])
            r_lim = min(int(flat2d.shape[0]), 6)
            c_lim = min(int(flat2d.shape[1]), 6)
            truncated = int(flat2d.shape[0]) > r_lim or int(flat2d.shape[1]) > c_lim or obj.ndim > 2
            for r in range(r_lim):
                rows.append([
                    fmt_scalar(flat2d[r, c].item() if hasattr(flat2d[r, c], "item") else flat2d[r, c])
                    for c in range(c_lim)
                ])
        summary = f"ndim={obj.ndim} · size={int(obj.size)}"
        try:
            if obj.size > 0 and obj.dtype.kind in ("i", "u", "f"):
                summary += f" · min={float(obj.min()):.4g} · max={float(obj.max()):.4g}"
        except Exception:
            pass
        return {
            "kind": "ndarray",
            "shape": shape,
            "dtype": dtype,
            "rows": rows,
            "summary": summary,
            "truncated": truncated,
        }

    if tname == "DataFrame" and mod.startswith("pandas"):
        n_rows, n_cols = int(obj.shape[0]), int(obj.shape[1])
        c_lim = min(n_cols, 8)
        r_lim = min(n_rows, 6)
        cols = [
            {"name": str(obj.columns[c]), "dtype": str(obj.dtypes.iloc[c])}
            for c in range(c_lim)
        ]
        sub = obj.iloc[:r_lim, :c_lim]
        idx = [str(x)[:32] for x in sub.index]
        rows = [
            [fmt_scalar(sub.iloc[r, c]) for c in range(c_lim)]
            for r in range(r_lim)
        ]
        return {
            "kind": "dataframe",
            "shape": [n_rows, n_cols],
            "columns": cols,
            "index": idx,
            "rows": rows,
            "truncated": n_rows > r_lim or n_cols > c_lim,
        }

    if tname == "Series" and mod.startswith("pandas"):
        n = int(len(obj))
        lim = min(n, 8)
        sub = obj.iloc[:lim]
        return {
            "kind": "series",
            "length": n,
            "name": "" if obj.name is None else str(obj.name),
            "dtype": str(obj.dtype),
            "index": [str(x)[:32] for x in sub.index],
            "values": [fmt_scalar(sub.iloc[i]) for i in range(lim)],
            "truncated": n > lim,
        }

    if _PD is not None and isinstance(obj, _PD.Index):
        n = int(len(obj))
        lim = min(n, 8)
        vals = [fmt_scalar(obj[i]) for i in range(lim)]
        return {
            "kind": "series",
            "length": n,
            "name": "" if obj.name is None else str(obj.name),
            "dtype": f"Index[{obj.dtype}]",
            "index": [str(i) for i in range(lim)],
            "values": vals,
            "truncated": n > lim,
        }

    rep = repr(obj)
    if len(rep) > 240:
        rep = rep[:240] + "…"
    return {
        "kind": "value",
        "typeName": tname,
        "repr": rep,
    }


def extract_fixture_input_preview(fixture_dict):
    for preferred in ("df", "left", "orders", "s", "x", "a", "arr", "X", "A"):
        if preferred in fixture_dict and fixture_dict[preferred] is not None:
            return extract_preview(fixture_dict[preferred])
    for v in fixture_dict.values():
        if v is not None:
            return extract_preview(v)
    return None


def compare_expr_values(actual, expected):
    if _PD is not None:
        if isinstance(expected, _PD.DataFrame):
            if not isinstance(actual, _PD.DataFrame):
                raise AssertionError(
                    f"Ожидался DataFrame формы {expected.shape}, получен {type(actual).__name__}"
                )
            if list(actual.columns) == list(expected.columns):
                for col in expected.columns:
                    if (actual[col].dtype.kind == "b") != (expected[col].dtype.kind == "b"):
                        raise AssertionError(
                            f"Столбец {col!r}: ожидался тип {expected[col].dtype}, получен {actual[col].dtype}"
                        )
            _PD.testing.assert_frame_equal(
                actual, expected, check_dtype=False, check_freq=False, rtol=1e-5, atol=1e-7
            )
            return
        if isinstance(expected, _PD.Series):
            if not isinstance(actual, _PD.Series):
                raise AssertionError(
                    f"Ожидался Series длины {len(expected)}, получен {type(actual).__name__}"
                )
            if (actual.dtype.kind == "b") != (expected.dtype.kind == "b"):
                raise AssertionError(
                    f"Ожидался Series типа {expected.dtype}, получен {actual.dtype}"
                )
            _PD.testing.assert_series_equal(
                actual,
                expected,
                check_dtype=False,
                check_names=False,
                check_freq=False,
                rtol=1e-5,
                atol=1e-7,
            )
            return
        if isinstance(expected, _PD.Index):
            if isinstance(actual, (_PD.Index, list, tuple)) or (_NP is not None and isinstance(actual, _NP.ndarray)):
                act_idx = actual if isinstance(actual, _PD.Index) else _PD.Index(actual)
                _PD.testing.assert_index_equal(act_idx, expected, check_names=False)
                return
            raise AssertionError(f"Ожидался Index длины {len(expected)}, получен {type(actual).__name__}")

    if _NP is not None:
        if isinstance(expected, _NP.ndarray):
            if not isinstance(actual, _NP.ndarray):
                raise AssertionError(
                    f"Ожидался np.ndarray формы {expected.shape}, получен {type(actual).__name__}"
                )
            if actual.shape != expected.shape:
                raise AssertionError(
                    f"Несовпадение формы массивов: shapes {actual.shape} and {expected.shape}"
                )
            if (actual.dtype.kind == "b") != (expected.dtype.kind == "b"):
                raise AssertionError(
                    f"Ожидался массив типа {expected.dtype}, получен {actual.dtype}"
                )
            if expected.dtype == _NP.float32 and actual.dtype != _NP.float32:
                raise AssertionError(
                    f"Ожидался массив типа float32, получен {actual.dtype}"
                )
            if expected.dtype.kind in ("f", "c") or actual.dtype.kind in ("f", "c"):
                _NP.testing.assert_allclose(actual, expected, rtol=1e-5, atol=1e-7, equal_nan=True)
            else:
                _NP.testing.assert_array_equal(actual, expected)
            return
        if isinstance(expected, (_NP.floating, float)) and isinstance(actual, (_NP.number, int, float)):
            if isinstance(actual, bool) or isinstance(expected, bool):
                assert actual == expected, f"Ожидалось {expected!r}, получено {actual!r}"
                return
            _NP.testing.assert_allclose(float(actual), float(expected), rtol=1e-5, atol=1e-7, equal_nan=True)
            return
        if isinstance(expected, (_NP.integer, int)) and not isinstance(expected, bool):
            if isinstance(actual, (_NP.integer, int)) and not isinstance(actual, bool):
                assert int(actual) == int(expected), f"Ожидалось {int(expected)}, получено {int(actual)}"
                return

    if isinstance(expected, float) and isinstance(actual, (int, float)) and not isinstance(actual, bool):
        if math.isnan(expected):
            assert math.isnan(float(actual)), f"Ожидалось nan, получено {actual!r}"
        else:
            assert math.isclose(float(actual), expected, rel_tol=1e-5, abs_tol=1e-7), (
                f"Ожидалось {expected!r}, получено {actual!r}"
            )
        return

    assert actual == expected, f"Ожидалось {expected!r}, получено {actual!r}"


SHAPE_HINT_RE = re.compile(r"shapes?\s*\([0-9,\s]*\)\s*(?:and|,)\s*\([0-9,\s]*\)", re.IGNORECASE)


def sanitize_hidden_error(exc):
    ename = type(exc).__name__
    text = str(exc)
    m = SHAPE_HINT_RE.search(text)
    if m:
        return f"{ename}: несовпадение формы массивов ({m.group(0)})"
    if isinstance(exc, AssertionError):
        return "AssertionError: скрытая проверка не пройдена (проверьте граничные случаи, типы и формы)."
    return f"{ename}: ошибка выполнения на скрытой проверке."


def sweep_nobody():
    try:
        for entry in os.listdir("/proc"):
            if not entry.isdigit():
                continue
            pid = int(entry)
            if pid == os.getpid():
                continue
            try:
                st = os.stat(f"/proc/{pid}")
                if st.st_uid == NOBODY:
                    os.kill(pid, signal.SIGKILL)
            except OSError:
                pass
    except OSError:
        pass


def clean_scratch_dirs(no_sandbox):
    if no_sandbox:
        return
    for d in ("/work", "/tmp", "/secret"):
        if not os.path.isdir(d):
            continue
        try:
            for name in os.listdir(d):
                full = os.path.join(d, name)
                try:
                    if os.path.islink(full) or os.path.isfile(full):
                        os.unlink(full)
                    elif os.path.isdir(full):
                        shutil.rmtree(full, ignore_errors=True)
                except OSError:
                    pass
        except OSError:
            pass


class WorkerFailure(Exception):
    def __init__(self, verdict, message, stdout=""):
        super().__init__(message)
        self.verdict = verdict
        self.message = message
        self.stdout = stdout


class RemoteSolutionProxy:
    def __init__(self, call_fn, const_exports):
        object.__setattr__(self, "_call_fn", call_fn)
        object.__setattr__(self, "_consts", dict(const_exports))

    def __getattr__(self, name):
        consts = object.__getattribute__(self, "_consts")
        if name in consts:
            return consts[name]
        call_fn = object.__getattribute__(self, "_call_fn")

        def _remote_callable(*args, **kwargs):
            return call_fn(name, args, kwargs)

        _remote_callable.__name__ = name
        return _remote_callable


def _trusted_helpers(entrant_seed=0):
    helpers = {"ENTRANT_SEED": int(entrant_seed or 0)}
    if _NP is not None:
        helpers["np"] = _NP
        helpers["assert_allclose"] = _NP.testing.assert_allclose
        helpers["assert_array_equal"] = _NP.testing.assert_array_equal
    if _PD is not None:
        helpers["pd"] = _PD
        helpers["assert_frame_equal"] = _PD.testing.assert_frame_equal
        helpers["assert_series_equal"] = _PD.testing.assert_series_equal
    return helpers


def _build_fixture_dict(setup_snippet, entrant_seed=0):
    ns = _trusted_helpers(entrant_seed)
    if setup_snippet.strip():
        exec(compile(setup_snippet, "fixture.py", "exec"), ns)
    out = {}
    skip = set(_trusted_helpers(entrant_seed).keys()) | {"__builtins__"}
    for k, v in ns.items():
        if k in skip or k.startswith("__") or isinstance(v, types.ModuleType) or callable(v):
            continue
        safe_pack(v)
        out[k] = safe_unpack(safe_pack(v))
    return out


def _eval_reference_expr(ref_expr, fixture_dict, entrant_seed=0):
    ns = _trusted_helpers(entrant_seed)
    for k, v in fixture_dict.items():
        ns[k] = safe_unpack(safe_pack(v))
    return eval(compile(ref_expr.strip(), "reference_expr.py", "eval"), ns)


def _split_expr_hidden_blocks(hidden_checks):
    if not hidden_checks.strip():
        return []
    parts = re.split(r"(?m)^[ \t]*#[ \t]*---+[ \t]*$", hidden_checks)
    return [p.strip() for p in parts if p.strip()]


# ---------------------------------------------------------------------------
# Case runners (Zygote-isolated)
# ---------------------------------------------------------------------------

def run_code_case(zygote, student_code, check_code, entry_name, is_open, reveal_errors, time_limit_ms, entrant_seed=0, record_calls=None):
    started = time.monotonic()
    deadline = started + (time_limit_ms / 1000.0) + 0.35
    cpu_sec = max(1, int(math.ceil(time_limit_ms / 1000.0)) + 1)

    worker_pid, sock = zygote.spawn_case_worker()
    captured_parts = []
    verdict = "OK"
    err_msg = None
    preview = None
    timed_out = False

    def _remaining_timeout():
        rem = deadline - time.monotonic()
        if rem <= 0:
            raise TimeoutError()
        return rem

    try:
        sock.settimeout(_remaining_timeout())
        send_frame(sock, ("code", student_code, entry_name, cpu_sec))
        sock.settimeout(_remaining_timeout())
        init_reply = recv_frame(sock)
        if init_reply is None:
            raise WorkerFailure("CRASH", "Процесс завершился аварийно.")
        tag = init_reply[0]
        if tag == "init_ml":
            raise WorkerFailure("ML", init_reply[1], init_reply[2])
        if tag == "init_re":
            raise WorkerFailure("RE", init_reply[1], init_reply[2])
        _, init_stdout, callable_names, const_exports = init_reply
        if init_stdout:
            captured_parts.append(init_stdout)

        def _rpc_call(fn_name, args, kwargs):
            if record_calls is not None:
                record_calls.append((fn_name, safe_unpack(safe_pack(args)), safe_unpack(safe_pack(kwargs))))
            sock.settimeout(_remaining_timeout())
            send_frame(sock, ("call", fn_name, args, kwargs))
            sock.settimeout(_remaining_timeout())
            rep = recv_frame(sock)
            if rep is None:
                raise WorkerFailure("CRASH", "Процесс завершился аварийно.")
            rtag = rep[0]
            if rtag == "ok":
                _, ret_val, mut_pos, mut_kw, piece = rep
                if piece:
                    captured_parts.append(piece)
                for idx_pos, updated_val in mut_pos:
                    if 0 <= idx_pos < len(args):
                        _apply_inplace_mutation(args[idx_pos], updated_val)
                for k_name, updated_val in mut_kw:
                    if k_name in kwargs:
                        _apply_inplace_mutation(kwargs[k_name], updated_val)
                return ret_val
            if rtag == "ml":
                raise WorkerFailure("ML", rep[1], rep[2])
            if rep[2]:
                captured_parts.append(rep[2])
            raise WorkerFailure("RE", rep[1], rep[2])

        proxy = RemoteSolutionProxy(_rpc_call, const_exports)
        ns = _trusted_helpers(entrant_seed)
        for k, v in const_exports.items():
            ns[k] = v
        all_callables = set(callable_names)
        if entry_name:
            all_callables.add(entry_name)
        for fn_name in all_callables:
            ns[fn_name] = getattr(proxy, fn_name)
        ns["sol"] = proxy

        try:
            if check_code.strip():
                chk_compiled = compile(check_code, "example.py" if is_open else "<hidden_checks>", "exec")
                exec(chk_compiled, ns)
            if is_open:
                target = ns.get("out", ns.get("result", None))
                if target is None and entry_name and entry_name in const_exports:
                    target = const_exports[entry_name]
                preview = extract_preview(target)
        except AssertionError as exc:
            verdict = "WA"
            if is_open or reveal_errors:
                err_msg = str(exc).strip() or "AssertionError: ответ не совпал с ожидаемым"
                if len(err_msg) > 600:
                    err_msg = err_msg[:600] + "…"
                target = ns.get("out", ns.get("result", None))
                if is_open and target is not None:
                    preview = extract_preview(target)
            else:
                err_msg = sanitize_hidden_error(exc)
        except WorkerFailure:
            raise
        except (TimeoutError, socket.timeout):
            raise
        except PackError as pe:
            verdict = "RE"
            err_msg = f"TypeError: {pe}" if (is_open or reveal_errors) else "TypeError: ошибка сериализации аргументов."
        except MemoryError:
            verdict = "ML"
            err_msg = "MemoryError: превышен лимит памяти"
        except BaseException as exc:
            verdict = "RE"
            if is_open or reveal_errors:
                tb = traceback.format_exception_only(type(exc), exc)
                err_msg = "".join(tb).strip()[:600]
            else:
                err_msg = sanitize_hidden_error(exc)

        try:
            sock.settimeout(0.2)
            send_frame(sock, ("stop",))
        except Exception:
            pass

    except (TimeoutError, socket.timeout):
        timed_out = True
    except WorkerFailure as wf:
        if wf.verdict == "CRASH":
            verdict = "CRASH"
            err_msg = wf.message
        elif wf.verdict == "ML":
            verdict = "ML"
            err_msg = "MemoryError: превышен лимит памяти"
        else:
            verdict = "RE"
            err_msg = wf.message if (is_open or reveal_errors) else "RuntimeError: ошибка выполнения на скрытой проверке."
    finally:
        try:
            sock.close()
        except Exception:
            pass
        _, sig, mem_kb = zygote.reap_worker(worker_pid, kill_first=True)
        if not zygote.no_sandbox:
            sweep_nobody()
            clean_scratch_dirs(zygote.no_sandbox)

    elapsed_ms = int(round((time.monotonic() - started) * 1000))

    if timed_out or sig == signal.SIGXCPU:
        return {
            "verdict": "TL",
            "timeMs": min(elapsed_ms, time_limit_ms),
            "memoryKb": mem_kb,
            "stdout": "",
            "preview": None,
            "error": f"Превышен лимит времени ({time_limit_ms} мс).",
        }

    if verdict == "CRASH":
        if sig == signal.SIGKILL:
            return {
                "verdict": "ML",
                "timeMs": elapsed_ms,
                "memoryKb": mem_kb,
                "stdout": "",
                "preview": None,
                "error": "Процесс остановлен из-за превышения лимита памяти.",
            }
        return {
            "verdict": "RE",
            "timeMs": elapsed_ms,
            "memoryKb": mem_kb,
            "stdout": "",
            "preview": None,
            "error": "Процесс завершился аварийно.",
        }

    captured = "".join(captured_parts)
    if len(captured) > STDOUT_CAP:
        captured = captured[:STDOUT_CAP] + "\n… (вывод обрезан)"
    if not is_open and not reveal_errors:
        captured = ""

    return {
        "verdict": verdict,
        "timeMs": elapsed_ms,
        "memoryKb": mem_kb,
        "stdout": captured,
        "preview": preview,
        "error": err_msg,
    }


def run_expr_case(zygote, student_expr, ref_expr, fixture_snippets, is_open, reveal_errors, time_limit_ms, entrant_seed=0, record_fixtures=None):
    started = time.monotonic()
    deadline = started + (time_limit_ms / 1000.0) + 0.35
    cpu_sec = max(1, int(math.ceil(time_limit_ms / 1000.0)) + 1)

    worker_pid, sock = zygote.spawn_case_worker()
    captured_parts = []
    verdict = "OK"
    err_msg = None
    input_preview = None
    preview = None
    expected_preview = None
    timed_out = False

    def _remaining_timeout():
        rem = deadline - time.monotonic()
        if rem <= 0:
            raise TimeoutError()
        return rem

    try:
        sock.settimeout(_remaining_timeout())
        send_frame(sock, ("expr", student_expr, "", cpu_sec))
        sock.settimeout(_remaining_timeout())
        init_reply = recv_frame(sock)
        if init_reply is None or init_reply[0] != "ready_expr":
            raise WorkerFailure("CRASH", "Процесс завершился аварийно.")

        for snippet in fixture_snippets:
            fixture_dict = _build_fixture_dict(snippet, entrant_seed)
            if record_fixtures is not None:
                record_fixtures.append(safe_unpack(safe_pack(fixture_dict)))
            expected_val = _eval_reference_expr(ref_expr, fixture_dict, entrant_seed)
            if is_open:
                input_preview = extract_fixture_input_preview(fixture_dict)
                expected_preview = extract_preview(expected_val)

            sock.settimeout(_remaining_timeout())
            send_frame(sock, ("eval", fixture_dict))
            sock.settimeout(_remaining_timeout())
            rep = recv_frame(sock)
            if rep is None:
                raise WorkerFailure("CRASH", "Процесс завершился аварийно.")
            rtag = rep[0]
            if rtag == "ml":
                raise WorkerFailure("ML", rep[1], rep[2])
            if rtag == "re":
                if rep[2]:
                    captured_parts.append(rep[2])
                raise WorkerFailure("RE", rep[1], rep[2])
            _, actual_val, _, _, piece = rep
            if piece:
                captured_parts.append(piece)
            if is_open:
                preview = extract_preview(actual_val)
            try:
                compare_expr_values(actual_val, expected_val)
            except AssertionError as exc:
                verdict = "WA"
                if is_open or reveal_errors:
                    err_msg = str(exc).strip() or "AssertionError: результат выражения не совпал с эталоном"
                    if len(err_msg) > 600:
                        err_msg = err_msg[:600] + "…"
                else:
                    err_msg = sanitize_hidden_error(exc)
                break

        try:
            sock.settimeout(0.2)
            send_frame(sock, ("stop",))
        except Exception:
            pass

    except (TimeoutError, socket.timeout):
        timed_out = True
    except WorkerFailure as wf:
        if wf.verdict == "CRASH":
            verdict = "CRASH"
            err_msg = wf.message
        elif wf.verdict == "ML":
            verdict = "ML"
            err_msg = "MemoryError: превышен лимит памяти"
        else:
            verdict = "RE"
            err_msg = wf.message if (is_open or reveal_errors) else "RuntimeError: ошибка вычисления выражения на скрытой фикстуре."
    except BaseException as exc:
        verdict = "RE"
        if is_open or reveal_errors:
            tb = traceback.format_exception_only(type(exc), exc)
            err_msg = "".join(tb).strip()[:600]
        else:
            err_msg = sanitize_hidden_error(exc)
    finally:
        try:
            sock.close()
        except Exception:
            pass
        _, sig, mem_kb = zygote.reap_worker(worker_pid, kill_first=True)
        if not zygote.no_sandbox:
            sweep_nobody()
            clean_scratch_dirs(zygote.no_sandbox)

    elapsed_ms = int(round((time.monotonic() - started) * 1000))

    if timed_out or sig == signal.SIGXCPU:
        return {
            "verdict": "TL",
            "timeMs": min(elapsed_ms, time_limit_ms),
            "memoryKb": mem_kb,
            "stdout": "",
            "inputPreview": input_preview if is_open else None,
            "preview": None,
            "expectedPreview": expected_preview if is_open else None,
            "error": f"Превышен лимит времени ({time_limit_ms} мс).",
        }

    if verdict == "CRASH":
        return {
            "verdict": "ML" if sig == signal.SIGKILL else "RE",
            "timeMs": elapsed_ms,
            "memoryKb": mem_kb,
            "stdout": "",
            "inputPreview": input_preview if is_open else None,
            "preview": None,
            "expectedPreview": expected_preview if is_open else None,
            "error": (
                "Процесс остановлен из-за превышения лимита памяти."
                if sig == signal.SIGKILL
                else "Процесс завершился аварийно."
            ),
        }

    captured = "".join(captured_parts)
    if len(captured) > STDOUT_CAP:
        captured = captured[:STDOUT_CAP] + "\n… (вывод обрезан)"
    if not is_open and not reveal_errors:
        captured = ""

    return {
        "verdict": verdict,
        "timeMs": elapsed_ms,
        "memoryKb": mem_kb,
        "stdout": captured,
        "inputPreview": input_preview if is_open else None,
        "preview": preview if is_open else None,
        "expectedPreview": expected_preview if is_open else None,
        "error": err_msg,
    }


# ---------------------------------------------------------------------------
# Full job evaluation (used by single-shot, warm-daemon, and broker-verify)
# ---------------------------------------------------------------------------

def _parse_entrant_seed(raw):
    if raw is None or raw == "":
        return 0
    if isinstance(raw, (int, float)):
        return int(raw) & 0x7FFFFFFF
    s = str(raw).strip()
    try:
        return int(s) & 0x7FFFFFFF
    except ValueError:
        h = 2166136261
        for b in s.encode("utf-8"):
            h ^= b
            h = (h * 16777619) & 0xFFFFFFFF
        return h & 0x7FFFFFFF


def evaluate_job(job, zygote, record_hidden=None):
    item_kind = "expr" if str(job.get("kind") or "code") == "expr" else "code"
    code = str(job.get("code") or "")
    mode = str(job.get("mode") or "run")
    entry_name = str(job.get("entryName") or "")
    setup_code = str(job.get("setupCode") or "")
    ref_code = str(job.get("referenceCode") or "")
    starter_code = str(job.get("starterCode") or "").strip()
    entrant_seed = _parse_entrant_seed(job.get("entrantSeed"))
    ast_rules = job.get("ast") or {}
    time_limit_ms = max(500, min(15000, int(job.get("timeLimitMs") or 3000)))
    open_examples = job.get("openExamples") or []
    hidden_checks = str(job.get("hiddenChecks") or "").strip()
    reveal_errors = (mode == "verify")

    ast_verdict, ast_violation = check_ast(code, ast_rules, item_kind)

    run_items = []
    if item_kind == "expr":
        if setup_code.strip():
            run_items.append({
                "ordinal": 1,
                "label": "Входная фикстура",
                "snippets": [setup_code],
                "open": True,
            })
        for idx, ex in enumerate(open_examples):
            ex_code = str(ex.get("code") or "").strip()
            if ex_code:
                run_items.append({
                    "ordinal": len(run_items) + 1,
                    "label": str(ex.get("label") or f"Пример {idx + 1}"),
                    "snippets": [ex_code],
                    "open": True,
                })
        hidden_blocks = _split_expr_hidden_blocks(hidden_checks) if mode in ("submit", "verify") else []
        if hidden_blocks:
            run_items.append({
                "ordinal": len(run_items) + 1,
                "label": "Скрытые фикстуры",
                "snippets": hidden_blocks,
                "open": False,
            })
        if not run_items:
            run_items.append({
                "ordinal": 1,
                "label": "Вычисление выражения",
                "snippets": [""],
                "open": True,
            })
    else:
        for idx, ex in enumerate(open_examples):
            run_items.append({
                "ordinal": idx + 1,
                "label": str(ex.get("label") or f"Пример {idx + 1}"),
                "code": str(ex.get("code") or ""),
                "open": True,
            })
        if mode in ("submit", "verify") and hidden_checks:
            run_items.append({
                "ordinal": len(run_items) + 1,
                "label": "Скрытые unit-проверки",
                "code": hidden_checks,
                "open": False,
            })
        if not run_items:
            run_items.append({
                "ordinal": 1,
                "label": "Выполнение",
                "code": "",
                "open": True,
            })

    if ast_verdict is not None:
        return {
            "t": "result",
            "verdict": ast_verdict,
            "passed": 0,
            "total": len(run_items),
            "timeMs": 0,
            "memoryKb": 0,
            "report": {
                "astViolation": ast_violation,
                "cases": [],
            },
        }

    def _run_all_for_code(candidate_code, candidate_ref, rec_target=None, cap_ms=None):
        eff_tl = min(time_limit_ms, cap_ms) if cap_ms else time_limit_ms
        c_out = []
        c_passed = 0
        c_verdict = "OK"
        c_time = 0
        c_mem = 0
        for item in run_items:
            if item_kind == "expr":
                res = run_expr_case(
                    zygote=zygote,
                    student_expr=candidate_code,
                    ref_expr=candidate_ref,
                    fixture_snippets=item["snippets"],
                    is_open=item["open"],
                    reveal_errors=reveal_errors,
                    time_limit_ms=eff_tl,
                    entrant_seed=entrant_seed,
                    record_fixtures=(rec_target if not item["open"] else None),
                )
            else:
                res = run_code_case(
                    zygote=zygote,
                    student_code=candidate_code,
                    check_code=item["code"],
                    entry_name=entry_name,
                    is_open=item["open"],
                    reveal_errors=reveal_errors,
                    time_limit_ms=eff_tl,
                    entrant_seed=entrant_seed,
                    record_calls=(rec_target if not item["open"] else None),
                )
            v = res["verdict"]
            ok = (v == "OK")
            if ok:
                c_passed += 1
            elif c_verdict == "OK":
                c_verdict = v
            c_time = max(c_time, int(res.get("timeMs") or 0))
            c_mem = max(c_mem, int(res.get("memoryKb") or 0))
            case_entry = {
                "ordinal": item["ordinal"],
                "label": item["label"],
                "open": item["open"],
                "passed": ok,
                "timeMs": res.get("timeMs"),
                "stdout": res.get("stdout") or "",
                "preview": res.get("preview"),
                "error": res.get("error"),
            }
            if res.get("inputPreview") is not None:
                case_entry["inputPreview"] = res["inputPreview"]
            if res.get("expectedPreview") is not None:
                case_entry["expectedPreview"] = res["expectedPreview"]
            c_out.append(case_entry)
        return c_verdict, c_passed, c_time, c_mem, c_out

    eff_ref = code if (item_kind == "expr" and mode == "verify" and not ref_code.strip()) else ref_code
    overall_verdict, passed, peak_time, peak_mem, cases_out = _run_all_for_code(
        code, eff_ref, rec_target=record_hidden
    )

    # Audit T4 safeguard: on teacher verify, reject if the student starter template ALSO passes all checks!
    if mode == "verify" and overall_verdict == "OK" and starter_code:
        if starter_code == code.strip():
            return {
                "t": "result",
                "verdict": "STYLE",
                "passed": 0,
                "total": len(run_items),
                "timeMs": peak_time,
                "memoryKb": peak_mem,
                "report": {
                    "astViolation": {
                        "rule": "starter_passes",
                        "line": 1,
                        "construct": "starterCode",
                        "message": "Стартовый шаблон совпадает с эталонным решением — участник получит полный балл без изменений.",
                    },
                    "cases": cases_out,
                },
            }
        st_ast_v, _ = check_ast(starter_code, ast_rules, item_kind)
        if st_ast_v is None:
            st_verdict, st_passed, _, _, _ = _run_all_for_code(
                starter_code, eff_ref, rec_target=None, cap_ms=1500
            )
            if st_verdict == "OK" and st_passed == len(run_items):
                return {
                    "t": "result",
                    "verdict": "STYLE",
                    "passed": 0,
                    "total": len(run_items),
                    "timeMs": peak_time,
                    "memoryKb": peak_mem,
                    "report": {
                        "astViolation": {
                            "rule": "starter_passes",
                            "line": 1,
                            "construct": "starterCode",
                            "message": "Стартовый шаблон участника уже проходит все проверки — упростите шаблон или добавьте более строгие тесты.",
                        },
                        "cases": cases_out,
                    },
                }

    return {
        "t": "result",
        "verdict": overall_verdict,
        "passed": passed,
        "total": len(run_items),
        "timeMs": peak_time,
        "memoryKb": peak_mem,
        "report": {
            "astViolation": None,
            "cases": cases_out,
        },
    }


# ---------------------------------------------------------------------------
# Kubernetes Broker Split-Pod Handlers (--broker-student & --broker-grade)
# ---------------------------------------------------------------------------

def _write_atomic_json(target_path, payload):
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    tmp = target_path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False)
    os.replace(tmp, target_path)


def run_broker_student(zygote):
    with open("/input/job.json", "r", encoding="utf-8") as fh:
        job = json.load(fh)

    calls_b64 = job.get("callsB64")
    # Open examples only first
    open_job = dict(job)
    open_job["mode"] = "run"
    open_job["hiddenChecks"] = ""
    open_res = evaluate_job(open_job, zygote)

    if calls_b64 is None or open_res["verdict"] in ("CE", "STYLE"):
        _write_atomic_json("/out/trainer-student.json", {
            "kind": "final" if calls_b64 is None else "aborted_ast",
            "result": open_res,
        })
        return

    item_kind = "expr" if str(job.get("kind") or "code") == "expr" else "code"
    code = str(job.get("code") or "")
    entry_name = str(job.get("entryName") or "")
    time_limit_ms = max(500, min(15000, int(job.get("timeLimitMs") or 3000)))
    recorded_inputs = safe_unpack(base64.b64decode(calls_b64.encode("ascii")))

    started = time.monotonic()
    deadline = started + (time_limit_ms / 1000.0) + 0.35
    cpu_sec = max(1, int(math.ceil(time_limit_ms / 1000.0)) + 1)

    worker_pid, sock = zygote.spawn_case_worker()
    outputs = []
    hidden_status = "ok"
    hidden_err = None
    timed_out = False

    def _rem():
        r = deadline - time.monotonic()
        if r <= 0:
            raise TimeoutError()
        return r

    try:
        sock.settimeout(_rem())
        send_frame(sock, (item_kind, code, entry_name, cpu_sec))
        sock.settimeout(_rem())
        init_rep = recv_frame(sock)
        if init_rep is None:
            hidden_status = "crash"
        elif init_rep[0] in ("init_ml", "init_re"):
            hidden_status = "ml" if init_rep[0] == "init_ml" else "re"
            hidden_err = init_rep[1]
        else:
            for item_in in recorded_inputs:
                sock.settimeout(_rem())
                if item_kind == "expr":
                    send_frame(sock, ("eval", item_in))
                else:
                    fn_name, args, kwargs = item_in
                    send_frame(sock, ("call", fn_name, args, kwargs))
                sock.settimeout(_rem())
                rep = recv_frame(sock)
                if rep is None:
                    hidden_status = "crash"
                    break
                if rep[0] == "ml":
                    hidden_status = "ml"
                    break
                if rep[0] == "re":
                    outputs.append(("re", rep[1]))
                    break
                _, ret_val, mut_pos, mut_kw, _ = rep
                outputs.append(("ok", ret_val, mut_pos, mut_kw))
            try:
                sock.settimeout(0.2)
                send_frame(sock, ("stop",))
            except Exception:
                pass
    except (TimeoutError, socket.timeout):
        timed_out = True
        hidden_status = "tl"
    finally:
        try:
            sock.close()
        except Exception:
            pass
        _, sig, mem_kb = zygote.reap_worker(worker_pid, kill_first=True)

    elapsed_ms = int(round((time.monotonic() - started) * 1000))
    if timed_out or sig == signal.SIGXCPU:
        hidden_status = "tl"
    elif hidden_status == "crash" and sig == signal.SIGKILL:
        hidden_status = "ml"

    _write_atomic_json("/out/trainer-student.json", {
        "kind": "split",
        "openResult": open_res,
        "hiddenStatus": hidden_status,
        "hiddenError": hidden_err,
        "hiddenTimeMs": min(elapsed_ms, time_limit_ms) if hidden_status == "tl" else elapsed_ms,
        "hiddenMemoryKb": mem_kb,
        "outputsB64": base64.b64encode(safe_pack(outputs)).decode("ascii"),
    })


def run_broker_grade(zygote):
    with open("/secret/job.json", "r", encoding="utf-8") as fh:
        job = json.load(fh)

    phase = str(job.get("brokerPhase") or "verify")
    if phase in ("verify", "prepare"):
        recorded = []
        res = evaluate_job(job, zygote, record_hidden=recorded)
        res["callsB64"] = base64.b64encode(safe_pack(recorded)).decode("ascii")
        _write_atomic_json("/out/trainer-grade.json", res)
        return

    # grade phase: NEVER executes student code; replays unpacked outputs against hiddenChecks
    with open("/submission/trainer-student.json", "r", encoding="utf-8") as fh:
        sub = json.load(fh)

    if sub.get("kind") == "aborted_ast":
        res = sub["result"]
        res["total"] = int(res.get("total") or 0) + 1
        _write_atomic_json("/out/trainer-grade.json", res)
        return

    open_res = sub["openResult"]
    cases_out = list(open_res["report"]["cases"])
    passed = int(open_res["passed"])
    overall_verdict = str(open_res["verdict"])
    peak_time = max(int(open_res.get("timeMs") or 0), int(sub.get("hiddenTimeMs") or 0))
    peak_mem = max(int(open_res.get("memoryKb") or 0), int(sub.get("hiddenMemoryKb") or 0))

    h_status = str(sub.get("hiddenStatus") or "crash")
    h_verdict = "OK"
    h_err = None

    if h_status == "tl":
        h_verdict = "TL"
        h_err = f"Превышен лимит времени ({int(job.get('timeLimitMs') or 3000)} мс)."
    elif h_status == "ml":
        h_verdict = "ML"
        h_err = "MemoryError: превышен лимит памяти"
    elif h_status in ("re", "crash"):
        h_verdict = "RE"
        h_err = "RuntimeError: ошибка выполнения на скрытой проверке."
    else:
        outputs = safe_unpack(base64.b64decode(str(sub.get("outputsB64") or "").encode("ascii")))
        item_kind = "expr" if str(job.get("kind") or "code") == "expr" else "code"
        entrant_seed = _parse_entrant_seed(job.get("entrantSeed"))
        hidden_checks = str(job.get("hiddenChecks") or "").strip()
        ref_code = str(job.get("referenceCode") or "")
        entry_name = str(job.get("entryName") or "")

        try:
            if item_kind == "expr":
                blocks = _split_expr_hidden_blocks(hidden_checks)
                if len(outputs) < len(blocks):
                    if outputs and outputs[-1][0] == "re":
                        h_verdict = "RE"
                        h_err = "RuntimeError: ошибка вычисления выражения на скрытой фикстуре."
                    else:
                        h_verdict = "RE"
                        h_err = "Неполный ответ на скрытых фикстурах."
                else:
                    for idx, snippet in enumerate(blocks):
                        entry_out = outputs[idx]
                        if entry_out[0] == "re":
                            h_verdict = "RE"
                            h_err = "RuntimeError: ошибка вычисления выражения на скрытой фикстуре."
                            break
                        fixture_dict = _build_fixture_dict(snippet, entrant_seed)
                        expected_val = _eval_reference_expr(ref_code, fixture_dict, entrant_seed)
                        compare_expr_values(entry_out[1], expected_val)
            else:
                cursor = [0]

                def _replay_call(fn_name, args, kwargs):
                    i = cursor[0]
                    cursor[0] = i + 1
                    if i >= len(outputs):
                        raise WorkerFailure("RE", "Недостаточно вызовов в записанном ответе")
                    item_out = outputs[i]
                    if item_out[0] == "re":
                        raise WorkerFailure("RE", item_out[1])
                    _, ret_val, mut_pos, mut_kw = item_out
                    for idx_pos, updated_val in mut_pos:
                        if 0 <= idx_pos < len(args):
                            _apply_inplace_mutation(args[idx_pos], updated_val)
                    for k_name, updated_val in mut_kw:
                        if k_name in kwargs:
                            _apply_inplace_mutation(kwargs[k_name], updated_val)
                    return ret_val

                proxy = RemoteSolutionProxy(_replay_call, {})
                ns = _trusted_helpers(entrant_seed)
                if entry_name:
                    ns[entry_name] = getattr(proxy, entry_name)
                ns["sol"] = proxy
                exec(compile(hidden_checks, "<hidden_checks>", "exec"), ns)
        except AssertionError as exc:
            h_verdict = "WA"
            h_err = sanitize_hidden_error(exc)
        except WorkerFailure:
            h_verdict = "RE"
            h_err = "RuntimeError: ошибка выполнения на скрытой проверке."
        except BaseException as exc:
            h_verdict = "RE"
            h_err = sanitize_hidden_error(exc)

    h_ok = (h_verdict == "OK")
    if h_ok:
        passed += 1
    elif overall_verdict == "OK":
        overall_verdict = h_verdict

    cases_out.append({
        "ordinal": len(cases_out) + 1,
        "label": "Скрытые фикстуры" if str(job.get("kind") or "code") == "expr" else "Скрытые unit-проверки",
        "open": False,
        "passed": h_ok,
        "timeMs": sub.get("hiddenTimeMs"),
        "stdout": "",
        "preview": None,
        "error": h_err,
    })

    _write_atomic_json("/out/trainer-grade.json", {
        "t": "result",
        "verdict": overall_verdict,
        "passed": passed,
        "total": len(cases_out),
        "timeMs": peak_time,
        "memoryKb": peak_mem,
        "report": {
            "astViolation": None,
            "cases": cases_out,
        },
    })


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------

def main():
    args = set(sys.argv[1:])
    warm_daemon = "--warm-daemon" in args
    broker_student = "--broker-student" in args
    broker_grade = "--broker-grade" in args

    no_sandbox = (
        os.environ.get("COLLOQ_TRAINER_NO_SANDBOX") == "1"
        or broker_student
        or broker_grade
    )
    if os.environ.get("COLLOQ_TRAINER_NO_SANDBOX") == "1" and os.geteuid() == 0:
        sys.stdout.write(
            json.dumps({"t": "result", "verdict": "SE", "systemDetail": "COLLOQ_TRAINER_NO_SANDBOX refused as root"}) + "\n"
        )
        return

    # Fork clean Zygote BEFORE reading any job JSON or hiddenChecks!
    zygote = start_zygote(no_sandbox=no_sandbox)
    try:
        if broker_student:
            run_broker_student(zygote)
            return
        if broker_grade:
            run_broker_grade(zygote)
            return

        if warm_daemon:
            sys.stdout.write(json.dumps({"t": "ready"}) + "\n")
            sys.stdout.flush()
            while True:
                line = sys.stdin.readline()
                if not line:
                    break
                line = line.strip()
                if not line:
                    continue
                try:
                    job = json.loads(line)
                except Exception as exc:
                    sys.stdout.write(
                        json.dumps({"t": "result", "verdict": "SE", "systemDetail": f"bad job json: {exc}"}) + "\n"
                    )
                    sys.stdout.flush()
                    continue
                try:
                    res = evaluate_job(job, zygote)
                except BaseException as exc:
                    res = {"t": "result", "verdict": "SE", "systemDetail": f"harness error: {exc}"}
                finally:
                    job = None
                    if not no_sandbox:
                        sweep_nobody()
                        clean_scratch_dirs(no_sandbox)
                    gc.collect()
                sys.stdout.write(json.dumps(res) + "\n")
                sys.stdout.flush()
            return

        # Single-job mode
        try:
            job = json.loads(sys.stdin.read())
        except Exception as exc:
            sys.stdout.write(
                json.dumps({"t": "result", "verdict": "SE", "systemDetail": f"bad job json: {exc}"}) + "\n"
            )
            return
        res = evaluate_job(job, zygote)
        sys.stdout.write(json.dumps(res) + "\n")
        sys.stdout.flush()
    finally:
        zygote.close()


if __name__ == "__main__":
    main()
`

export const TRAINER_HARNESS_REVISION = createHash('sha256')
  .update(TRAINER_HARNESS_SOURCE)
  .digest('hex')
  .slice(0, 12)

export const TRAINER_HARNESS_FILE = 'trainer_harness.py'

let materializedDir: string | null = null
let materializedBrokerDir: string | null = null

export function trainerHarnessDir(): string {
  if (materializedDir) return materializedDir
  const dir = path.join(trainersDir, '.harness', TRAINER_HARNESS_REVISION)
  trainersFs.mkdirSync(dir, { recursive: true })
  trainersFs.chmodSync(dir, 0o755)
  const file = path.join(dir, TRAINER_HARNESS_FILE)
  if (!trainersFs.existsSync(file)) {
    const tmp = path.join(dir, `.${TRAINER_HARNESS_FILE}-${TRAINER_HARNESS_REVISION}.tmp`)
    trainersFs.writeFileSync(tmp, Buffer.from(TRAINER_HARNESS_SOURCE, 'utf8'), { mode: 0o644 })
    trainersFs.renameSync(tmp, file)
    trainersFs.chmodSync(file, 0o644)
  }
  materializedDir = dir
  return dir
}

/** Materializes `data/trainers/harness/trainer_harness.py` for Kubernetes PVC mounts. */
export function trainerBrokerHarnessDir(): string {
  if (materializedBrokerDir) return materializedBrokerDir
  const dir = path.join(trainersDir, 'harness')
  trainersFs.mkdirSync(dir, { recursive: true })
  trainersFs.chmodSync(dir, 0o755)
  const file = path.join(dir, TRAINER_HARNESS_FILE)
  const tmp = path.join(dir, `.${TRAINER_HARNESS_FILE}-${TRAINER_HARNESS_REVISION}.tmp`)
  trainersFs.writeFileSync(tmp, Buffer.from(TRAINER_HARNESS_SOURCE, 'utf8'), { mode: 0o644 })
  trainersFs.renameSync(tmp, file)
  trainersFs.chmodSync(file, 0o644)
  materializedBrokerDir = dir
  return dir
}

export function forgetTrainerHarness(): void {
  materializedDir = null
  materializedBrokerDir = null
}
