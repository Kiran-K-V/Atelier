import type { Square } from '../rules/types'

/** One caption of the worked example. */
export interface Frame {
  readonly say: string
  /** Loads this position first. Without it the frame continues from the one before. */
  readonly fen?: string
  /** SAN played with full choreography. Either side may move; turns need not alternate. */
  readonly move?: string
  /** Squares that light up one after another, in this order. */
  readonly marks?: readonly Square[]
}

/** One player move and the scripted answer to it. */
export interface Turn {
  /** Every SAN that counts as right. The first one is shown as the answer. */
  readonly accept: readonly string[]
  readonly reply?: string
}

export type Task =
  /** Play the right move, for each turn of a line. */
  | { readonly kind: 'move'; readonly line: readonly Turn[] }
  /** Tap every one of these squares, in any order. */
  | { readonly kind: 'tap'; readonly squares: readonly Square[] }
  /** Bring the piece on `from` to `to` in at most `within` moves. Only this piece may move. */
  | { readonly kind: 'route'; readonly from: Square; readonly to: Square; readonly within: number }
  | { readonly kind: 'choice'; readonly options: readonly string[]; readonly answer: number }

export interface Exercise {
  /** Unique in the lesson, and stable: progress is stored under it. */
  readonly id: string
  /** The learner plays the side to move. */
  readonly fen: string
  readonly prompt: string
  readonly task: Task
  /** Said when the answer is right: the reason, not praise. */
  readonly why: string
  /** Said when a move or tap is wrong. */
  readonly miss?: string
  readonly hint?: string
}

/** A Try exercise always has a hint. */
export interface GuidedExercise extends Exercise {
  readonly hint: string
}

export interface Lesson {
  readonly watch: readonly Frame[]
  readonly guided: readonly GuidedExercise[]
  /** At least MASTERY_POOL of them, easy to hard. */
  readonly solve: readonly Exercise[]
}

export type Stage = 'watch' | 'try' | 'solve' | 'review'
export const STAGES: readonly Stage[] = ['watch', 'try', 'solve', 'review']

