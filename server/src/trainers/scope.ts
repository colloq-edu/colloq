/**
 * Staff scoping for Trainers & Tests, matching `contests/scope.ts`:
 * - an owner sees and manages every trainer;
 * - a teacher sees trainers they created (`createdBy === staff.id`) or
 *   trainers attached to a course they teach (`canSeeCourse`);
 * - deletion belongs to an owner or the creator.
 */
import { canSeeCourse, isOwner, type StaffLike } from '../admin/access.js'
import type { Trainer } from '@shared/trainers'

type Scoped = Pick<Trainer, 'createdBy' | 'courseId'>

export function canSeeTrainer(
  staff: StaffLike | null | undefined,
  trainer: Scoped | null | undefined,
): boolean {
  if (!staff || !trainer) return false
  if (isOwner(staff)) return true
  if (trainer.createdBy !== null && trainer.createdBy === staff.id) return true
  if (trainer.courseId) return canSeeCourse(staff, trainer.courseId)
  return false
}

export function canDeleteTrainer(
  staff: StaffLike | null | undefined,
  trainer: Scoped | null | undefined,
): boolean {
  if (!staff || !trainer) return false
  return isOwner(staff) || (trainer.createdBy !== null && trainer.createdBy === staff.id)
}
