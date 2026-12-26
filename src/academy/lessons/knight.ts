import type { Lesson } from '../lesson'
import { freeCaptures, oneMove, reach, tap, targets } from './derive'

const KNIGHT = '8/8/8/8/3N4/8/8/8 w - - 0 1'
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const TRIP = '8/8/8/8/8/8/8/1N6 w - - 0 1'
const JUMP_CAPTURE = '8/8/8/3r4/2PP4/2N5/8/8 w - - 0 1'
const E4 = '8/8/8/8/4N3/8/8/8 w - - 0 1'
const CORNER = '7N/8/8/8/8/8/8/8 w - - 0 1'
const FORKS = '8/8/2r1b3/1p6/3N4/5q2/2n5/3r4 w - - 0 1'
const CROWDED = '8/8/8/3P1P2/2P5/4N3/2P3P1/3B4 w - - 0 1'
const PICK = '6k1/4p1p1/3p1n2/2b5/4N3/6r1/8/1K6 w - - 0 1'
const TWO_KNIGHTS = '8/8/8/8/8/2N1N3/8/8 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: KNIGHT, say: 'This is a knight. It moves in the shape of an L. From d4 it can reach eight squares.', marks: reach(KNIGHT, 'd4') },
    { say: 'Count two squares in a straight line, then one square to the side.', marks: ['d5', 'd6', 'e6'] },
    { say: 'The knight goes from a dark square to a light square.', move: 'Ne6' },
    { say: 'The next move takes it to a dark square. A knight changes colour with every move.', move: 'Nc5' },
    { fen: START, say: 'The knight is the only piece that jumps. It can pass over the pawns on the first move.', move: 'Nf3' },
    { fen: TRIP, say: 'To reach a far square, plan more than one move. This knight wants to go from b1 to e4.', marks: ['c3', 'e4'] },
    { say: 'First it goes to c3.', move: 'Nc3' },
    { say: 'Then it goes to e4.', move: 'Ne4' },
    { fen: JUMP_CAPTURE, say: 'A knight captures on the square where it lands. The pieces that it jumps over stay on the board.', move: 'Nxd5' },
  ],
  guided: [
    {
      id: 'reach-b1', fen: TRIP, task: tap(reach(TRIP, 'b1')),
      prompt: 'Tap every square that the knight can move to.',
      hint: 'Go two squares one way, then one square to the side. There are three answers.',
      miss: 'That is not an L move from b1.',
      why: 'From b1 the knight reaches a3, c3 and d2.',
    },
    {
      id: 'reach-start', fen: START, task: tap(reach(START, 'g1')),
      prompt: 'Tap every square that the knight on g1 can move to.',
      hint: 'The knight can jump, but it cannot land on your own piece.',
      miss: 'The knight on g1 cannot move there.',
      why: 'f3 and h3 are free. Your own pawn stands on e2.',
    },
    {
      id: 'route-first', fen: '8/8/8/8/8/8/8/6N1 w - - 0 1', task: { kind: 'route', from: 'g1', to: 'e5', within: 2 },
      prompt: 'Bring the knight to e5 in two moves.',
      hint: 'Which squares are one knight move from e5? f3 is one of them.',
      why: 'The knight goes to f3 and then to e5.',
    },
    {
      id: 'take-e5', fen: '8/8/8/4q3/8/5N2/8/8 w - - 0 1', task: oneMove(['Nxe5']),
      prompt: 'Capture the queen with the knight.',
      hint: 'Count two squares up from f3, then one to the left.',
      why: 'f3 to e5 is an L move, so the knight takes the queen.',
    },
  ],
  solve: [
    {
      id: 'reach-e4', fen: E4, task: tap(reach(E4, 'e4')),
      prompt: 'Tap every square that the knight can move to.',
      miss: 'That is not an L move from e4.',
      why: 'A knight in the middle of the board has eight squares.',
    },
    {
      id: 'reach-corner', fen: CORNER, task: tap(reach(CORNER, 'h8')),
      prompt: 'Tap every square that the knight can move to.',
      miss: 'That is not an L move from h8.',
      why: 'A knight in the corner has only two squares, f7 and g6.',
    },
    {
      id: 'jump-take', fen: '8/8/8/8/8/PPP5/1NP5/8 w - - 0 1', task: { kind: 'choice', options: ['Yes, it can jump there', 'No, the pawns block it'], answer: 0 },
      prompt: 'The knight on b2 is behind pawns. Can it move to c4?',
      why: 'b2 to c4 is an L move. A knight jumps over any piece in between.',
    },
    {
      id: 'colour', fen: '8/8/8/8/8/8/8/5N2 w - - 0 1', task: { kind: 'choice', options: ['A light square', 'A dark square', 'Either colour'], answer: 1 },
      prompt: 'The knight is on the light square f1. What colour is the square after one move?',
      why: 'A knight changes colour with every move.',
    },
    {
      id: 'route-c3', fen: '8/8/8/8/8/8/8/2N5 w - - 0 1', task: { kind: 'route', from: 'c1', to: 'c3', within: 2 },
      prompt: 'Bring the knight to c3 in two moves.',
      why: 'The knight can go by a2 or by e2.',
    },
    {
      id: 'targets', fen: FORKS, task: tap(targets(FORKS, 'd4')),
      prompt: 'Tap every enemy piece that the knight can capture.',
      miss: 'The knight cannot capture on that square.',
      why: 'These pieces stand an L move from d4. The rook on d1 is in a straight line, so it is safe.',
    },
    {
      id: 'crowded', fen: CROWDED, task: tap(reach(CROWDED, 'e3')),
      prompt: 'Your own pieces are close. Tap every square that the knight on e3 can move to.',
      miss: 'The knight cannot move there.',
      why: 'The knight jumps over pieces, but it cannot land on c2, c4, d1, d5, f5 or g2.',
    },
    {
      id: 'pick', fen: PICK, task: oneMove(freeCaptures(PICK)),
      prompt: 'Make a knight capture that Black cannot take back.',
      miss: 'Black can take your knight back there.',
      why: 'Nothing guards the rook on g3. A pawn on d6 guards the bishop, and pawns on e7 and g7 guard the knight.',
    },
    {
      id: 'both', fen: TWO_KNIGHTS, task: tap(reach(TWO_KNIGHTS, 'c3').filter((s) => reach(TWO_KNIGHTS, 'e3').includes(s))),
      prompt: 'Tap every square that both knights can move to.',
      miss: 'Only one knight, or neither, can move there.',
      why: 'd1 and d5 are one L move from c3 and from e3.',
    },
    {
      id: 'route-e5', fen: KNIGHT, task: { kind: 'route', from: 'd4', to: 'e5', within: 2 },
      prompt: 'e5 touches the knight’s square at a corner. Bring the knight there in two moves.',
      why: 'The knight can go by c6 or by f3.',
    },
    {
      id: 'route-d5', fen: KNIGHT, task: { kind: 'route', from: 'd4', to: 'd5', within: 3 },
      prompt: 'Bring the knight one square up, to d5, in three moves.',
      why: 'd4 and d5 have different colours, so the number of moves is odd. One move is not an L, so it takes three.',
    },
    {
      id: 'route-b2', fen: '8/8/8/8/8/8/8/N7 w - - 0 1', task: { kind: 'route', from: 'a1', to: 'b2', within: 4 },
      prompt: 'Bring the knight from the corner to b2 in four moves.',
      why: 'The squares are very close, but a knight needs four moves from this corner.',
    },
  ],
}
