import type { Move } from 'chess.js'
import type { Lesson, Task } from '../lesson'
import { loadPosition } from '../position'
import { checks, escapes, oneMove } from './derive'

const legal = (fen: string): Move[] => loadPosition(fen).moves({ verbose: true })

// White is to move and in check in every position these are used on.
const kingMoves = (fen: string): string[] => legal(fen).filter((m) => m.piece === 'k').map((m) => m.san)
/** A move of another piece that captures nothing can only answer check by blocking. */
const blocks = (fen: string): string[] => legal(fen).filter((m) => m.piece !== 'k' && !m.captured).map((m) => m.san)

function checkerCaptures(fen: string): string[] {
  const chess = loadPosition(fen)
  const checkers = chess.attackers(chess.findPiece({ type: 'k', color: 'w' })[0]!, 'b')
  return legal(fen).filter((m) => m.captured && checkers.includes(m.to)).map((m) => m.san)
}

/** Checks on a square where no enemy piece can capture. */
const safeChecks = (fen: string): string[] =>
  legal(fen)
    .filter((m) => loadPosition(m.after).inCheck() && !legal(m.after).some((r) => r.to === m.to))
    .map((m) => m.san)

const WAYS = ['Only by moving the king', 'By moving the king or capturing', 'By moving the king or blocking', 'By moving, blocking or capturing'] as const

/** Which of the three ways work. */
function waysQuestion(fen: string): Task {
  const block = blocks(fen).length > 0
  const capture = checkerCaptures(fen).length > 0
  return { kind: 'choice', options: WAYS, answer: block && capture ? 3 : block ? 2 : capture ? 1 : 0 }
}

const ROOK_CHECK = '4k3/8/8/8/8/8/8/R3K3 w - - 0 1'
const BLOCK_SHOW = '4r1k1/8/8/8/8/8/5P2/2B1K3 w - - 0 1'
const CAPTURE_SHOW = '4r1k1/8/2B5/8/8/8/8/4K3 w - - 0 1'
const KNIGHT_SHOW = '6k1/8/8/8/8/3n4/8/4K3 w - - 0 1'

const FIRST_CHECK = '6k1/8/8/8/8/8/8/R5K1 w - - 0 1'
const FIRST_RUN = '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1'
const FIRST_BLOCK = '6k1/8/8/8/8/4B3/2R3PP/r6K w - - 0 1'
const FIRST_TAKE = '6k1/8/8/8/8/3n4/8/4KB2 w - - 0 1'

