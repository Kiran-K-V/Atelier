import type { Square } from '../../rules/types'
import type { Lesson, Task } from '../lesson'
import { loadPosition } from '../position'
import { freeCaptures, hanging, materialLead, oneMove, tap } from './derive'

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const

/** The captures that win the most, counting one take-back by the other side. */
function bestCaptures(fen: string): string[] {
  const free = freeCaptures(fen)
  const scored = loadPosition(fen)
    .moves({ verbose: true })
    .flatMap((m) => (m.captured ? [{ san: m.san, gain: VALUE[m.captured] - (free.includes(m.san) ? 0 : VALUE[m.piece]) }] : []))
  const best = Math.max(...scored.map((c) => c.gain))
  return scored.filter((c) => c.gain === best).map((c) => c.san)
}

/** The squares of the most valuable pieces of Black. */
function dearest(fen: string): Square[] {
  const pieces = loadPosition(fen).board().flat().flatMap((c) => (c && c.color === 'b' && c.type !== 'k' ? [c] : []))
  const top = Math.max(...pieces.map((c) => VALUE[c.type]))
  return pieces.filter((c) => VALUE[c.type] === top).map((c) => c.square)
}

/** "Who is ahead in material, and by how much?" */
function leadQuestion(fen: string, options: readonly string[]): Task {
  const lead = materialLead(fen)
  const text = lead === 0 ? 'Equal' : `${lead > 0 ? 'White' : 'Black'} by ${Math.abs(lead)}`
  return { kind: 'choice', options, answer: options.indexOf(text) }
}

const GOOD_BAD = ['Good for White', 'Equal', 'Bad for White'] as const
const trade = (answer: number): Task => ({ kind: 'choice', options: GOOD_BAD, answer })

const LINE_UP = '8/8/8/8/8/8/PNBRQ3/8 w - - 0 1'
const WITH_KINGS = '4k3/8/8/8/8/8/8/4K3 w - - 0 1'
const COUNT = '4k3/pp6/8/8/8/8/PPP5/1N2K3 w - - 0 1'
const LOOSE = '6k1/5ppp/8/3n4/8/8/5PPP/3R2K1 w - - 0 1'
const GUARDED = '6k1/5ppp/4p3/3n4/8/8/5PPP/3R2K1 w - - 0 1'
const GOOD = '6k1/5ppp/4p3/3r4/8/8/5PBP/6K1 w - - 0 1'

const COUNT_ME = '4k3/8/8/8/8/8/PP6/R3K3 w - - 0 1'
const TWO_LOOSE = '6k1/n4pp1/7p/8/8/4B3/5PPP/6K1 w - - 0 1'
const FREE_ONE = '6k1/5ppp/8/8/2b5/8/5PPP/2R3K1 w - - 0 1'
const EXCHANGE = '6k1/5p2/6p1/5n2/8/8/6PP/5RK1 w - - 0 1'

