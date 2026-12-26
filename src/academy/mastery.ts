import type { Stage } from './lesson'
import type { SkillProgress } from './types'

/** L7: puzzles needed before a skill can be learned, and the share that must be right. */
export const MASTERY_POOL = 12
export const MASTERY_RATIO = 0.85
/** L8: the delayed retest. */
export const REVIEW_DELAY_MS = 24 * 60 * 60 * 1000
export const REVIEW_SIZE = 5
export const REVIEW_PASS = 4

type Results = SkillProgress['results']

export const startedProgress = (now: number): SkillProgress => ({ status: 'inProgress', updatedAt: now, stage: 'watch', results: {}, reviewAt: null })

export function score(results: Results): { readonly right: number; readonly total: number } {
  const all = Object.values(results)
  return { right: all.filter((r) => r !== 'missed').length, total: all.length }
}

const passes = (results: Results) => {
  const { right, total } = score(results)
  return total >= MASTERY_POOL && right / total >= MASTERY_RATIO
}

/** One Solve puzzle finished. Its newest result replaces the older one; a repaired miss is remembered. */
export function recordPuzzle(p: SkillProgress, exerciseId: string, right: boolean, now: number): SkillProgress {
  const before = p.results[exerciseId]
  const result = !right ? 'missed' : before === undefined || before === 'right' ? 'right' : 'repaired'
  const results = { ...p.results, [exerciseId]: result } as const
  // Practice after passing never takes a pass away.
  if (p.status !== 'inProgress' || !passes(results)) return { ...p, results, updatedAt: now }
  return { ...p, results, status: 'learned', reviewAt: now + REVIEW_DELAY_MS, updatedAt: now }
}

/** The retest finished with `right` correct puzzles. */
export function recordReview(p: SkillProgress, right: number, now: number): SkillProgress {
  if (p.status !== 'learned') return p
  if (right >= REVIEW_PASS) return { ...p, status: 'mastered', reviewAt: null, updatedAt: now }
  return { ...p, reviewAt: now + REVIEW_DELAY_MS, updatedAt: now }
}

export const reviewDue = (p: SkillProgress | undefined, now: number): boolean =>
  p?.status === 'learned' && p.reviewAt !== null && p.reviewAt <= now

/** Solve again: only open and missed puzzles while any are left, else the full set. */
export function solveQueue<E extends { readonly id: string }>(pool: readonly E[], results: Results): readonly E[] {
  const open = pool.filter((e) => results[e.id] === undefined || results[e.id] === 'missed')
  return open.length > 0 ? open : pool
}

/** Puzzles once missed come first, then the hardest (latest) ones. */
export function reviewQueue<E extends { readonly id: string }>(pool: readonly E[], results: Results): readonly E[] {
  const weak = (e: E) => results[e.id] === 'missed' || results[e.id] === 'repaired'
  return [...pool.filter(weak), ...pool.filter((e) => !weak(e)).reverse()].slice(0, REVIEW_SIZE)
}

/** Where the lesson opens: a due review first, then the place the learner left, else practice. */
export function resumeStage(p: SkillProgress | undefined, now: number): Stage {
  if (!p) return 'watch'
  if (reviewDue(p, now)) return 'review'
  return p.status === 'inProgress' && p.stage !== 'review' ? p.stage : 'solve'
}
