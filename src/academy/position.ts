import { Chess, type Move } from 'chess.js'
import type { Color, MoveIntent } from '../rules/types'

/** Teaching positions may have no kings, which chess.js rejects unless validation is skipped. */
export function loadPosition(fen: string, chess = new Chess()): Chess {
  chess.load(fen, { skipValidation: true })
  return chess
}

export const sideToMove = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'b' : 'w')

/** The same position with `color` to move. An en passant right belongs to the old side, so it goes. */
export function withTurn(fen: string, color: Color): string {
  if (sideToMove(fen) === color) return fen
  const f = fen.split(' ')
  return [f[0], color, f[2], '-', f[4], f[5]].join(' ')
}

const PROMOTIONS = ['q', 'r', 'b', 'n'] as const

export function toIntent(move: Move): MoveIntent {
  return { from: move.from, to: move.to, promotion: PROMOTIONS.find((p) => p === move.promotion) }
}

export function sanToIntent(fen: string, san: string): MoveIntent {
  return toIntent(loadPosition(fen).move(san))
}

/** SAN of a legal move, or null. */
export function intentToSan(fen: string, intent: MoveIntent): string | null {
  try {
    return loadPosition(fen).move({ ...intent }).san
  } catch {
    return null
  }
}

/** Position after a SAN. Tries the side to move first, then the other side. Throws when neither can play it. */
export function playSan(fen: string, san: string): { readonly before: string; readonly intent: MoveIntent; readonly after: string } {
  const other = withTurn(fen, sideToMove(fen) === 'w' ? 'b' : 'w')
  for (const before of [fen, other]) {
    const chess = loadPosition(before)
    if (!chess.moves().includes(san)) continue
    const intent = toIntent(chess.move(san))
    return { before, intent, after: chess.fen() }
  }
  throw new Error(`Illegal move ${san} in ${fen}`)
}
