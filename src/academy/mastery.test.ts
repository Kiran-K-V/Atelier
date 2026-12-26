import { describe, expect, it } from 'vitest'
import { recordPuzzle, recordReview, REVIEW_DELAY_MS, REVIEW_PASS, REVIEW_SIZE, reviewDue, reviewQueue, solveQueue, startedProgress } from './mastery'
import type { SkillProgress } from './types'

const pool = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}` }))
const play = (rights: readonly boolean[], from = startedProgress(0)): SkillProgress =>
  rights.reduce((p, right, i) => recordPuzzle(p, pool[i]!.id, right, 100), from)
const all = (missed: number) => pool.map((_, i) => i >= missed)

describe('recordPuzzle', () => {
  it('learns a skill at 85% of twelve puzzles, not before', () => {
    expect(play(all(0).slice(0, 11)).status).toBe('inProgress')
    expect(play(all(2)).status).toBe('inProgress')
    expect(play(all(1))).toMatchObject({ status: 'learned', reviewAt: 100 + REVIEW_DELAY_MS })
  })
  it('lets a repaired miss count, and remembers it', () => {
    const p = recordPuzzle(play(all(2)), 'p0', true, 200)
    expect(p.status).toBe('learned')
    expect(p.results.p0).toBe('repaired')
  })
  it('never takes a pass away through later practice', () => {
    const p = play(pool.map(() => false), play(all(0)))
    expect(p.status).toBe('learned')
    expect(p.reviewAt).toBe(100 + REVIEW_DELAY_MS)
  })
})

describe('recordReview', () => {
  const learned = play(all(0))
  it('masters the skill on a pass', () => {
    expect(recordReview(learned, REVIEW_PASS, 5)).toMatchObject({ status: 'mastered', reviewAt: null })
  })
  it('asks again a day later on a fail', () => {
    expect(recordReview(learned, REVIEW_PASS - 1, 5)).toMatchObject({ status: 'learned', reviewAt: 5 + REVIEW_DELAY_MS })
  })
  it('opens only when the delay is over', () => {
    expect(reviewDue(learned, 100 + REVIEW_DELAY_MS - 1)).toBe(false)
    expect(reviewDue(learned, 100 + REVIEW_DELAY_MS)).toBe(true)
    expect(reviewDue(startedProgress(0), Infinity)).toBe(false)
  })
})

describe('queues', () => {
  it('solves what is open or missed, then the full set once all are right', () => {
    expect(solveQueue(pool, play(all(2)).results).map((e) => e.id)).toEqual(['p0', 'p1'])
    expect(solveQueue(pool, play(all(0)).results)).toHaveLength(12)
  })
  it('reviews weak puzzles first and fills up with the hardest', () => {
    const queue = reviewQueue(pool, recordPuzzle(play(all(1)), 'p0', true, 1).results)
    expect(queue).toHaveLength(REVIEW_SIZE)
    expect(queue.slice(0, 2).map((e) => e.id)).toEqual(['p0', 'p11'])
  })
})
