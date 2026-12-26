import type { Lesson } from '../lesson'
import { freeCaptures, oneMove, reach, tap, targets } from './derive'

const ROOK = '8/8/8/8/3R4/8/8/8 w - - 0 1'
const BISHOP = '8/8/8/8/3B4/8/8/8 w - - 0 1'
const ROOK_BLOCKED = '8/8/8/3p4/8/8/3R1P2/8 w - - 0 1'
const BISHOP_BLOCKED = '8/8/1p6/8/3B4/8/5P2/8 w - - 0 1'
const ROOK_CORNER = '8/8/8/8/8/8/P7/R2n4 w - - 0 1'
const BISHOP_EDGE = '8/8/5n2/8/7B/8/8/8 w - - 0 1'
const TWO_ROOK_TARGETS = '3n4/8/8/8/1b1R2P1/8/3P4/8 w - - 0 1'
const THREE_BISHOP_TARGETS = '7r/2n5/8/4B3/8/2p3P1/8/8 w - - 0 1'
const FREE_KNIGHT = '6k1/5ppp/8/3n4/8/8/5PPP/3R2K1 w - - 0 1'
const FREE_ROOK = 'r5k1/5ppp/8/8/8/5B2/5PPP/6K1 w - - 0 1'
const PICK_ROOK_TARGET = '6k1/1p3ppp/p7/8/8/8/1R3PPP/n5K1 w - - 0 1'
const PICK_BISHOP_TARGET = '6k1/5p2/7p/8/1n6/4B3/5PPP/6K1 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: ROOK, say: 'This is a rook. It moves in straight lines: along its file and along its rank.', marks: reach(ROOK, 'd4') },
    { say: 'It goes as far as you like in one move.', move: 'Rd8' },
    { say: 'Then it can turn and slide along the rank.', move: 'Rh8' },
    { fen: BISHOP, say: 'This is a bishop. It moves along the diagonals.', marks: reach(BISHOP, 'd4') },
    { say: 'A bishop that starts on a dark square stays on dark squares for the whole game.', move: 'Bg7' },
    { fen: ROOK_BLOCKED, say: 'Rooks and bishops cannot jump. Your own pawn on f2 stops the rook at e2.', marks: ['e2'] },
    { say: 'An enemy piece stops the rook too, but the rook can capture it. It lands on that square, and the pawn leaves the board.', move: 'Rxd5' },
    { fen: BISHOP_BLOCKED, say: 'The bishop captures in the same way, at the end of a free diagonal.', move: 'Bxb6' },
  ],
  guided: [
    {
      id: 'rook-reach', fen: ROOK_CORNER, task: tap(reach(ROOK_CORNER, 'a1')),
      prompt: 'Tap every square that the rook on a1 can move to.',
      hint: 'The pawn on a2 blocks the file, so look only along the first rank.',
      miss: 'The rook cannot reach that square. Your own pawn blocks the file.',
      why: 'The rook can go to b1 or c1, or take the knight on d1. It cannot pass the pawn or the knight.',
    },
    {
      id: 'bishop-route', fen: BISHOP, task: { kind: 'route', from: 'd4', to: 'h4', within: 2 },
      prompt: 'Bring the bishop to h4 in two moves.',
      hint: 'Find a square that is on a diagonal with both d4 and h4.',
      why: 'Two diagonals meet at f6 and at f2. From either square the bishop reaches h4.',
    },
    {
      id: 'rook-take', fen: '8/8/8/8/1n5R/8/8/8 w - - 0 1', task: oneMove(['Rxb4']),
      prompt: 'Capture the knight with the rook.',
      hint: 'The rook and the knight stand on the same rank, with nothing between them.',
      why: 'The fourth rank is clear, so the rook slides across and takes on b4.',
    },
    {
      id: 'bishop-take', fen: '8/1r6/8/8/8/8/6B1/8 w - - 0 1', task: oneMove(['Bxb7']),
      prompt: 'Capture the rook with the bishop.',
      hint: 'Follow the long diagonal from g2.',
      why: 'g2, f3, e4, d5, c6, b7: every square between is empty.',
    },
  ],
  solve: [
    {
      id: 'reach-bishop-edge', fen: BISHOP_EDGE, task: tap(reach(BISHOP_EDGE, 'h4')),
      prompt: 'Tap every square that the bishop can move to.',
      miss: 'The bishop cannot reach that square.',
      why: 'The knight on f6 can be taken, but the bishop cannot go past it to e7 or d8.',
    },
    {
      id: 'route-rook-1', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', task: { kind: 'route', from: 'a1', to: 'g7', within: 2 },
      prompt: 'Bring the rook to g7 in two moves.',
      why: 'A rook reaches any square of an empty board in two moves: one along the file, one along the rank.',
    },
    {
      id: 'route-bishop-1', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', task: { kind: 'route', from: 'c1', to: 'h4', within: 2 },
      prompt: 'Bring the bishop to h4 in two moves.',
      why: 'The bishop goes to g5, then to h4.',
    },
    {
      id: 'targets-rook', fen: TWO_ROOK_TARGETS, task: tap(targets(TWO_ROOK_TARGETS, 'd4')),
      prompt: 'Tap every enemy piece that the rook can capture.',
      miss: 'The rook cannot capture on that square.',
      why: 'The bishop is on the rank and the knight is on the file. Both lines are clear.',
    },
    {
      id: 'targets-bishop', fen: THREE_BISHOP_TARGETS, task: tap(targets(THREE_BISHOP_TARGETS, 'e5')),
      prompt: 'Tap every enemy piece that the bishop can capture.',
      miss: 'The bishop cannot capture on that square.',
      why: 'The bishop looks along four diagonals. Your own pawn on g3 closes only one of them.',
    },
    {
      id: 'colour', fen: '8/8/8/8/8/8/8/5B2 w - - 0 1',
      task: { kind: 'choice', options: ['Yes, in two moves', 'Yes, but it needs three moves', 'No, never'], answer: 2 },
      prompt: 'Can the bishop on f1 ever reach f2?',
      miss: 'Look at the colour of the two squares.',
      why: 'f1 is a light square and f2 is a dark square. A bishop never changes colour.',
    },
    {
      id: 'free-knight', fen: FREE_KNIGHT, task: oneMove(freeCaptures(FREE_KNIGHT)),
      prompt: 'Capture a piece with the rook.',
      why: 'The d-file is open, and nothing guards the knight on d5.',
    },
    {
      id: 'free-rook', fen: FREE_ROOK, task: oneMove(freeCaptures(FREE_ROOK)),
      prompt: 'Find the capture for White.',
      why: 'The bishop looks along the long diagonal from f3 to a8 and takes the rook.',
    },
    {
      id: 'route-rook-walls', fen: '8/8/8/8/3P4/8/1P1R4/8 w - - 0 1', task: { kind: 'route', from: 'd2', to: 'd8', within: 3 },
      prompt: 'Your own pawn on d4 blocks the file. Bring the rook to d8 in three moves.',
      why: 'The rook steps to a free file, goes up to the eighth rank, and comes back to d8.',
    },
    {
      id: 'pick-rook', fen: PICK_ROOK_TARGET, task: oneMove(freeCaptures(PICK_ROOK_TARGET)),
      prompt: 'Make a capture that Black cannot take back.',
      miss: 'Look at every square on the rook’s file and rank.',
      why: 'Nothing guards the pawn on b7, so the rook takes it for free.',
    },
    {
      id: 'pick-bishop', fen: PICK_BISHOP_TARGET, task: oneMove(freeCaptures(PICK_BISHOP_TARGET)),
      prompt: 'Capture a pawn with the bishop.',
      why: 'The diagonal from e3 to h6 is open, and nothing guards the pawn.',
    },
    {
      id: 'route-bishop-walls', fen: '8/8/8/8/8/2P5/1B6/8 w - - 0 1', task: { kind: 'route', from: 'b2', to: 'd4', within: 3 },
      prompt: 'Your own pawn on c3 is in the way. Bring the bishop to d4 in three moves.',
      why: 'The bishop leaves by the other diagonal and comes to d4 from behind.',
    },
  ],
}
