/**
 * A QR code encoder: byte mode, error correction level M, versions 1–40.
 *
 * Written here rather than pulled in, because it is a few hundred lines of a
 * fixed, well-documented algorithm (ISO/IEC 18004), and the quiz lobby needs
 * exactly one thing from it: a URL drawn as a square of modules. The
 * structure follows the standard's steps; the reference that made it short
 * is Project Nayuki's description of the same algorithm. A test decodes the
 * output with `zbarimg` where that tool exists.
 */

type Level = 'L' | 'M' | 'Q' | 'H'

const LEVEL_INDEX: Record<Level, number> = { L: 0, M: 1, Q: 2, H: 3 }
/** The two format bits of each level (L 01, M 00, Q 11, H 10). */
const LEVEL_FORMAT: Record<Level, number> = { L: 1, M: 0, Q: 3, H: 2 }

// Per level, per version (index 0 unused): error correction codewords per block…
const ECC_PER_BLOCK: number[][] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
]
// …and the number of blocks.
const BLOCKS: number[][] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
]

/** Modules that carry data and error correction (not function patterns) in a version. */
function rawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2
    result -= (25 * align - 10) * align - 55
    if (version >= 7) result -= 36
  }
  return result
}

function dataCodewords(version: number, level: Level): number {
  const l = LEVEL_INDEX[level]
  return Math.floor(rawDataModules(version) / 8) - ECC_PER_BLOCK[l][version] * BLOCKS[l][version]
}

/* ------------------------------------------------------- Reed–Solomon GF(256) */

function gfMultiply(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z & 0xff
}

function rsDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0)
  result[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < result.length; j += 1) {
      result[j] = gfMultiply(result[j], root)
      if (j + 1 < result.length) result[j] ^= result[j + 1]
    }
    root = gfMultiply(root, 0x02)
  }
  return result
}

function rsRemainder(data: readonly number[], divisor: readonly number[]): number[] {
  const result = new Array<number>(divisor.length).fill(0)
  for (const byte of data) {
    const factor = byte ^ (result.shift() as number)
    result.push(0)
    divisor.forEach((coefficient, i) => {
      result[i] ^= gfMultiply(coefficient, factor)
    })
  }
  return result
}

/* ---------------------------------------------------------------- encoder */

function bitAt(value: number, i: number): boolean {
  return ((value >>> i) & 1) !== 0
}

/**
 * The modules of a QR code for `text` (UTF-8, byte mode): `true` is dark.
 * Throws when the text does not fit version 40.
 */
