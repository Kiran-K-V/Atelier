import type { MoveIntent, Square } from '../rules/types'
import type { Exercise, Task } from './lesson'
import { intentToSan, loadPosition, sanToIntent, sideToMove, toIntent, withTurn } from './position'

/** How far the learner is inside one exercise. */
export interface Attempt {
  /** Correct moves played. */
  readonly moves: number
  /** Where the route piece stands now. */
  readonly at: Square | null
  readonly found: readonly Square[]
}

export type Verdict =
  | { readonly kind: 'wrong' }
  /** A route used all its moves without arriving: the board starts again. */
  | { readonly kind: 'restart' }
  | { readonly kind: 'right'; readonly next: Attempt; readonly done: boolean; readonly reply?: string }

export const startAttempt = (task: Task): Attempt => ({ moves: 0, at: task.kind === 'route' ? task.from : null, found: [] })

const WRONG: Verdict = { kind: 'wrong' }

/** `fen` is the board now, with the learner to move. Illegal moves never reach this. */
export function judgeMove(task: Task, attempt: Attempt, fen: string, intent: MoveIntent): Verdict {
  if (task.kind === 'move') {
    const turn = task.line[attempt.moves]
    const san = intentToSan(fen, intent)
    if (!turn || san === null || !turn.accept.includes(san)) return WRONG
    const moves = attempt.moves + 1
    return { kind: 'right', next: { ...attempt, moves }, done: moves === task.line.length, reply: turn.reply }
  }
  if (task.kind === 'route') {
    if (intent.from !== attempt.at) return WRONG
    const next = { ...attempt, moves: attempt.moves + 1, at: intent.to }
    if (intent.to === task.to) return { kind: 'right', next, done: true }
    return next.moves >= task.within ? { kind: 'restart' } : { kind: 'right', next, done: false }
  }
  return WRONG
}

export function judgeTap(task: Task, attempt: Attempt, square: Square): Verdict {
  if (task.kind !== 'tap' || !task.squares.includes(square)) return WRONG
  const found = attempt.found.includes(square) ? attempt.found : [...attempt.found, square]
  return { kind: 'right', next: { ...attempt, found }, done: found.length === task.squares.length }
}

/** Shortest move list that brings the piece from `from` to `to`, or null within `limit` moves. */
export function shortestRoute(fen: string, from: Square, to: Square, limit: number): readonly MoveIntent[] | null {
  const side = sideToMove(fen)
  let front: { fen: string; at: Square; path: readonly MoveIntent[] }[] = [{ fen, at: from, path: [] }]
  const seen = new Set<string>([from])
  for (let depth = 0; depth < limit; depth++) {
    const next: typeof front = []
    for (const node of front) {
      for (const m of loadPosition(node.fen).moves({ square: node.at, verbose: true })) {
        const path = [...node.path, toIntent(m)]
        if (m.to === to) return path
        // A capture changes the board, so the same square can be worth a second visit.
        const key = m.captured ? `${m.to}${m.after}` : m.to
        if (seen.has(key)) continue
        seen.add(key)
        next.push({ fen: withTurn(m.after, side), at: m.to, path })
      }
    }
    front = next
  }
  return null
}

/** The next right move from here, for hints and for "Show answer". */
export function answerMove(exercise: Exercise, attempt: Attempt, fen: string): MoveIntent | null {
  const { task } = exercise
  if (task.kind === 'move') {
    const san = task.line[attempt.moves]?.accept[0]
    return san === undefined ? null : sanToIntent(fen, san)
  }
  if (task.kind === 'route' && attempt.at) return shortestRoute(fen, attempt.at, task.to, 8)?.[0] ?? null
  return null
}
