import type { Lesson } from '../lesson'
import type { SkillId } from '../types'

/** One chunk per lesson. The file name is the skill id, so adding a file adds the lesson. */
const LOADERS = import.meta.glob<{ readonly lesson: Lesson }>(['./*.ts', '!./index.ts', '!./derive.ts', '!./*.test.ts'])
const pathOf = (id: string) => `./${id}.ts`

export const LESSON_IDS: readonly string[] = Object.keys(LOADERS).map((path) => path.slice(2, -3))
export const hasLesson = (id: SkillId): boolean => pathOf(id) in LOADERS

export async function loadLesson(id: SkillId): Promise<Lesson | null> {
  const load = LOADERS[pathOf(id)]
  return load ? (await load()).lesson : null
}