export function qrMatrix(text: string, level: Level = 'M'): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text))
  // Beyond ASCII, an ECI header says the bytes are UTF-8 (assignment 26);
  // without it a reader may guess Shift-JIS or Latin-1 and show mojibake.
  const utf8 = bytes.some((byte) => byte > 0x7f)
  const eciBits = utf8 ? 12 : 0

  // The smallest version that holds the data.
  let version = 1
  for (; ; version += 1) {
    if (version > 40) throw new Error('QR: the text is too long')
    const countBits = version <= 9 ? 8 : 16
    const needed = eciBits + 4 + countBits + bytes.length * 8
    if (needed <= dataCodewords(version, level) * 8) break
  }
  const size = version * 4 + 17
  const capacity = dataCodewords(version, level) * 8

  // The bit stream: mode, count, bytes, terminator, padding.
  const bits: number[] = []
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1)
  }
  if (utf8) {
    push(0b0111, 4)
    push(26, 8)
  }
  push(0b0100, 4)
  push(bytes.length, version <= 9 ? 8 : 16)
  for (const byte of bytes) push(byte, 8)
  push(0, Math.min(4, capacity - bits.length))
  push(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j]
    data.push(byte)
  }

  // Split into blocks, add error correction, interleave.
  const l = LEVEL_INDEX[level]
  const blockCount = BLOCKS[l][version]
  const eccLength = ECC_PER_BLOCK[l][version]
  const rawCodewords = Math.floor(rawDataModules(version) / 8)
  const shortBlocks = blockCount - (rawCodewords % blockCount)
  const shortLength = Math.floor(rawCodewords / blockCount)
  const divisor = rsDivisor(eccLength)
  const blocks: number[][] = []
  for (let i = 0, k = 0; i < blockCount; i += 1) {
    const dataLength = shortLength - eccLength + (i < shortBlocks ? 0 : 1)
    const chunk = data.slice(k, k + dataLength)
    k += dataLength
    const ecc = rsRemainder(chunk, divisor)
    // Short blocks get a placeholder so every block has the same length.
    if (i < shortBlocks) chunk.push(0)
    blocks.push([...chunk, ...ecc])
  }
  const codewords: number[] = []
  for (let i = 0; i < blocks[0].length; i += 1) {
    blocks.forEach((block, j) => {
      if (i !== shortLength - eccLength || j >= shortBlocks) codewords.push(block[i])
    })
  }

  // Function patterns.
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fixed: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark
    fixed[y][x] = true
  }
  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = cx + dx
        const y = cy + dy
        if (x < 0 || y < 0 || x >= size || y >= size) continue
        const distance = Math.max(Math.abs(dx), Math.abs(dy))
        set(x, y, distance !== 2 && distance !== 4)
      }
    }
  }
  finder(3, 3)
  finder(size - 4, 3)
  finder(3, size - 4)
  const positions: number[] = []
  if (version > 1) {
    const count = Math.floor(version / 7) + 2
    const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2
    positions.push(6)
    for (let pos = size - 7; positions.length < count; pos -= step) positions.splice(1, 0, pos)
  }
  positions.forEach((y, i) => {
    positions.forEach((x, j) => {
      const corner = (i === 0 && j === 0) || (i === 0 && j === positions.length - 1) || (i === positions.length - 1 && j === 0)
      if (corner) return
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
      }
    })
  })
  const drawFormat = (mask: number) => {
    const formatData = (LEVEL_FORMAT[level] << 3) | mask
    let rem = formatData
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const format = ((formatData << 10) | rem) ^ 0x5412
    for (let i = 0; i <= 5; i += 1) set(8, i, bitAt(format, i))
    set(8, 7, bitAt(format, 6))
    set(8, 8, bitAt(format, 7))
    set(7, 8, bitAt(format, 8))
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bitAt(format, i))
    for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bitAt(format, i))
    for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bitAt(format, i))
    set(8, size - 8, true)
  }
  drawFormat(0)
  if (version >= 7) {
    let rem = version
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const versionBits = (version << 12) | rem
    for (let i = 0; i < 18; i += 1) {
      const dark = bitAt(versionBits, i)
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      set(a, b, dark)
      set(b, a, dark)
    }
  }

  // The codewords, in the zigzag from the bottom-right corner.
  let bit = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j
        const upward = ((right + 1) & 2) === 0
        const y = upward ? size - 1 - vert : vert
        if (!fixed[y][x] && bit < codewords.length * 8) {
          modules[y][x] = bitAt(codewords[bit >>> 3], 7 - (bit & 7))
          bit += 1
        }
      }
    }
  }

  // The mask with the lowest penalty.
  const masked = (mask: number): boolean[][] => {
    const out = modules.map((row) => [...row])
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (fixed[y][x]) continue
        let flip: boolean
        switch (mask) {
          case 0: flip = (x + y) % 2 === 0; break
          case 1: flip = y % 2 === 0; break
          case 2: flip = x % 3 === 0; break
          case 3: flip = (x + y) % 3 === 0; break
          case 4: flip = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break
          case 5: flip = ((x * y) % 2) + ((x * y) % 3) === 0; break
          case 6: flip = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break
          default: flip = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
        }
        if (flip) out[y][x] = !out[y][x]
      }
    }
    return out
  }
  let best: boolean[][] | null = null
  let bestPenalty = Infinity
  for (let mask = 0; mask < 8; mask += 1) {
    drawFormat(mask)
    const candidate = masked(mask)
    const penalty = qrPenalty(candidate)
    if (penalty < bestPenalty) {
      best = candidate
      bestPenalty = penalty
    }
  }
  return best as boolean[][]
}

/** The standard's penalty score of a masked symbol (lower reads better). */
function qrPenalty(m: boolean[][]): number {
  const size = m.length
  let penalty = 0
  const line = (get: (i: number) => boolean) => {
    let run = 1
    for (let i = 1; i <= size; i += 1) {
      if (i < size && get(i) === get(i - 1)) run += 1
      else {
        if (run >= 5) penalty += run - 2
        run = 1
      }
    }
    // A finder-like 1:1:3:1:1 pattern with four light modules on a side.
    for (let i = 0; i + 6 < size; i += 1) {
      const core =
        get(i) && !get(i + 1) && get(i + 2) && get(i + 3) && get(i + 4) && !get(i + 5) && get(i + 6)
      if (!core) continue
      const lightBefore = [1, 2, 3, 4].every((k) => i - k < 0 || !get(i - k))
      const lightAfter = [1, 2, 3, 4].every((k) => i + 6 + k >= size || !get(i + 6 + k))
      if (lightBefore || lightAfter) penalty += 40
    }
  }
  for (let y = 0; y < size; y += 1) line((x) => m[y][x])
  for (let x = 0; x < size; x += 1) line((y) => m[y][x])
  let dark = 0
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (m[y][x]) dark += 1
      if (x + 1 < size && y + 1 < size && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) {
        penalty += 3
      }
    }
  }
  const total = size * size
  penalty += Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10
  return penalty
}

/**
 * One SVG path for the dark modules, in module units, with a quiet zone of
 * `margin` modules: draw it in a `viewBox="0 0 N N"` where N is the returned
 * `size`.
 */
export function qrPath(matrix: boolean[][], margin = 4): { d: string; size: number } {
  const parts: string[] = []
  matrix.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x]) {
        x += 1
        continue
      }
      const start = x
      while (x < row.length && row[x]) x += 1
      parts.push(`M${start + margin} ${y + margin}h${x - start}v1h${start - x}z`)
    }
  })
  return { d: parts.join(''), size: matrix.length + margin * 2 }
}
