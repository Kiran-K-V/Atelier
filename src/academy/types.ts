import type { TacticKind } from '../rules/types'
import type { Stage } from './lesson'

declare const skillBrand: unique symbol
/** A skill (one lesson node on the map). Branded so a plain string cannot pass as one. */
export type SkillId = string & { readonly [skillBrand]: true }
export const skillId = (id: string) => id as SkillId

export type LevelId = 'foundations' | 'tactics-1' | 'checkmates' | 'openings' | 'endgames' | 'tactics-2'

export interface Level {
  readonly id: LevelId
  readonly title: string
  readonly summary: string
}

export interface Skill {
  readonly id: SkillId
  readonly level: LevelId
  readonly title: string
  /** One sentence for the map card. */
  readonly summary: string
  /** What the learner can do after mastering it; shown on the lesson page. */
  readonly objectives: readonly string[]
  /** Soft prerequisites: the map recommends this skill once all are learned (A2, L9). */
  readonly prerequisites: readonly SkillId[]
  /** The tactic this skill teaches, so a tactic seen in Play can link here. */
  readonly tactic?: TacticKind
  readonly minutes: number
  /** Map placement in grid units: column within the level band, row = level order. */
  readonly map: { readonly col: number }
}

export interface Curriculum {
  readonly levels: readonly Level[]
  readonly skills: readonly Skill[]
}

/** `repaired`: missed once, right since. The review asks these again. */
export type PuzzleResult = 'right' | 'repaired' | 'missed'

/**
 * What the learner has done with a skill. Absent = never opened.
 * `learned`: passed the puzzles, waiting for the delayed review that makes it `mastered`.
 */
export interface SkillProgress {
  readonly status: 'inProgress' | 'learned' | 'mastered'
  readonly updatedAt: number
  /** Where "Resume" continues. */
  readonly stage: Stage
  /** Newest result per puzzle id. */
  readonly results: Readonly<Record<string, PuzzleResult>>
  /** When the review opens; set only while `learned`. */
  readonly reviewAt: number | null
}

/**
 * How the map shows a skill. Locks are soft: `later` is still openable, it just is not
 * recommended yet because a prerequisite is not learned.
 */
export type SkillState = 'later' | 'recommended' | 'inProgress' | 'learned' | 'mastered'
