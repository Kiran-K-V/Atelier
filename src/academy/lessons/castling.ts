import type { Lesson, Task } from '../lesson'
import { loadPosition } from '../position'
import { oneMove, tap } from './derive'

type Side = 'k' | 'q'

/** The legal castling moves on the given sides. */
const castles = (fen: string, sides: readonly Side[] = ['k', 'q']): string[] =>
  loadPosition(fen).moves({ verbose: true }).filter((m) => sides.some((s) => m.flags.includes(s))).map((m) => m.san)

/** "Can White castle on this side?", answered by the legal moves. */
const canCastle = (fen: string, side: Side): Task => ({ kind: 'choice', options: ['Yes', 'No'], answer: castles(fen, [side]).length ? 0 : 1 })

const BOTH = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'
const BLOCKED = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3KB1R w KQkq - 0 1'
const IN_CHECK = '4r1k1/8/8/8/8/8/8/R3K2R w KQ - 0 1'
const THROUGH = '5rk1/8/8/8/8/8/8/R3K2R w KQ - 0 1'
const B1_HIT = '1r4k1/8/8/8/8/8/8/R3K3 w Q - 0 1'

const SHORT = '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1'
const LONG = '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1'
const KNIGHT_WAITS = '4k3/8/8/8/8/8/5PPP/4K1NR w K - 0 1'

const EASY = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/RN2K2R w KQkq - 0 1'
const EASY_LONG = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K1NR w KQkq - 0 1'
const BISHOP_HOME = '4k3/8/8/8/8/8/PPP5/R1B1K3 w Q - 0 1'
const CHECKED = '4k3/8/8/8/1b6/8/8/R3K2R w KQ - 0 1'
const F1_HIT = '4k3/8/8/8/2b5/8/8/4K2R w K - 0 1'
const ROOK_HIT = '4k3/8/8/3b4/8/8/8/4K2R w K - 0 1'
const B1_AGAIN = '4k3/7b/8/8/8/8/8/R3K3 w Q - 0 1'
const G1_HIT = '6k1/8/8/2b5/8/8/8/4K2R w K - 0 1'
const KING_MOVED = '4k3/8/8/8/8/8/5PPP/4K2R w - - 0 1'
const SHELTER = 'r4rk1/pp3ppp/8/8/8/8/PPP5/R3K2R w KQ - 0 1'
const D1_HIT = '3r2k1/8/8/8/8/8/8/R3K2R w KQ - 0 1'
const WITH_CHECK = '3k4/8/8/8/8/8/PP6/R3K3 w Q - 0 1'

