import { describe, expect, it } from 'vitest'
import { curriculum } from '../curriculum'
import { answerMove, judgeMove, shortestRoute, startAttempt } from '../judge'
import type { Exercise, Lesson } from '../lesson'
import { MASTERY_POOL } from '../mastery'
import { loadPosition, playSan, sanToIntent, sideToMove, withTurn } from '../position'
import { LESSON_IDS, loadLesson } from './index'

const loaded = await Promise.all(LESSON_IDS.map(async (id) => ({ id, lesson: (await loadLesson(id as never)) as Lesson })))

/** Plays the stored answer through the judge, as "Show answer" does. Returns true when it finishes. */
function solves(e: Exercise): boolean {
  let attempt = startAttempt(e.task)
  let fen = e.fen
  for (let guard = 0; guard < 12; guard++) {
    const intent = answerMove(e, attempt, fen)
    if (!intent) return false
    const verdict = judgeMove(e.task, attempt, fen, intent)
    if (verdict.kind !== 'right') return false
    const chess = loadPosition(fen)
    chess.move({ ...intent })
    fen = chess.fen()
    if (verdict.reply) fen = playSan(fen, verdict.reply).after
    if (verdict.done) return true
    attempt = verdict.next
    fen = withTurn(fen, sideToMove(e.fen))
  }
  return false
}

describe('lesson index', () => {
  it('has a lesson for every Foundations skill and nothing unknown', () => {
    const foundations = curriculum.skills.filter((s) => s.level === 'foundations').map((s) => s.id)
    expect([...LESSON_IDS].sort()).toEqual([...foundations].sort())
  })
})

describe.each(loaded)('lesson $id', ({ lesson }) => {
  const exercises = [...lesson.guided, ...lesson.solve]

  it('has enough material', () => {
    expect(lesson.watch.length).toBeGreaterThanOrEqual(4)
    expect(lesson.guided.length).toBeGreaterThanOrEqual(3)
    expect(lesson.solve.length).toBeGreaterThanOrEqual(MASTERY_POOL)
  })

  it('uses unique ids', () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length)
  })

  it('starts the example with a position and plays only legal moves', () => {
    expect(lesson.watch[0]?.fen).toBeDefined()
    let fen = ''
    for (const f of lesson.watch) {
      fen = f.fen ?? fen
      if (f.move) fen = playSan(fen, f.move).after
      expect(() => loadPosition(fen)).not.toThrow()
    }
  })

  it.each(exercises)('$id is a sound position', ({ fen }) => {
    const chess = loadPosition(fen)
    expect(fen.split(' ')).toHaveLength(6)
    const waiting = sideToMove(fen) === 'w' ? 'b' : 'w'
    const king = chess.findPiece({ type: 'k', color: waiting })[0]
    expect(king !== undefined && chess.isAttacked(king, sideToMove(fen)), 'the side that just moved is in check').toBe(false)
    for (const color of ['w', 'b'] as const) expect(chess.findPiece({ type: 'k', color }).length).toBeLessThanOrEqual(1)
  })

  it.each(exercises)('$id names only legal moves in its question', ({ fen, prompt }) => {
    const named = prompt.match(/White plays (\S+?)[,.]?(?=\s|$)/)?.[1]
    if (named) expect(loadPosition(fen).moves().map((san) => san.replace(/[+#]$/, ''))).toContain(named)
  })

  it.each(exercises)('$id can be solved', (e) => {
    const { task } = e
    switch (task.kind) {
      case 'move': {
        // Walks every accepted move, not only the first: replies and later turns must fit them all.
        const walk = (fen: string, i: number): void => {
          const turn = task.line[i]
          if (!turn) return
          expect(turn.accept.length).toBeGreaterThan(0)
          for (const san of turn.accept) {
            expect(() => sanToIntent(fen, san), san).not.toThrow()
            let after = playSan(fen, san).after
            if (turn.reply) {
              expect(() => sanToIntent(after, turn.reply!), `${san} ${turn.reply}`).not.toThrow()
              after = playSan(after, turn.reply).after
            }
            walk(withTurn(after, sideToMove(e.fen)), i + 1)
          }
        }
        walk(e.fen, 0)
        expect(solves(e)).toBe(true)
        return
      }
      case 'route':
        expect(shortestRoute(e.fen, task.from, task.to, 8)?.length, 'the move limit is the shortest route').toBe(task.within)
        expect(solves(e)).toBe(true)
        return
      case 'tap':
        expect(task.squares.length).toBeGreaterThan(0)
        expect(new Set(task.squares).size).toBe(task.squares.length)
        return
      case 'choice':
        expect(task.options.length).toBeGreaterThanOrEqual(2)
        expect(new Set(task.options).size).toBe(task.options.length)
        expect(task.options[task.answer]).toBeDefined()
    }
  })
})
