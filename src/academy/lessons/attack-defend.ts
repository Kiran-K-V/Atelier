import type { Move } from 'chess.js'
import type { Square } from '../../rules/types'
import type { Lesson } from '../lesson'
import { loadPosition } from '../position'
import { freeCaptures, hanging, oneMove, safeMoves, tap, targets } from './derive'

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 } as const

const legal = (fen: string): Move[] => loadPosition(fen).moves({ verbose: true })

/** True when Black cannot win material by capturing the white piece that stands on `at`. */
function holds(after: string, at: Square): boolean {
  const chess = loadPosition(after)
  const value = VALUE[chess.get(at)!.type]
  const takers = chess.attackers(at, 'b')
  return takers.length === 0 || (chess.isAttacked(at, 'w') && takers.every((s) => VALUE[chess.get(s)!.type] >= value))
}

const holdsAfter = (m: Move, square: Square) => holds(m.after, m.from === square ? m.to : square)

/** Every move that leaves neither the moved piece nor the white pieces on `squares` open to a winning capture. */
const saves = (fen: string, ...squares: Square[]): string[] =>
  legal(fen).filter((m) => [...squares, m.from].every((s) => holdsAfter(m, s))).map((m) => m.san)

/** Moves of another piece that leave the attack in place and protect the piece on `square`. */
const guards = (fen: string, square: Square): string[] =>
  legal(fen)
    .filter((m) => m.from !== square && loadPosition(m.after).isAttacked(square, 'b') && holdsAfter(m, square) && holds(m.after, m.to))
    .map((m) => m.san)

/** Moves of another piece that cut the attacking line without capturing, and cannot be taken for free. */
const blocks = (fen: string, square: Square): string[] =>
  legal(fen)
    .filter((m) => m.from !== square && !m.captured && !loadPosition(m.after).isAttacked(square, 'b') && holds(m.after, m.to))
    .map((m) => m.san)

const KNIGHT_ATTACKS = '8/8/8/1r6/4b3/2N5/8/8 w - - 0 1'
const LOOSE_KNIGHT = '6k1/8/8/3n4/8/8/8/3R2K1 w - - 0 1'
const GUARDED_KNIGHT = '6k1/8/4p3/3n4/8/8/8/3R2K1 w - - 0 1'
const RUN = '6k1/8/8/4p3/3N4/8/8/6K1 w - - 0 1'
const GUARD_SHOW = '3r2k1/8/8/8/3N4/8/2P5/6K1 w - - 0 1'
const BLOCK_SHOW = '3r3k/8/8/8/2PN4/8/6B1/6K1 w - - 0 1'

const KNIGHT_TAP = '8/8/8/2rpb3/8/3N4/1p6/8 w - - 0 1'
const LOOSE_BISHOP = '2b3k1/3n1ppp/8/8/3R3b/8/8/6K1 w - - 0 1'
const BISHOP_RUNS = '6k1/8/8/3p4/2B5/8/8/6K1 w - - 0 1'
const FIRST_GUARD = '4r1k1/8/8/8/4N3/8/3P1P2/6K1 w - - 0 1'