const BISHOP_CHECK = '7k/8/8/8/8/8/8/2B1K3 w - - 0 1'
const KNIGHT_CHECK = '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1'
const PAWN_CHECK = '8/8/3k4/8/3PP3/8/8/4K3 w - - 0 1'
const RUN_FROM_BISHOP = '6k1/8/8/8/1b6/8/8/4K3 w - - 0 1'
const KNIGHT_BLOCKS = '4r1k1/8/8/8/8/3P4/3N1PPP/4K3 w - - 0 1'
const ROOK_TAKES = '6k1/8/8/8/8/8/6PP/R3q2K w - - 0 1'
const KING_TAKES = '6k1/8/8/8/8/8/4q3/4K3 w - - 0 1'
const THREE_WAYS = '4r1k1/8/8/1B6/8/8/3N4/4K3 w - - 0 1'
const PAWN_BLOCK_ONLY = '6k1/8/8/8/7b/8/3PP1PP/3QKB2 w - - 0 1'
const TAKE_ONLY = '6k1/8/1B6/8/8/8/5nPP/6RK w - - 0 1'
const SAFE_CHECK = '6k1/5p1p/6p1/8/8/8/8/3Q2K1 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: ROOK_CHECK, say: 'A king that is attacked is in check. The rook now gives check.', move: 'Ra8+', marks: ['e8'] },
    { say: 'Black must get out of check at once. The first way is to move the king.', move: 'Kd7' },
    { fen: BLOCK_SHOW, say: 'Now White is in check from the rook. Look at the line between the rook and the king.', marks: ['e7', 'e6', 'e5', 'e4', 'e3', 'e2'] },
    { say: 'The second way is to block. Put a piece on that line. The pawn on f2 guards the bishop.', move: 'Be3', marks: ['e3', 'f2'] },
    { fen: CAPTURE_SHOW, say: 'White is in check again. The bishop can reach the rook.', marks: ['e8'] },
    { say: 'The third way is to capture the piece that gives check.', move: 'Bxe8' },
    { fen: KNIGHT_SHOW, say: 'A knight gives check by jumping. You cannot block it. Move the king or capture the knight.', marks: ['d3', 'e1'] },
  ],
  guided: [
    {
      id: 'first-check', fen: FIRST_CHECK, task: oneMove(checks(FIRST_CHECK)),
      prompt: 'Give check with the rook.',
      hint: 'Find a square on the same rank as the black king.',
      why: 'On the eighth rank the rook attacks the king.',
    },
    {
      id: 'first-run', fen: FIRST_RUN, task: oneMove(kingMoves(FIRST_RUN)),
      prompt: 'Your king is in check. Move it to safety.',
      hint: 'Leave the e-file.',
      why: 'The king is no longer on the line of the rook.',
    },
    {
      id: 'first-block', fen: FIRST_BLOCK, task: oneMove(blocks(FIRST_BLOCK)),
      prompt: 'Block the check.',
      hint: 'Your rook and your bishop can both reach the first rank.',
      why: 'Your piece now stands between the black rook and your king. Another piece guards it.',
    },
    {
      id: 'first-take', fen: FIRST_TAKE, task: oneMove(checkerCaptures(FIRST_TAKE)),
      prompt: 'Capture the piece that gives check.',
      hint: 'Look at the diagonal from f1.',
      why: 'The bishop takes the knight on d3, so the check is over.',
    },
  ],
  solve: [
    {
      id: 'check-bishop', fen: BISHOP_CHECK, task: oneMove(checks(BISHOP_CHECK)),
      prompt: 'Give check with the bishop.',
      why: 'On b2 the bishop looks along the long diagonal to h8.',
    },
    {
      id: 'check-knight', fen: KNIGHT_CHECK, task: oneMove(checks(KNIGHT_CHECK)),
      prompt: 'Give check with the knight.',
      why: 'From its new square the knight attacks e8.',
    },
    {
      id: 'check-pawn', fen: PAWN_CHECK, task: oneMove(checks(PAWN_CHECK)),
      prompt: 'Give check with a pawn.',
      why: 'A pawn on e5 attacks d6, where the black king stands. The pawn on d4 guards it.',
    },
    {
      id: 'run-bishop', fen: RUN_FROM_BISHOP, task: oneMove(kingMoves(RUN_FROM_BISHOP)),
      prompt: 'Move your king out of check.',
      why: 'The king leaves the diagonal of the bishop.',
    },
    {
      id: 'block-knight', fen: KNIGHT_BLOCKS, task: oneMove(blocks(KNIGHT_BLOCKS)),
      prompt: 'Block the check.',
      why: 'The knight goes to e4 and cuts the line of the rook. The pawn on d3 guards it.',
    },
    {
      id: 'take-queen', fen: ROOK_TAKES, task: oneMove(checkerCaptures(ROOK_TAKES)),
      prompt: 'Capture the piece that gives check.',
      why: 'The first rank is clear, so the rook takes the queen on e1.',
    },
    {
      id: 'king-takes', fen: KING_TAKES, task: oneMove(escapes(KING_TAKES)),
      prompt: 'Get out of check.',
      why: 'Nothing guards the queen, so the king can capture it.',
    },
    {
      id: 'knight-no-block', fen: '6k1/8/8/8/8/5n2/3Q4/4K3 w - - 0 1',
      task: { kind: 'choice', options: ['Yes, the queen can block it', 'No, a knight jumps over pieces'], answer: 1 },
      prompt: 'Can White block this check?',
      why: 'No square is between a knight and the piece that it attacks in an L shape.',
    },
    {
      id: 'count-ways', fen: THREE_WAYS, task: waysQuestion(THREE_WAYS),
      prompt: 'How can White get out of this check?',
      why: 'The king can leave the e-file. The knight can block on e4. The bishop can capture on e8.',
    },
    {
      id: 'only-pawn-block', fen: PAWN_BLOCK_ONLY, task: oneMove(escapes(PAWN_BLOCK_ONLY)),
      prompt: 'Get out of check. There is only one way.',
      why: 'The king has no safe square and nothing can take the bishop. The pawn on g3 blocks, and the pawn on h2 guards it.',
    },
    {
      id: 'only-capture', fen: TAKE_ONLY, task: oneMove(escapes(TAKE_ONLY)),
      prompt: 'Get out of check. There is only one way.',
      why: 'The king cannot move and a knight cannot be blocked. The bishop on b6 captures it.',
    },
    {
      id: 'safe-check', fen: SAFE_CHECK, task: oneMove(safeChecks(SAFE_CHECK)),
      prompt: 'Give check on a square where Black cannot capture your queen.',
      why: 'The queen attacks the king, and no black piece can reach the queen.',
    },
  ],
}
