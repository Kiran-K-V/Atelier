import type { Lesson } from '../lesson'
import { mates, oneMove, statusQuestion } from './derive'

const BACK_RANK = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'
const QUEEN_NET = '7k/8/5K2/6Q1/8/8/8/8 w - - 0 1'
const TOO_FEW = '8/8/4k3/8/8/4K3/8/2B5 w - - 0 1'

const IS_MATE = 'R5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1'
const IS_STALE = 'k7/2Q5/8/8/8/8/8/6K1 b - - 0 1'
const QUEEN_HELPED = '6k1/8/6K1/8/8/8/8/4Q3 w - - 0 1'
const KNIGHT_ONLY = '8/8/4k3/8/8/4K3/8/6N1 w - - 0 1'

const ROOK_MATE = '7k/6pp/8/8/8/8/6PP/4R1K1 w - - 0 1'
const QUEEN_MATED = '6k1/6Q1/5K2/8/8/8/8/8 b - - 0 1'
const ONLY_CHECK = '4R1k1/5p1p/6p1/8/8/8/8/6K1 b - - 0 1'
const QUEEN_F7 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
const PAWN_STALE = '4k3/4P3/4K3/8/8/8/8/8 b - - 0 1'
const LADDER = '4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1'
const QUIET = '6k1/5ppp/8/8/8/2B5/5PPP/6K1 b - - 0 1'
const BISHOP_CORNER = 'kb6/8/1K6/8/8/8/4B3/8 w - - 0 1'
const KNIGHT_MATE = '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1'
const NO_STALE = 'k7/8/1K6/8/8/8/2Q5/8 w - - 0 1'
const PAWN_MATE = '5k2/5P2/4PK2/8/8/8/8/8 w - - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: BACK_RANK, say: 'The black king stands behind three pawns. White is to move.', marks: ['f7', 'g7', 'h7'] },
    { say: 'This is checkmate. The king is in check and cannot escape. No piece can block or capture the rook. White wins.', move: 'Rd8#', marks: ['g8', 'f8', 'h8'] },
    { fen: QUEEN_NET, say: 'Now White has a queen and a king. It is White’s move.' },
    { say: 'Black is not in check, but Black has no legal move. This is stalemate. The game is a draw.', move: 'Qg6', marks: ['g8', 'g7', 'h7'] },
    { fen: QUEEN_NET, say: 'A different queen move wins. The queen gives check, and the white king guards it.', move: 'Qg7#', marks: ['g7', 'f6'] },
    { fen: TOO_FEW, say: 'Some games are drawn because there are too few pieces. A king and one bishop can never give mate.', marks: ['c1'] },
    { say: 'A player can claim a draw when the same position appears three times.' },
    { say: 'A player can also claim a draw after fifty moves by each side with no capture and no pawn move.' },
  ],
  guided: [
    {
      id: 'see-mate', fen: IS_MATE, task: statusQuestion(IS_MATE),
      prompt: 'Black is to move. What is this position?',
      hint: 'First ask if the king is in check. Then look for a way out.',
      why: 'The rook on a8 gives check. The pawns block the king, and no black piece can stop the rook.',
    },
    {
      id: 'see-stale', fen: IS_STALE, task: statusQuestion(IS_STALE),
      prompt: 'Black is to move. What is this position?',
      hint: 'Check every square next to the black king.',
      why: 'The king is not attacked. The queen covers a7, b7 and b8, so Black has no legal move.',
    },
    {
      id: 'first-mate', fen: QUEEN_HELPED, task: oneMove(mates(QUEEN_HELPED)),
      prompt: 'Give checkmate in one move.',
      hint: 'Your king already covers f7, g7 and h7. Give check on the eighth rank.',
      miss: 'That is not checkmate. The black king still has a way out.',
      why: 'The queen covers the eighth rank. The white king covers the three squares in front of the black king.',
    },
    {
      id: 'too-few', fen: KNIGHT_ONLY,
      task: { kind: 'choice', options: ['Yes, with good play', 'No, it is a draw'], answer: 1 },
      prompt: 'White has a king and a knight. Black has only a king. Can White give checkmate?',
      hint: 'One small piece and a king cannot trap a king.',
      why: 'A king and one knight can never give mate. The game is a draw.',
    },
  ],
  solve: [
    {
      id: 'mate-rook', fen: ROOK_MATE, task: oneMove(mates(ROOK_MATE)),
      prompt: 'Give checkmate in one move.',
      why: 'The rook gives check on the eighth rank. The pawns on g7 and h7 trap the king.',
    },
    {
      id: 'status-queen-mate', fen: QUEEN_MATED, task: statusQuestion(QUEEN_MATED),
      prompt: 'Black is to move. What is this position?',
      why: 'The queen gives check. The king cannot take it, because the white king guards g7.',
    },
    {
      id: 'status-check', fen: ONLY_CHECK, task: statusQuestion(ONLY_CHECK),
      prompt: 'Black is to move. What is this position?',
      why: 'The rook gives check, but the king can escape to g7.',
    },
    {
      id: 'mate-queen', fen: QUEEN_F7, task: oneMove(mates(QUEEN_F7)),
      prompt: 'White can give checkmate in one move. Find it.',
      miss: 'That is not checkmate. Look at the weak pawn next to the black king.',
      why: 'The queen takes on f7. The bishop on c4 guards it, so the king cannot take the queen.',
    },
    {
      id: 'status-pawn-stale', fen: PAWN_STALE, task: statusQuestion(PAWN_STALE),
      prompt: 'Black is to move. What is this position?',
      why: 'The king is not attacked. The pawn covers d8 and f8, and the white king covers d7, f7 and the pawn.',
    },
    {
      id: 'mate-ladder', fen: LADDER, task: oneMove(mates(LADDER)),
      prompt: 'Give checkmate with a rook.',
      why: 'One rook holds the seventh rank. The other rook gives check on the eighth rank.',
    },
    {
      id: 'status-quiet', fen: QUIET, task: statusQuestion(QUIET),
      prompt: 'Black is to move. What is this position?',
      why: 'The black king is not in check, and Black has moves. The game goes on.',
    },
    {
      id: 'mate-bishop', fen: BISHOP_CORNER, task: oneMove(mates(BISHOP_CORNER)),
      prompt: 'Give checkmate with the bishop.',
      why: 'The bishop gives check on the long diagonal. The white king covers a7 and b7, and the black bishop fills b8.',
    },
    {
      id: 'mate-knight', fen: KNIGHT_MATE, task: oneMove(mates(KNIGHT_MATE)),
      prompt: 'Give checkmate with the knight.',
      why: 'The knight checks from f7. Black’s own rook and pawns fill every square next to the king.',
    },
    {
      id: 'draw-repeat', fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
      task: { kind: 'choice', options: ['White wins', 'A draw can be claimed', 'Black wins'], answer: 1 },
      prompt: 'The same position appears for the third time. What can a player do?',
      why: 'Three times the same position allows a draw claim. Extra material does not change this rule.',
    },
    {
      id: 'mate-no-stale', fen: NO_STALE, task: oneMove(mates(NO_STALE)),
      prompt: 'Give checkmate. Take care, because some queen moves give stalemate.',
      miss: 'That is not checkmate. If Black has no move and no check, the game is only a draw.',
      why: 'The queen gives check and the black king has no safe square.',
    },
    {
      id: 'mate-pawn', fen: PAWN_MATE, task: oneMove(mates(PAWN_MATE)),
      prompt: 'Give checkmate with a pawn.',
      why: 'The pawn moves to e7 and checks the king on f8. The white king guards e7.',
    },
  ],
}
