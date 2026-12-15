import { DEFAULT_SCORING_BY_PRESET } from '@shared/trainers'
import {
  NO_LOOPS,
  codeSeed,
  exprSeed,
  multipleSeed,
  numberSeed,
  orderSeed,
  singleSeed,
  type TrainerPackDefinition,
} from './helpers.js'

export const CLASS_CHECK_20_PACK: TrainerPackDefinition = {
  id: 'class-check-20',
  title: 'Тест после занятия · 20 мин',
  subtitle: 'Личный таймер 20 мин · 4 вопроса + выражение Pandas + 2 функции Python · готовая ведомость XLSX',
  defaultSlug: 'class-check',
  blurb: 'Короткая проверочная в конце занятия: вопросы на понимание, однострочное выражение Pandas и две векторные функции.',
  description:
    'На прохождение даётся 20 минут с момента нажатия «Начать тест». На кодовых заданиях доступны 2 бесплатных предварительных запуска на открытых примерах.',
  preset: 'check',
  scoring: { ...DEFAULT_SCORING_BY_PRESET.check },
  chapters: ['Проверочная после занятия'],
  items: [
    singleSeed({
      ch: 0,
      title: 'Сложность матрично-векторного умножения (n × d) на (d,)',
      points: 10,
      prompt:
        'Какова асимптотическая сложность вычисления произведения плотной матрицы `X` размера `n × d` на вектор `w` длины `d`?',
      options: [
        ['a', 'O(n + d)'],
        ['b', 'O(n · d)'],
        ['c', 'O(n² · d)'],
        ['d', 'O(d³)'],
      ],
      correct: 'b',
      explanation: 'Каждая из `n` строк скалярно умножается на вектор длины `d`, итого `O(n · d)` операций.',
    }),
    multipleSeed({
      ch: 0,
      title: 'Какие операции в NumPy возвращают view (без копирования буфера)?',
      points: 15,
      prompt:
        'Отметьте ВСЕ операции над непрерывным C-contiguous массивом `a = np.arange(12)`, которые возвращают представление (`view`), разделяющее память с `a`:',
      options: [
        ['a', 'Срез с шагом: `a[::2]`'],
        ['b', 'Изменение формы: `a.reshape(3, 4)`'],
        ['c', 'Булева маска: `a[a > 5]`'],
        ['d', 'Индексация списком: `a[[0, 3, 7]]`'],
      ],
      correct: ['a', 'b'],
      explanation:
        'Срезы и совместимый `reshape` возвращают `view`; булева и списковая индексация всегда создают копию.',
    }),
    numberSeed({
      ch: 0,
      title: 'Среднеквадратичная ошибка (MSE) на трёх объектах',
      points: 10,
      prompt:
        'Истинные ответы `y = [2, 5, 8]`, прогнозы модели `y_hat = [3, 3, 10]`. Чему равен `MSE = mean((y - y_hat)²)`? Ответ дайте десятичной дробью с точностью до `0.01`.',
      value: 3,
      tolerance: 0.02,
      hint: 'Квадраты ошибок: `(2-3)² = 1`, `(5-3)² = 4`, `(8-10)² = 4`.',
      explanation: '`(1 + 4 + 4) / 3 = 9 / 3 = 3.0`.',
    }),
    orderSeed({
      ch: 0,
      title: 'Порядок обучения пайплайна без утечки данных (data leakage)',
      points: 15,
      prompt:
        'Расположите шаги обучения линейной модели с нормировкой признаков в единственно корректном порядке без утечки из теста:',
      steps: [
        ['s1', 'Разбить выборку на `X_train, X_test, y_train, y_test`'],
        ['s2', 'Обучить `StandardScaler.fit` только на `X_train`'],
        ['s3', 'Преобразовать `X_train` и `X_test` методом `scaler.transform`'],
        ['s4', 'Обучить модель на `X_train_scaled` и оценить метрику на `X_test_scaled`'],
      ],
      explanation:
        'Любой `fit` препроцессора до `train_test_split` или на объединённой выборке переносит статистики теста в обучение.',
    }),
    exprSeed({
      ch: 0,
      title: 'Доля выручки каждой строки внутри своего города (Pandas выражение)',
      points: 15,
      prompt:
        'Запишите одно выражение Pandas, возвращающее `Series` долей `df["sales"]` от суммы `sales` внутри `df["city"]`.',
      setup: 'df = pd.DataFrame({"city": ["MSK", "MSK", "SPB"], "sales": [30.0, 70.0, 50.0]})',
      starter: 'df["sales"]',
      ref: 'df["sales"] / df.groupby("city")["sales"].transform("sum")',
      hidden: 'df = pd.DataFrame({"city": ["A", "B", "A", "B"], "sales": [10.0, 40.0, 30.0, 60.0]})',
      hint: 'Поделите `df["sales"]` на `df.groupby("city")["sales"].transform("sum")`.',
    }),
    codeSeed({
      ch: 0,
      title: 'Косинусное сходство вектора запроса со строками матрицы',
      difficulty: 2,
      points: 20,
      ast: NO_LOOPS,
      prompt:
        'Реализуйте `cosine_sim(X, q)`: по ненулевой матрице `X` формы `(n, d)` и ненулевому вектору `q` формы `(d,)` верните 1D-массив длины `n` косинусных сходств без циклов.',
      entry: 'cosine_sim',
      starter: 'import numpy as np\n\ndef cosine_sim(X: np.ndarray, q: np.ndarray) -> np.ndarray:\n    ...',
      exampleLabel: 'Пример 1 · ортогональный и сонаправленный векторы',
      exampleCode:
        'X = np.array([[1.0, 0.0], [0.0, 2.0], [-3.0, 0.0]])\nq = np.array([5.0, 0.0])\nout = cosine_sim(X, q)\nassert_allclose(out, [1.0, 0.0, -1.0], atol=1e-7)',
      ref: 'import numpy as np\n\ndef cosine_sim(X: np.ndarray, q: np.ndarray) -> np.ndarray:\n    dots = X @ q\n    norms = np.linalg.norm(X, axis=1) * np.linalg.norm(q)\n    return dots / norms',
      hidden:
        'rng = np.random.default_rng(5)\nX = rng.normal(size=(50, 12))\nq = rng.normal(size=(12,))\nref = (X @ q) / (np.linalg.norm(X, axis=1) * np.linalg.norm(q))\nassert_allclose(sol.cosine_sim(X, q), ref, rtol=1e-6)',
      hint: 'Числитель — `X @ q`, знаменатель — `np.linalg.norm(X, axis=1) * np.linalg.norm(q)`.',
    }),
    codeSeed({
      ch: 0,
      title: 'Точность бинарного классификатора по порогу вероятности',
      difficulty: 1,
      points: 20,
      ast: NO_LOOPS,
      prompt:
        'Напишите `accuracy_at_threshold(y_true, y_prob, thr)`: предскажите класс `1`, если `y_prob >= thr`, иначе `0`, и верните долю совпадений с `y_true` (`float`) без циклов.',
      entry: 'accuracy_at_threshold',
      starter:
        'import numpy as np\n\ndef accuracy_at_threshold(y_true: np.ndarray, y_prob: np.ndarray, thr: float) -> float:\n    ...',
      exampleLabel: 'Пример 1 · порог 0.5',
      exampleCode:
        'yt = np.array([0, 1, 1, 0])\nyp = np.array([0.2, 0.8, 0.4, 0.1])\nout = accuracy_at_threshold(yt, yp, 0.5)\nassert abs(float(out) - 0.75) < 1e-7',
      ref: 'import numpy as np\n\ndef accuracy_at_threshold(y_true: np.ndarray, y_prob: np.ndarray, thr: float) -> float:\n    preds = (np.asarray(y_prob) >= thr).astype(np.int64)\n    return float(np.mean(preds == np.asarray(y_true)))',
      hidden:
        'rng = np.random.default_rng(13)\nyt = rng.integers(0, 2, size=100)\nyp = rng.random(size=100)\nfor thr in [0.2, 0.5, 0.8]:\n    exp = float(np.mean((yp >= thr).astype(int) == yt))\n    assert abs(float(sol.accuracy_at_threshold(yt, yp, thr)) - exp) < 1e-7',
      hint: 'Сравнение `(y_prob >= thr) == y_true` даёт булев массив совпадений, а `.mean()` считает их долю.',
    }),
  ],
}
