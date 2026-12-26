import { SQUARES } from 'chess.js'
import type { Square } from '../../rules/types'
import type { Lesson } from '../lesson'
import { tap } from './derive'

const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1'
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const LONE_KNIGHT = '8/8/5N2/8/8/8/8/8 w - - 0 1'

const file = (f: string): Square[] => SQUARES.filter((s) => s[0] === f).reverse()
const rank = (r: number): Square[] => SQUARES.filter((s) => s[1] === String(r))
/** a1 is dark, and the colours alternate from there. */
const dark = (s: Square): boolean => (s.charCodeAt(0) - 96 + Number(s[1])) % 2 === 0

export const lesson: Lesson = {
  watch: [
    { fen: EMPTY, say: 'The board has 64 squares. Half of them are light and half are dark.' },
    { say: 'A line of squares that runs up the board is a file. Files have letters from a to h. This is the e-file.', marks: file('e') },
    { say: 'A line of squares that runs across the board is a rank. Ranks have numbers from 1 to 8. This is the fourth rank.', marks: rank(4) },
    { say: 'A square is named by its file, then its rank. The e-file meets the fourth rank at e4.', marks: ['e4'] },
    { say: 'A diagonal is a slanted line of squares of one colour. This long diagonal runs from a1 to h8.', marks: ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8'] },
    { say: 'Set the board so that each player has a light square at the right-hand corner. For White that square is h1.', marks: ['h1'] },
    { fen: START, say: 'White’s pieces start on the first and second ranks. Black’s pieces start on the seventh and eighth ranks.' },
    { say: 'Each queen starts on her own colour. The white queen is on the light square d1. The black queen is on the dark square d8.', marks: ['d1', 'd8'] },
    { say: 'Each king starts beside his queen, on the e-file. The kings are on e1 and e8.', marks: ['e1', 'e8'] },
  ],
  guided: [
    {
      id: 'tap-e4', fen: EMPTY, task: tap(['e4']),
      prompt: 'Tap e4.',
      hint: 'Find the letter e on the edge. Then count up to 4.',
      miss: 'That is another square. Read the letter first, then the number.',
      why: 'e4 is where the e-file meets the fourth rank.',
    },
    {
      id: 'tap-c-file', fen: EMPTY, task: tap(file('c')),
      prompt: 'Tap every square of the c-file.',
      hint: 'A file runs up the board. Start at c1.',
      miss: 'That square is not on the c-file.',
      why: 'The c-file holds the eight squares from c1 to c8.',
    },
    {
      id: 'tap-rank-6', fen: EMPTY, task: tap(rank(6)),
      prompt: 'Tap every square of the sixth rank.',
      hint: 'A rank runs across the board. Find the number 6.',
      miss: 'That square is not on the sixth rank.',
      why: 'The sixth rank holds the eight squares from a6 to h6.',
    },
    {
      id: 'colour-h1', fen: EMPTY, task: { kind: 'choice', options: ['Light', 'Dark'], answer: 0 },
      prompt: 'What colour is the square h1?',
      hint: 'h1 is at White’s right-hand corner.',
      why: 'h1 is a light square. This tells you that the board is the right way round.',
    },
  ],
  solve: [
    {
      id: 'tap-f7', fen: EMPTY, task: tap(['f7']),
      prompt: 'Tap f7.',
      miss: 'That is another square.',
      why: 'f7 is where the f-file meets the seventh rank.',
    },
    {
      id: 'name-knight', fen: LONE_KNIGHT, task: { kind: 'choice', options: ['c6', 'f3', 'f6', 'e6'], answer: 2 },
      prompt: 'On which square does the knight stand?',
      why: 'The knight is on the f-file and the sixth rank, so the square is f6.',
    },
    {
      id: 'which-rank', fen: EMPTY,
      task: { kind: 'choice', options: ['The squares from c1 to c8', 'The squares from a3 to h3', 'The squares from a1 to h8'], answer: 1 },
      prompt: 'Which of these is a rank?',
      why: 'a3 to h3 runs across the board. c1 to c8 is a file, and a1 to h8 is a diagonal.',
    },
    {
      id: 'colour-a1', fen: EMPTY, task: { kind: 'choice', options: ['Light', 'Dark'], answer: 1 },
      prompt: 'What colour is the square a1?',
      why: 'a1 is at White’s left-hand corner, and it is dark.',
    },
    {
      id: 'queen-home', fen: EMPTY, task: tap(['d1']),
      prompt: 'Tap the square where the white queen starts.',
      miss: 'The queen starts on her own colour, on the first rank.',
      why: 'd1 is a light square, so the white queen starts there.',
    },
    {
      id: 'king-home', fen: EMPTY, task: tap(['e8']),
      prompt: 'Tap the square where the black king starts.',
      miss: 'Black’s king starts on the eighth rank, beside the queen’s square.',
      why: 'The black queen starts on d8, and the black king starts beside her on e8.',
    },
    {
      id: 'meet', fen: EMPTY, task: tap(['d4']),
      prompt: 'Tap the square where the d-file crosses the diagonal from a1 to h8.',
      miss: 'That square is not on both lines.',
      why: 'd4 is on the d-file and on the long diagonal.',
    },
    {
      id: 'diagonal-a4', fen: EMPTY, task: tap(['a4', 'b5', 'c6', 'd7', 'e8']),
      prompt: 'Tap every square of the diagonal from a4 to e8.',
      miss: 'That square is not on this diagonal.',
      why: 'The diagonal is a4, b5, c6, d7, e8. Each step goes one file right and one rank up.',
    },
    {
      id: 'line-kind', fen: EMPTY, task: { kind: 'choice', options: ['A file', 'A rank', 'A diagonal'], answer: 2 },
      prompt: 'The squares c2, d3 and e4 are in one line. What kind of line is it?',
      why: 'The letter and the number both change from square to square, so the line is slanted.',
    },
    {
      id: 'light-corners', fen: EMPTY, task: tap(['a8', 'h1']),
      prompt: 'Tap both light corner squares.',
      miss: 'That is not a light corner.',
      why: 'a8 and h1 are light. a1 and h8 are dark.',
    },
    {
      id: 'wrong-board', fen: EMPTY,
      task: { kind: 'choice', options: ['Nothing is wrong', 'The board must be turned a quarter turn', 'The two players must swap seats'], answer: 1 },
      prompt: 'A player has a dark square at her right-hand corner. What is wrong?',
      why: 'A quarter turn brings a light square to the right-hand corner of both players.',
    },
    {
      id: 'dark-rank-1', fen: EMPTY, task: tap(rank(1).filter(dark)),
      prompt: 'Tap every dark square on the first rank.',
      miss: 'That is not a dark square on the first rank.',
      why: 'a1 is dark and the colours alternate, so c1, e1 and g1 are dark too.',
    },
  ],
}