const BISHOP_TAP = '8/p5n1/8/8/3B4/8/1r3P2/6q1 w - - 0 1'
const QUEEN_TAP = '8/4r3/8/1b6/n3Q2p/8/8/8 w - - 0 1'
const PICK_TARGET = '6k1/5p2/1p6/2b3n1/4N3/8/8/7K w - - 0 1'
const LOOSE_BLACK = '2r3k1/5ppp/p7/np1b4/8/2N5/8/R5K1 w - - 0 1'
const LOOSE_WHITE = '4r1k1/5ppp/8/1b6/B3N3/8/5PPP/5RK1 w - - 0 1'
const KNIGHT_ESCAPE = '2r3k1/5ppp/8/1p6/2N5/8/5PPP/6K1 w - - 0 1'
const BISHOP_GUARD = '1r4k1/8/8/8/1B6/8/P1P5/4R1K1 w - - 0 1'
const ROOK_BLOCK = '6k1/8/b7/8/8/8/2PP4/5RNK w - - 0 1'
const CORNER_KNIGHT = 'r5k1/8/8/8/2p5/3p4/5PPP/N1B3K1 w - - 0 1'
const TRAPPED_ROOK = '6k1/8/8/8/8/1n6/PP6/RN4K1 w - - 0 1'
const TWO_AT_ONCE = '6k1/8/8/3p4/2N1B3/8/8/3R2K1 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: KNIGHT_ATTACKS, say: 'A piece attacks an enemy piece when it can capture it. This knight attacks two pieces.', marks: targets(KNIGHT_ATTACKS, 'c3') },
    { fen: LOOSE_KNIGHT, say: 'The rook attacks the knight. No black piece protects the knight. It is undefended.', marks: ['d5'] },
    { say: 'Capture an undefended piece. You win it for nothing.', move: 'Rxd5' },
    { fen: GUARDED_KNIGHT, say: 'Here the pawn on e6 guards the knight. If the rook takes it, the pawn takes the rook.', marks: ['e6', 'd5'] },
    { fen: RUN, say: 'The pawn on e5 attacks your knight. The first way to save it is to move it.', move: 'Nf3' },
    { fen: GUARD_SHOW, say: 'The rook attacks your knight. The second way is to guard it. Now your pawn can take back.', move: 'c3', marks: ['c3', 'd4'] },
    { fen: BLOCK_SHOW, say: 'The third way is to block. Put a piece between the rook and your knight. The pawn on c4 guards it.', move: 'Bd5', marks: ['d5', 'c4'] },
  ],
  guided: [
    {
      id: 'knight-attacks', fen: KNIGHT_TAP, task: tap(targets(KNIGHT_TAP, 'd3')),
      prompt: 'Tap every piece that your knight attacks.',
      hint: 'A knight moves two squares one way and one square to the side.',
      miss: 'The knight cannot capture there.',
      why: 'The knight can capture on c5, e5 and b2.',
    },
    {
      id: 'loose-bishop', fen: LOOSE_BISHOP, task: oneMove(freeCaptures(LOOSE_BISHOP)),
      prompt: 'Capture the piece that nothing guards.',
      hint: 'The bishop on c8 guards one of the targets.',
      why: 'Nothing guards the bishop on h4.',
    },
    {
      id: 'bishop-runs', fen: BISHOP_RUNS, task: oneMove(safeMoves(BISHOP_RUNS, 'c4')),
      prompt: 'Move your bishop to a square that Black does not attack.',
      hint: 'The pawn on d5 attacks c4 and e4.',
      why: 'On its new square no black piece can capture the bishop.',
    },
    {
      id: 'first-guard', fen: FIRST_GUARD, task: oneMove(guards(FIRST_GUARD, 'e4')),
      prompt: 'The rook attacks your knight. Keep the knight still and guard it.',
      hint: 'A pawn guards the two squares diagonally in front of it.',
      why: 'A pawn now protects e4. If the rook takes the knight, the pawn takes the rook.',
    },
  ],
  solve: [
    {
      id: 'bishop-attacks', fen: BISHOP_TAP, task: tap(targets(BISHOP_TAP, 'd4')),
      prompt: 'Tap every piece that your bishop attacks.',
      miss: 'The bishop cannot capture there.',
      why: 'The bishop attacks a7, g7 and b2. Your pawn on f2 hides the queen from it.',
    },
    {
      id: 'queen-attacks', fen: QUEEN_TAP, task: tap(targets(QUEEN_TAP, 'e4')),
      prompt: 'Tap every piece that your queen attacks.',
      miss: 'The queen cannot capture there.',
      why: 'The queen attacks along the rank and the file. The bishop on b5 is not on any of its lines.',
    },
    {
      id: 'pick-target', fen: PICK_TARGET, task: oneMove(freeCaptures(PICK_TARGET)),
      prompt: 'Make a capture that Black cannot take back.',
      why: 'Nothing guards the knight on g5. The pawn on b6 guards the bishop on c5.',
    },
    {
      id: 'hanging-black', fen: LOOSE_BLACK, task: tap(hanging(LOOSE_BLACK, 'b')),
      prompt: 'Tap every black piece that is attacked and has no guard.',
      miss: 'That piece is not attacked, or a black piece guards it.',
      why: 'The rook attacks a5 and the knight attacks d5. Nothing guards either one. The pawn on b5 has a guard.',
    },
    {
      id: 'hanging-white', fen: LOOSE_WHITE, task: tap(hanging(LOOSE_WHITE, 'w')),
      prompt: 'Tap every one of your pieces that is attacked and has no guard.',
      miss: 'That piece is not attacked, or one of your pieces guards it.',
      why: 'The bishop on a4 and the knight on e4 have no guard. Your king guards the rook on f1.',
    },
    {
      id: 'knight-escape', fen: KNIGHT_ESCAPE, task: oneMove(safeMoves(KNIGHT_ESCAPE, 'c4')),
      prompt: 'Your knight is attacked. Move it to a square that Black does not attack.',
      why: 'No black piece attacks the new square.',
    },
    {
      id: 'guard-bishop', fen: BISHOP_GUARD, task: oneMove(guards(BISHOP_GUARD, 'b4')),
      prompt: 'The rook attacks your bishop. Keep the bishop still and guard it.',
      why: 'Your piece now protects b4. If the rook takes the bishop, you take the rook.',
    },
    {
      id: 'block-bishop', fen: ROOK_BLOCK, task: oneMove(blocks(ROOK_BLOCK, 'f1')),
      prompt: 'The bishop attacks your rook. Block its line with something that is guarded.',
      miss: 'That does not block the line, or Black can take the blocker for free.',
      why: 'The pawn on d3 stands between a6 and f1. The pawn on c2 guards it.',
    },
    {
      id: 'pawn-attacker', fen: '6k1/8/8/3p4/4N3/8/3P4/6K1 w - - 0 1',
      task: { kind: 'choice', options: ['Yes, a guarded knight is safe', 'No, Black still gets a knight for a pawn'], answer: 1 },
      prompt: 'The pawn attacks your knight. Is it enough to guard the knight?',
      why: 'A knight is worth much more than a pawn. The knight must move, or the pawn must go.',
    },
    {
      id: 'corner-knight', fen: CORNER_KNIGHT, task: oneMove(saves(CORNER_KNIGHT, 'a1')),
      prompt: 'The rook attacks your knight. The knight has no safe square. Save it.',
      miss: 'Black can still win a piece.',
      why: 'The bishop on b2 guards the knight. On a3 it would block the rook, but the rook would take it for free.',
    },
    {
      id: 'trapped-rook', fen: TRAPPED_ROOK, task: oneMove(saves(TRAPPED_ROOK, 'a1')),
      prompt: 'The knight attacks your rook. The rook cannot move. Save it.',
      why: 'The pawn on a2 captures the knight, so the attack is gone.',
    },
    {
      id: 'two-at-once', fen: TWO_AT_ONCE, task: oneMove(saves(TWO_AT_ONCE, 'c4', 'e4')),
      prompt: 'The pawn attacks your knight and your bishop. Save both with one move.',
      why: 'Capturing the pawn on d5 ends both attacks.',
    },
  ],
}
