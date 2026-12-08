/**
 * Which quizzes a staff member runs — the panel's scope rule, word for word
 * the contests' (contests/scope.ts):
 *  - an owner runs every quiz;
 *  - a teacher runs a quiz they created (`created_by` is a staff id, so a
 *    rename does not lose it);
 *  - a teacher runs a quiz of a course they teach (admin/access.ts ·
 *    canSeeCourse).
 *
 * Asked by every per-id door of the panel (routes/admin-quizzes.ts · quizOf,
 * runOf), by the host's socket (quizzes/socket.ts) and by the list of live
 * runs. A run is seen through its quiz: whoever may open the quiz may drive
 * and read its runs.
 */
import { canSeeCourse, isOwner, type StaffLike } from '../admin/access.js'

interface Scoped {
  createdBy: string | null
  courseId: string | null
}

export function canSeeQuiz(staff: StaffLike | null | undefined, quiz: Scoped | null | undefined): boolean {
  if (!staff || !quiz) return false
  if (isOwner(staff)) return true
  if (quiz.createdBy !== null && quiz.createdBy === staff.id) return true
  if (quiz.courseId) return canSeeCourse(staff, quiz.courseId)
  return false
}

/**
 * Who may delete a quiz: an owner, or the teacher who created it. A course's
 * other teachers may run it and read its results, not take it down — the
 * contests' rule (contests/scope.ts · canDeleteContest).
 */
export function canDeleteQuiz(staff: StaffLike | null | undefined, quiz: Scoped | null | undefined): boolean {
  if (!staff || !quiz) return false
  return isOwner(staff) || (quiz.createdBy !== null && quiz.createdBy === staff.id)
}
