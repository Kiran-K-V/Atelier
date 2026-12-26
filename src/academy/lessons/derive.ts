import { SQUARES, type Move } from 'chess.js'
import type { Color, Square } from '../../rules/types'
import type { Task } from '../lesson'
import { loadPosition } from '../position'

// Answers that follow from a rule are computed from the position, so no valid answer is forgotten (L5).

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w')
const legal = (fen: string): Move[] => loadPosition(fen).moves({ verbose: true })
const sans = (moves: readonly Move[]) => moves.map((m) => m.san)

/** Every square the piece on `from` can move to, captures included. */
export const reach = (fen: string, from: Square): Square[] => [...new Set(legal(fen).filter((m) => m.from === from).map((m) => m.to))]

/** Enemy pieces the piece on `from` can capture now. */
export const targets = (fen: string, from: Square): Square[] => [...new Set(legal(fen).filter((m) => m.from === from && m.captured).map((m) => m.to))]

/** Pieces of `color` that the other side attacks and nothing of their own guards. Kings are left out. */
export function hanging(fen: string, color: Color): Square[] {
  const chess = loadPosition(fen)
  return SQUARES.filter((s) => {
    const p = chess.get(s)
    return p?.color === color && p.type !== 'k' && chess.isAttacked(s, other(color)) && !chess.isAttacked(s, color)
  })
}

export const mates = (fen: string): string[] => sans(legal(fen).filter((m) => loadPosition(m.after).isCheckmate()))

/** Every checking move, mates included. */
export const checks = (fen: string): string[] => sans(legal(fen).filter((m) => loadPosition(m.after).inCheck()))

/** Every legal move, for a side in check. */
export const escapes = (fen: string): string[] => sans(legal(fen))

/** Every move of the piece on `from` that ends on a square no enemy attacks. */
export const safeMoves = (fen: string, from: Square): string[] =>
  sans(legal(fen).filter((m) => m.from === from && !loadPosition(m.after).isAttacked(m.to, other(m.color))))

/** Captures that nothing can take back. */
export const freeCaptures = (fen: string): string[] =>
  sans(legal(fen).filter((m) => m.captured && !loadPosition(m.after).moves({ verbose: true }).some((r) => r.to === m.to)))

/** Every legal move that ends on `to`. */
export const movesTo = (fen: string, to: Square): string[] => sans(legal(fen).filter((m) => m.to === to))

export const oneMove = (accept: readonly string[]): Task => ({ kind: 'move', line: [{ accept }] })
export const tap = (squares: readonly Square[]): Task => ({ kind: 'tap', squares })

const STATUS = ['Checkmate', 'Stalemate', 'Check, but not mate', 'None of these'] as const

/** "What is this position?" for the side to move, answered by the rules. */
export function statusQuestion(fen: string): Task {
  const chess = loadPosition(fen)
  const answer = chess.isCheckmate() ? 0 : chess.isStalemate() ? 1 : chess.inCheck() ? 2 : 3
  return { kind: 'choice', options: STATUS, answer }
}

/** White's material minus Black's, in pawns. */
export function materialLead(fen: string): number {
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const
  return loadPosition(fen).board().flat().reduce((sum, c) => sum + (c ? VALUE[c.type] * (c.color === 'w' ? 1 : -1) : 0), 0)
}