export const lesson: Lesson = {
  watch: [
    { fen: BOTH, say: 'Castling is one move that uses two pieces: your king and one of your rooks.', marks: ['e1', 'h1'] },
    { say: 'Kingside castling: the king goes two squares towards the rook. The rook jumps over the king.', move: 'O-O', marks: ['g1', 'f1'] },
    { fen: BOTH, say: 'Queenside castling: the king also goes two squares. The rook lands on d1.', move: 'O-O-O', marks: ['c1', 'd1'] },
    { fen: BLOCKED, say: 'The king and that rook must not have moved before. All squares between them must be empty. Here the bishop on f1 is in the way.', marks: ['f1'] },
    { fen: IN_CHECK, say: 'You cannot castle while your king is in check.', marks: ['e8', 'e1'] },
    { fen: THROUGH, say: 'The king cannot cross an attacked square. It cannot land on one either. The rook on f8 attacks f1.', marks: ['f8', 'f1'] },
    { fen: B1_HIT, say: 'The rook may cross an attacked square. Black attacks b1, but the king never goes there.', marks: ['b8', 'b1'] },
    { say: 'So White can still castle queenside.', move: 'O-O-O', marks: ['c1', 'd1'] },
  ],
  guided: [
    {
      id: 'do-short', fen: SHORT, task: oneMove(castles(SHORT)),
      prompt: 'Castle kingside.',
      hint: 'Move the king two squares towards the rook.',
      miss: 'That is not castling. Move the king two squares.',
      why: 'The king goes to g1 and the rook goes to f1.',
    },
    {
      id: 'do-long', fen: LONG, task: oneMove(castles(LONG)),
      prompt: 'Castle queenside.',
      hint: 'Move the king two squares to the left.',
      miss: 'That is not castling. Move the king two squares.',
      why: 'The king goes to c1 and the rook goes to d1.',
    },
    {
      id: 'land-long', fen: LONG, task: tap(['c1', 'd1']),
      prompt: 'Tap the two squares where the king and rook stand after queenside castling.',
      hint: 'The king moves two squares. The rook jumps to the other side of it.',
      why: 'The king lands on c1. The rook lands next to it on d1.',
    },
    {
      id: 'knight-between', fen: KNIGHT_WAITS, task: canCastle(KNIGHT_WAITS, 'k'),
      prompt: 'Can White castle kingside now?',
      hint: 'Look at the squares between the king and the rook.',
      why: 'The knight stands on g1. The squares between king and rook must be empty.',
    },
  ],
  solve: [
    {
      id: 'free-side', fen: EASY, task: oneMove(castles(EASY)),
      prompt: 'Castle on the side that is allowed.',
      miss: 'Only castling counts here.',
      why: 'A knight stands on b1. The kingside squares f1 and g1 are empty.',
    },
    {
      id: 'other-side', fen: EASY_LONG, task: oneMove(castles(EASY_LONG)),
      prompt: 'Castle on the side that is allowed.',
      miss: 'Only castling counts here.',
      why: 'A knight stands on g1. The squares b1, c1 and d1 are empty.',
    },
    {
      id: 'bishop-home', fen: BISHOP_HOME, task: canCastle(BISHOP_HOME, 'q'),
      prompt: 'Can White castle queenside?',
      why: 'The bishop on c1 stands between the king and the rook.',
    },
    {
      id: 'in-check', fen: CHECKED, task: canCastle(CHECKED, 'k'),
      prompt: 'Can White castle kingside?',
      why: 'The bishop on b4 gives check. A king in check cannot castle.',
    },
    {
      id: 'cross-attack', fen: F1_HIT, task: canCastle(F1_HIT, 'k'),
      prompt: 'Can White castle kingside?',
      why: 'The bishop on c4 attacks f1. The king would cross that square.',
    },
    {
      id: 'rook-attacked', fen: ROOK_HIT, task: canCastle(ROOK_HIT, 'k'),
      prompt: 'Black attacks the rook on h1. Can White castle kingside?',
      why: 'The king is not in check, and f1 and g1 are safe. An attacked rook may castle.',
    },
    {
      id: 'b1-attacked', fen: B1_AGAIN, task: canCastle(B1_AGAIN, 'q'),
      prompt: 'Can White castle queenside?',
      why: 'The bishop on h7 attacks b1, but the king never goes there. The squares d1 and c1 are safe.',
    },
    {
      id: 'land-attack', fen: G1_HIT, task: canCastle(G1_HIT, 'k'),
      prompt: 'Can White castle kingside?',
      why: 'The bishop on c5 attacks g1. The king cannot land on an attacked square.',
    },
    {
      id: 'king-moved', fen: KING_MOVED, task: canCastle(KING_MOVED, 'k'),
      prompt: 'The white king moved earlier and came back to e1. Can White castle kingside?',
      why: 'After the king moves, castling is lost for the whole game.',
    },
    {
      id: 'safe-side', fen: SHELTER, task: oneMove(castles(SHELTER, ['q'])),
      prompt: 'Both sides are allowed. Castle to the side where pawns will protect your king.',
      miss: 'Look for the side that still has pawns.',
      why: 'On the queenside the pawns on a2, b2 and c2 shield the king. The kingside has no pawns.',
    },
    {
      id: 'one-safe', fen: D1_HIT, task: oneMove(castles(D1_HIT)),
      prompt: 'Castle on the only side that is allowed.',
      miss: 'Only castling counts here.',
      why: 'The rook on d8 attacks d1, so the king cannot go queenside. The kingside path is safe.',
    },
    {
      id: 'castle-check', fen: WITH_CHECK, task: oneMove(castles(WITH_CHECK)),
      prompt: 'Give check by castling.',
      miss: 'Only castling gives the answer here.',
      why: 'The rook lands on d1 and checks the black king along the d-file.',
    },
  ],
}
