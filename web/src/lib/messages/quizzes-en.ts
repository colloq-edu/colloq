/*
 * The quiz pages' dictionary — one language; about the two kinds of file see
 * room-ru.ts.
 *
 * A set of its own: `/q/**` is a phone in a hall or a projector, neither the
 * room nor the panel. The common words, the server's refusals and the quiz
 * catalog are all that is said here.
 */
import { registerMessages } from '@shared/i18n-runtime'
import { commonMessages } from '@shared/locales/common'
import { quizzesMessages } from '@shared/locales/quizzes'
import { serverMessages } from '@shared/locales/server'

registerMessages(commonMessages, quizzesMessages, serverMessages)
