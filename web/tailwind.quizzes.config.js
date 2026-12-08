import base, { quizSources } from './tailwind.config.js'

/**
 * The quiz screens' utilities, and only theirs (see quizSources): the same
 * theme, variants and flags as index.css, no preflight — that sheet is already
 * on the page. A class both sheets need is in both; the quiz copy comes later
 * in the cascade, in the same order Tailwind gives it in one sheet.
 */
/** @type {import('tailwindcss').Config} */
export default {
  ...base,
  content: quizSources,
  corePlugins: { ...base.corePlugins, preflight: false },
}
