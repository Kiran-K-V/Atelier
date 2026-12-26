import { reviewDue } from './mastery'
import type { Curriculum, Skill, SkillId, SkillProgress, SkillState } from './types'

export type ProgressMap = Readonly<Partial<Record<SkillId, SkillProgress>>>

const isLearned = (p: SkillProgress | undefined) => p?.status === 'learned' || p?.status === 'mastered'

export function skillState(skill: Skill, progress: ProgressMap): SkillState {
  const own = progress[skill.id]
  if (own) return own.status
  return skill.prerequisites.every((id) => isLearned(progress[id])) ? 'recommended' : 'later'
}

/** The skill to suggest next: a due review, else one in progress, else the first recommended, in curriculum order. */
export function nextSkill(curriculum: Curriculum, progress: ProgressMap, now: number): Skill | undefined {
  const due = curriculum.skills.find((s) => reviewDue(progress[s.id], now))
  if (due) return due
  const states = curriculum.skills.map((s) => [s, skillState(s, progress)] as const)
  return states.find(([, st]) => st === 'inProgress')?.[0] ?? states.find(([, st]) => st === 'recommended')?.[0]
}

/** Prerequisites must exist and come earlier, so the map is acyclic and ordered. Returns problems. */
export function validateCurriculum(curriculum: Curriculum): string[] {
  const problems: string[] = []
  const seen = new Set<SkillId>()
  const levels = new Set(curriculum.levels.map((l) => l.id))
  for (const s of curriculum.skills) {
    if (seen.has(s.id)) problems.push(`duplicate skill ${s.id}`)
    if (!levels.has(s.level)) problems.push(`${s.id}: unknown level ${s.level}`)
    for (const p of s.prerequisites) if (!seen.has(p)) problems.push(`${s.id}: prerequisite ${p} missing or later`)
    seen.add(s.id)
  }
  return problems
}