const DEAREST = '1nb3k1/r4ppp/8/3q4/8/8/5PPP/6K1 w - - 0 1'
const AHEAD = 'r5k1/ppp5/8/8/8/8/PPP5/1NB3K1 w - - 0 1'
const BLACK_LOOSE = 'r5k1/5pp1/1p6/2n4p/8/5B2/5PPP/2R3K1 w - - 0 1'
const MY_LOOSE = '3r2k1/5ppp/8/2b5/8/P7/3N1PPP/1R4K1 w - - 0 1'
const PICK_TWO = '6k1/5ppp/8/r2Q3n/8/8/5PPP/6K1 w - - 0 1'
const BISHOP_FOR_ROOK = '6k1/5ppp/2p5/3r4/8/8/5PBP/6K1 w - - 0 1'
const PAWN_OR_QUEEN = '6k1/5ppp/2p1p3/3n4/2P5/8/3Q1PPP/6K1 w - - 0 1'
const EVEN = '6k1/5ppp/4p3/3b4/8/2N5/5PPP/6K1 w - - 0 1'
const GREEDY = '6k1/2p2ppp/3p4/n3p3/8/8/4QPPP/R5K1 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: LINE_UP, say: 'Each piece has a value in points. A pawn is worth 1 point.', marks: ['a2'] },
    { say: 'A knight is worth 3 points. A bishop is also worth 3 points.', marks: ['b2', 'c2'] },
    { say: 'A rook is worth 5 points. A queen is worth 9 points.', marks: ['d2', 'e2'] },
    { fen: WITH_KINGS, say: 'The king has no value in points. It can never be traded or captured.', marks: ['e1', 'e8'] },
    { fen: COUNT, say: 'Add the points of each side. White has three pawns and a knight: 6. Black has two pawns: 2.', marks: ['a2', 'b2', 'c2', 'b1', 'a7', 'b7'] },
    { fen: LOOSE, say: 'A piece that is attacked and not guarded is hanging. This knight is hanging, so take it.', move: 'Rxd5', marks: ['d5'] },
    { fen: GUARDED, say: 'Here a pawn guards the knight. A rook for a knight loses 2 points.', move: 'Rxd5' },
    { say: 'Black takes back.', move: 'exd5' },
    { fen: GOOD, say: 'Taking with a cheaper piece is good. A bishop for a rook wins 2 points.', move: 'Bxd5' },
  ],
  guided: [
    {
      id: 'count-side', fen: COUNT_ME,
      task: { kind: 'choice', options: ['3', '7', '11'], answer: 1 },
      prompt: 'How many points does White have?',
      hint: 'Count the rook and each pawn. The king has no value.',
      why: 'The rook is worth 5 and the two pawns are worth 2. That is 7.',
    },
    {
      id: 'find-loose', fen: TWO_LOOSE, task: tap(hanging(TWO_LOOSE, 'b')),
      prompt: 'Tap every black piece that is hanging.',
      hint: 'Follow both diagonals of the bishop. Then ask who guards each piece.',
      miss: 'That piece is either guarded or not attacked.',
      why: 'The bishop attacks the knight on a7 and the pawn on h6. The pawn on g7 guards h6, so only the knight is hanging.',
    },
    {
      id: 'take-loose', fen: FREE_ONE, task: oneMove(freeCaptures(FREE_ONE)),
      prompt: 'Capture the hanging piece.',
      hint: 'Look up the c-file.',
      why: 'Nothing guards the bishop on c4, so the rook wins 3 points.',
    },
    {
      id: 'judge-rook', fen: EXCHANGE, task: trade(2),
      prompt: 'White plays Rxf5 and Black takes back with the pawn. Is this good for White?',
      hint: 'Subtract what you give from what you get.',
      why: 'White gets a knight for 3 and gives a rook for 5. White loses 2 points.',
    },
  ],
  solve: [
    {
      id: 'rook-or-two', fen: '8/8/8/8/8/8/1R4NP/8 w - - 0 1',
      task: { kind: 'choice', options: ['The rook', 'The knight and pawn', 'They are equal'], answer: 0 },
      prompt: 'Which is worth more, the rook or the knight and pawn together?',
      why: 'The rook is 5 points. The knight and pawn are 3 and 1, which is 4.',
    },
    {
      id: 'dearest', fen: DEAREST, task: tap(dearest(DEAREST)),
      prompt: 'Tap the most valuable black piece.',
      miss: 'Another black piece is worth more.',
      why: 'The queen is worth 9 points. The king has no value in points.',
    },
    {
      id: 'who-ahead', fen: AHEAD, task: leadQuestion(AHEAD, ['Equal', 'White by 1', 'Black by 1']),
      prompt: 'Who has more material, and by how much?',
      why: 'White has 6 points of pieces and 3 pawns: 9. Black has a rook and 3 pawns: 8.',
    },
    {
      id: 'black-loose', fen: BLACK_LOOSE, task: tap(hanging(BLACK_LOOSE, 'b')),
      prompt: 'Tap every black piece that is hanging.',
      miss: 'A hanging piece is attacked and not guarded.',
      why: 'The bishop attacks the rook on a8 and the pawn on h5, and nothing guards them. The pawn on b6 guards the knight.',
    },
    {
      id: 'my-loose', fen: MY_LOOSE, task: tap(hanging(MY_LOOSE, 'w')),
      prompt: 'Tap every white piece that is hanging.',
      miss: 'That piece is guarded or not attacked.',
      why: 'Nothing guards the knight on d2 or the pawn on a3. The pawn on f2 is attacked too, but the king guards it.',
    },
    {
      id: 'take-best', fen: PICK_TWO, task: oneMove(bestCaptures(PICK_TWO)),
      prompt: 'Two black pieces are free. Capture the more valuable one.',
      why: 'The rook on a5 is worth 5 points. The knight on h5 is worth only 3.',
    },
    {
      id: 'bishop-takes-rook', fen: BISHOP_FOR_ROOK, task: trade(0),
      prompt: 'White plays Bxd5 and Black takes back with the pawn. Is this good for White?',
      why: 'White gets a rook for 5 and gives a bishop for 3. White wins 2 points.',
    },
    {
      id: 'even-trade', fen: EVEN, task: trade(1),
      prompt: 'White plays Nxd5 and Black takes back with the pawn. Is this good for White?',
      why: 'White gives a knight for 3 and gets a bishop for 3. The trade is equal.',
    },
    {
      id: 'queen-or-rooks', fen: '8/8/8/8/8/8/1Q2RR2/8 w - - 0 1',
      task: { kind: 'choice', options: ['The queen', 'The two rooks', 'They are equal'], answer: 1 },
      prompt: 'Which is worth more, the queen or the two rooks?',
      why: 'Two rooks are 5 and 5, which is 10. The queen is 9.',
    },
    {
      id: 'cheap-taker', fen: PAWN_OR_QUEEN, task: oneMove(bestCaptures(PAWN_OR_QUEEN)),
      prompt: 'Make the capture that wins the most points. Black will take back if possible.',
      miss: 'Count what you lose when Black takes back.',
      why: 'The pawn takes the knight. Even if Black takes back, 3 for 1 wins 2 points.',
    },
    {
      id: 'greedy', fen: GREEDY, task: oneMove(bestCaptures(GREEDY)),
      prompt: 'Make the capture that wins the most points. Black will take back if possible.',
      miss: 'Check which black pieces a pawn guards.',
      why: 'The knight on a5 has no guard, so the rook wins 3 points. The pawn on e5 is guarded, and the queen would be lost.',
    },
    {
      id: 'count-after', fen: '2r3k1/5ppp/8/8/8/8/5PPP/2RR2K1 w - - 0 1',
      task: { kind: 'choice', options: ['Equal', 'White by 5', 'White by 10'], answer: 2 },
      prompt: 'White plays Rxc8 and it is mate, so nothing takes back. Count the points after it.',
      why: 'Black loses the rook. White has two rooks and three pawns: 13. Black has three pawns: 3.',
    },
  ],
}
