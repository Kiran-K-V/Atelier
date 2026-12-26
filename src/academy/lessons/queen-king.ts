import type { Lesson } from '../lesson'
import { freeCaptures, oneMove, reach, tap, targets } from './derive'

const QUEEN = '8/8/8/8/3Q4/8/8/8 w - - 0 1'
const KING = '8/8/8/8/4K3/8/8/8 w - - 0 1'
const KING_VS_ROOK = '3r4/8/8/8/4K3/8/8/8 w - - 0 1'
const TWO_KINGS = '8/8/4k3/8/4K3/8/8/8 w - - 0 1'
const QUEEN_CORNER = '8/8/8/8/8/8/P7/Q2n4 w - - 0 1'
const KING_HOME = '8/8/8/8/8/8/8/3K4 w - - 0 1'
const KING_RANK = '8/8/8/8/8/7r/4K3/8 w - - 0 1'
const KING_CORNER = '8/8/8/8/8/8/8/7K w - - 0 1'
const QUEEN_TARGETS = '3n4/6r1/8/8/b2Q2P1/8/3P4/6n1 w - - 0 1'
const QUEEN_BOXED = '8/8/8/2PPP3/2PQ4/2P5/8/8 w - - 0 1'
const FACING_KINGS = '8/8/8/4k3/8/4K3/8/8 w - - 0 1'
const KING_VS_BISHOP = '8/8/b7/8/8/4K3/8/8 w - - 0 1'
const KING_TAKES = '8/8/8/8/2p5/3r4/4K3/5n2 w - - 0 1'
const QUEEN_PICK = '6k1/p4ppp/1p6/8/3Q3n/8/5PPP/6K1 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: QUEEN, say: 'This is a queen. It moves like a rook and like a bishop.', marks: reach(QUEEN, 'd4') },
    { say: 'It slides along a file, as far as the way is free.', move: 'Qd8' },
    { say: 'It slides along a diagonal.', move: 'Qh4' },
    { say: 'It slides along a rank too.', move: 'Qa4' },
    { fen: KING, say: 'This is a king. It moves one square in any direction.', marks: reach(KING, 'e4') },
    { say: 'One step may be straight or slanted.', move: 'Kf5' },
    { fen: KING_VS_ROOK, say: 'The king may not step to an attacked square. The black rook attacks the d-file, so d3, d4 and d5 are closed.', marks: ['d3', 'd4', 'd5'] },
    { say: 'The king may step to a square that the rook does not attack.', move: 'Kf4' },
    { fen: TWO_KINGS, say: 'Two kings may never stand side by side. Here neither king may step to d5, e5 or f5.', marks: ['d5', 'e5', 'f5'] },
  ],
  guided: [
    {
      id: 'queen-reach', fen: QUEEN_CORNER, task: tap(reach(QUEEN_CORNER, 'a1')),
      prompt: 'Tap every square that the queen can move to.',
      hint: 'Look along the first rank and along the long diagonal. Your pawn blocks the file.',
      miss: 'The queen cannot reach that square.',
      why: 'The queen can go along the diagonal to h8, or along the rank to b1, c1 and d1. On d1 it takes the knight.',
    },
    {
      id: 'king-reach', fen: KING_HOME, task: tap(reach(KING_HOME, 'd1')),
      prompt: 'Tap every square that the king can move to.',
      hint: 'Look at the squares that touch the king, corners included.',
      miss: 'The king moves only one square.',
      why: 'The king is on the edge of the board, so it has five squares.',
    },
    {
      id: 'king-safe-rank', fen: KING_RANK, task: tap(reach(KING_RANK, 'e2')),
      prompt: 'Tap every square that the king can move to.',
      hint: 'The rook attacks the whole third rank.',
      miss: 'The king cannot go there. It is too far, or the rook attacks it.',
      why: 'd3, e3 and f3 are attacked by the rook. The other five squares are safe.',
    },
    {
      id: 'queen-take', fen: '8/8/1r6/8/8/8/8/6Q1 w - - 0 1', task: oneMove(['Qxb6']),
      prompt: 'Capture the rook with the queen.',
      hint: 'Follow the diagonal from g1.',
      why: 'f2, e3, d4 and c5 are empty, so the queen slides to the rook.',
    },
  ],
  solve: [
    {
      id: 'king-corner', fen: KING_CORNER, task: tap(reach(KING_CORNER, 'h1')),
      prompt: 'Tap every square that the king can move to.',
      miss: 'The king moves only one square.',
      why: 'A king in the corner has only three squares.',
    },
    {
      id: 'queen-take-rank', fen: '8/8/8/8/8/8/1b4Q1/8 w - - 0 1', task: oneMove(['Qxb2']),
      prompt: 'Capture the bishop with the queen.',
      why: 'The second rank is clear between g2 and b2.',
    },
    {
      id: 'queen-route', fen: '8/8/8/8/8/8/8/Q7 w - - 0 1', task: { kind: 'route', from: 'a1', to: 'b8', within: 2 },
      prompt: 'Bring the queen to b8 in two moves.',
      why: 'b8 is not on a line from a1. One way is a8 first, then b8.',
    },
    {
      id: 'queen-targets', fen: QUEEN_TARGETS, task: tap(targets(QUEEN_TARGETS, 'd4')),
      prompt: 'Tap every enemy piece that the queen can capture.',
      miss: 'The queen cannot capture on that square.',
      why: 'The queen takes on the file, the rank and two diagonals. Every line to these pieces is clear.',
    },
    {
      id: 'king-route', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', task: { kind: 'route', from: 'e1', to: 'g4', within: 3 },
      prompt: 'Walk the king to g4 in three moves.',
      why: 'The king climbs one rank with each move, so g4 needs three moves.',
    },
    {
      id: 'queen-boxed', fen: QUEEN_BOXED, task: tap(reach(QUEEN_BOXED, 'd4')),
      prompt: 'Your own pawns are close. Tap every square that the queen can move to.',
      miss: 'The queen cannot reach that square. A pawn may be in the way.',
      why: 'The pawns close some lines. The queen can still go right, down, and along one diagonal.',
    },
    {
      id: 'kings-face', fen: FACING_KINGS, task: tap(reach(FACING_KINGS, 'e3')),
      prompt: 'Tap every square that the white king can move to.',
      miss: 'The white king cannot go there. It would be too far, or next to the black king.',
      why: 'd4, e4 and f4 touch the black king, so the white king may not go there.',
    },
    {
      id: 'king-bishop', fen: KING_VS_BISHOP, task: tap(reach(KING_VS_BISHOP, 'e3')),
      prompt: 'Tap every square where the king can step safely.',
      miss: 'The king cannot go there. Check the bishop’s diagonal.',
      why: 'The bishop on a6 attacks d3 and e2. The other six squares are safe.',
    },
    {
      id: 'king-takes', fen: KING_TAKES, task: oneMove(freeCaptures(KING_TAKES)),
      prompt: 'Capture a piece with the king.',
      miss: 'The king may not take a piece that is guarded.',
      why: 'The pawn on c4 guards the rook. Nothing guards the knight on f1.',
    },
    {
      id: 'queen-pick', fen: QUEEN_PICK, task: oneMove(freeCaptures(QUEEN_PICK)),
      prompt: 'Make a queen capture that Black cannot take back.',
      miss: 'Black can take your queen back there. Look for a piece with no guard.',
      why: 'Nothing guards the knight on h4. The pawn on b6 and the pawn on g7 are both guarded.',
    },
    {
      id: 'queen-route-walls', fen: '8/8/8/8/8/8/PP6/Q7 w - - 0 1', task: { kind: 'route', from: 'a1', to: 'a5', within: 2 },
      prompt: 'Your own pawn blocks the file. Bring the queen to a5 in two moves.',
      why: 'The queen leaves along the first rank to e1. From e1 a diagonal leads to a5.',
    },
    {
      id: 'king-detour', fen: '3r4/8/8/8/8/2K5/3P4/8 w - - 0 1', task: { kind: 'route', from: 'c3', to: 'e3', within: 4 },
      prompt: 'Bring the king to e3 in four moves. It may not step to an attacked square.',
      why: 'The pawn on d2 shields d1 from the rook. The king crosses the d-file there.',
    },
  ],
}
