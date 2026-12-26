import type { Lesson } from '../lesson'
import { freeCaptures, movesTo, oneMove, reach, tap, targets } from './derive'

const START = '8/8/8/8/8/8/4P3/8 w - - 0 1'
const BLOCKED = '8/8/8/4p3/4P3/8/8/8 w - - 0 1'
const CAPTURE = '8/8/8/3p4/4P3/8/8/8 w - - 0 1'
const PROMOTE = '8/1P6/8/8/8/8/8/8 w - - 0 1'
const PASSING = '8/3p4/8/4P3/8/8/8/8 b - - 0 1'

const TWO_STEPS = '8/8/8/8/8/8/3P4/8 w - - 0 1'
const STEPS_AND_TAKE = '8/8/8/8/8/2n5/3P4/8 w - - 0 1'
const LAST_STEP = '8/4P3/8/8/8/8/8/8 w - - 0 1'

const ONE_STEP = '8/8/8/8/4P3/8/8/8 w - - 0 1'
const FAR_BLOCK = '8/8/8/8/n7/8/P7/8 w - - 0 1'
const AHEAD_AND_SIDE = '8/8/8/2nb4/2P5/8/8/8 w - - 0 1'
const TWO_TARGETS = '8/8/8/4nbr1/5P2/8/8/8 w - - 0 1'
const ONE_FREE_PAWN = '8/8/8/8/1p3p2/1P1P1P2/8/8 w - - 0 1'
const CAPTURE_PROMOTE = '3rn3/4P3/8/8/8/8/8/8 w - - 0 1'
const PICK_CAPTURE = '6k1/8/p7/1n1b4/2P5/8/8/6K1 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: START, say: 'This is a pawn. It moves forward only. From its start square it can move one or two squares.', marks: reach(START, 'e2') },
    { say: 'Here it moves two squares.', move: 'e4' },
    { say: 'After its first move, a pawn moves one square at a time. It never moves back.', move: 'e5', marks: ['e6'] },
    { fen: BLOCKED, say: 'A pawn cannot capture straight ahead. These two pawns block each other.', marks: ['e5'] },
    { fen: CAPTURE, say: 'A pawn captures one square forward on a diagonal.', move: 'exd5' },
    { fen: PROMOTE, say: 'A pawn that reaches the last rank is promoted. It becomes a queen, rook, bishop or knight.', move: 'b8=Q' },
    { fen: PASSING, say: 'Now watch the black pawn. It moves two squares and lands beside your pawn.', move: 'd5', marks: ['d6'] },
    { say: 'You can capture it as if it moved one square. This is called en passant. You must do it at once.', move: 'exd6' },
  ],
  guided: [
    {
      id: 'start-reach', fen: TWO_STEPS, task: tap(reach(TWO_STEPS, 'd2')),
      prompt: 'Tap every square that the pawn can move to.',
      hint: 'The pawn is on its start square.',
      miss: 'The pawn cannot move there.',
      why: 'From d2 the pawn can move to d3 or d4.',
    },
    {
      id: 'reach-with-capture', fen: STEPS_AND_TAKE, task: tap(reach(STEPS_AND_TAKE, 'd2')),
      prompt: 'Tap every square that the pawn can move to.',
      hint: 'Look ahead, then look at the two diagonals.',
      miss: 'The pawn cannot move there.',
      why: 'The pawn can move to d3 or d4. It can also capture the knight on c3.',
    },
    {
      id: 'first-promotion', fen: LAST_STEP, task: oneMove(movesTo(LAST_STEP, 'e8')),
      prompt: 'Promote the pawn. Choose any new piece.',
      hint: 'Move the pawn one square forward.',
      why: 'The pawn reaches the eighth rank, so it becomes a new piece.',
    },
    {
      id: 'first-passant', fen: '8/8/8/2pP4/8/8/8/8 w - c6 0 1', task: oneMove(['dxc6']),
      prompt: 'Black has just moved a pawn from c7 to c5. Capture it en passant.',
      hint: 'Move your pawn diagonally to c6.',
      why: 'The black pawn passed c6. Your pawn goes to c6 and the pawn on c5 leaves the board.',
    },
  ],
  solve: [
    {
      id: 'one-step', fen: ONE_STEP, task: tap(reach(ONE_STEP, 'e4')),
      prompt: 'Tap every square that the pawn can move to.',
      miss: 'The pawn cannot move there.',
      why: 'The pawn has left its start square, so it moves only to e5.',
    },
    {
      id: 'far-block', fen: FAR_BLOCK, task: tap(reach(FAR_BLOCK, 'a2')),
      prompt: 'Tap every square that the pawn can move to.',
      miss: 'The pawn cannot move there.',
      why: 'The knight on a4 takes the second square. Only a3 is free.',
    },
    {
      id: 'take-on-diagonal', fen: AHEAD_AND_SIDE, task: oneMove(freeCaptures(AHEAD_AND_SIDE)),
      prompt: 'Capture a piece with the pawn.',
      why: 'The bishop on d5 is on a diagonal. The knight on c5 is straight ahead, so the pawn cannot take it.',
    },
    {
      id: 'two-targets', fen: TWO_TARGETS, task: tap(targets(TWO_TARGETS, 'f4')),
      prompt: 'Tap every piece that the pawn can capture.',
      miss: 'A pawn captures only forward on a diagonal.',
      why: 'The knight on e5 and the rook on g5 are on the diagonals. The bishop on f5 only blocks the pawn.',
    },
    {
      id: 'only-pawn', fen: ONE_FREE_PAWN, task: oneMove(movesTo(ONE_FREE_PAWN, 'd4')),
      prompt: 'Move the only white pawn that can move.',
      miss: 'That pawn is blocked.',
      why: 'The pawns on b3 and f3 have black pawns in front of them. The square d4 is empty.',
    },
    {
      id: 'no-jump', fen: '8/8/8/8/8/6n1/6P1/8 w - - 0 1',
      task: { kind: 'choice', options: ['Yes, it is on its start square', 'No, a pawn cannot jump'], answer: 1 },
      prompt: 'Can the pawn on g2 move to g4?',
      why: 'The knight on g3 is in the way. A two square move needs both squares empty.',
    },
    {
      id: 'blocked-promotion', fen: CAPTURE_PROMOTE, task: oneMove(movesTo(CAPTURE_PROMOTE, 'd8')),
      prompt: 'Promote the pawn. The square straight ahead is taken.',
      why: 'The pawn captures the rook on d8. That is the last rank, so it is promoted.',
    },
    {
      id: 'knight-promotion', fen: '8/2q1P3/5k2/8/8/8/8/K7 w - - 0 1', task: oneMove(['e8=N+']),
      prompt: 'Promote so that the new piece attacks the king and the queen at once.',
      hint: 'A queen is not the only choice.',
      why: 'A knight on e8 attacks f6 and c7. No other new piece attacks both.',
    },
    {
      id: 'passant-which', fen: '8/8/8/3pPp2/8/8/8/8 w - f6 0 1', task: oneMove(['exf6']),
      prompt: 'Black has just moved a pawn from f7 to f5. Capture it en passant.',
      why: 'Only the pawn that has just moved two squares can be taken this way.',
    },
    {
      id: 'passant-too-late', fen: '8/8/8/pP6/8/8/8/8 w - - 0 1',
      task: { kind: 'choice', options: ['Yes, the pawns are side by side', 'No, the black pawn moved one square at a time', 'No, a pawn on the edge is safe'], answer: 1 },
      prompt: 'Black moved a7 to a6, and later a6 to a5. Can White capture en passant?',
      why: 'En passant is allowed only right after a two square move.',
    },
    {
      id: 'safe-pawn-capture', fen: PICK_CAPTURE, task: oneMove(freeCaptures(PICK_CAPTURE)),
      prompt: 'Make a pawn capture that Black cannot take back.',
      miss: 'Check which black piece has a guard.',
      why: 'Nothing guards the bishop on d5. The pawn on a6 guards the knight on b5.',
    },
    {
      id: 'pawn-route', fen: '8/8/3b4/2n5/8/8/1P6/8 w - - 0 1', task: { kind: 'route', from: 'b2', to: 'd6', within: 3 },
      prompt: 'Bring the pawn to d6 in three moves.',
      why: 'The pawn moves to b4, captures on c5, then captures on d6.',
    },
  ],
}
