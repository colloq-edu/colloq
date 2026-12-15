/**
 * Event bus for Trainers & Tests so participant & teacher SSE streams push
 * updates without polling SQLite every second.
 */
import { EventEmitter } from 'node:events'
import { randomBytes } from 'node:crypto'

export type TrainerChange = 'revision' | 'attempt' | 'run' | 'progress'

export interface TrainerEvent {
  trainerId: string
  change: TrainerChange
  entrantId: string | null
}

const emitter = new EventEmitter()
emitter.setMaxListeners(0)
const EVERY = '*'

const pending = new Map<string, TrainerEvent>()
let scheduled = false

const LIFE = randomBytes(4).toString('hex')
const attemptCounters = new Map<string, number>()

function flush(): void {
  scheduled = false
  const batch = [...pending.values()]
  pending.clear()
  for (const event of batch) {
    if (event.trainerId) emitter.emit(event.trainerId, event)
    emitter.emit(EVERY, event)
  }
}

export function noteTrainer(
  trainerId: string,
  change: TrainerChange,
  entrantId: string | null = null,
): void {
  if (change === 'attempt' || change === 'run' || change === 'progress') {
    attemptCounters.set(trainerId, (attemptCounters.get(trainerId) ?? 0) + 1)
  }
  pending.set(`${trainerId}\u0000${change}\u0000${entrantId ?? ''}`, {
    trainerId,
    change,
    entrantId,
  })
  if (scheduled) return
  scheduled = true
  setImmediate(flush)
}

export function noteTrainerRunnerChanged(): void {
  pending.set('\u0000runner', { trainerId: '', change: 'revision', entrantId: null })
  if (scheduled) return
  scheduled = true
  setImmediate(flush)
}

export function watchTrainer(
  trainerId: string,
  listener: (event: TrainerEvent) => void,
): () => void {
  emitter.on(trainerId, listener)
  return () => {
    emitter.off(trainerId, listener)
  }
}

export function watchTrainers(listener: (event: TrainerEvent) => void): () => void {
  emitter.on(EVERY, listener)
  return () => {
    emitter.off(EVERY, listener)
  }
}

export function trainerAttemptsVersion(trainerId: string): string {
  return `${LIFE}.${attemptCounters.get(trainerId) ?? 0}`
}

export function trainerEventsPending(): boolean {
  return scheduled
}
