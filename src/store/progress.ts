import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { STAGES, type Stage } from '../academy/lesson'
import { recordPuzzle, recordReview, REVIEW_DELAY_MS, startedProgress } from '../academy/mastery'
import type { ProgressMap } from '../academy/state'
import type { PuzzleResult, SkillId, SkillProgress } from '../academy/types'
import { safeStorage } from './storage'

interface ProgressState {
  readonly skills: ProgressMap
  /** Opens a stage of a skill; "Resume" returns to it. Never downgrades the status. */
  enter: (id: SkillId, stage: Stage) => void
  /** One Solve puzzle finished. */
  recordPuzzle: (id: SkillId, exerciseId: string, right: boolean) => void
  /** The delayed review finished. */
  recordReview: (id: SkillId, right: number) => void
  reset: () => void
}

const STATUSES: readonly SkillProgress['status'][] = ['inProgress', 'learned', 'mastered']
const RESULTS: readonly PuzzleResult[] = ['right', 'repaired', 'missed']

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function readEntry(raw: unknown): SkillProgress | null {
  if (!isRecord(raw) || typeof raw.updatedAt !== 'number') return null
  const status = STATUSES.find((s) => s === raw.status)
  if (!status) return null
  const results: Record<string, PuzzleResult> = {}
  for (const [id, v] of Object.entries(isRecord(raw.results) ? raw.results : {})) {
    const result = RESULTS.find((r) => r === v)
    if (result) results[id] = result
  }
  const reviewAt = typeof raw.reviewAt === 'number' ? raw.reviewAt : raw.updatedAt + REVIEW_DELAY_MS
  return {
    status,
    updatedAt: raw.updatedAt,
    stage: STAGES.find((s) => s === raw.stage) ?? 'watch',
    results,
    reviewAt: status === 'learned' ? reviewAt : null,
  }
}

/** Stored JSON is untrusted: keep only well-formed entries. */
function readSkills(raw: unknown): ProgressMap {
  const out: Partial<Record<SkillId, SkillProgress>> = {}
  if (!isRecord(raw) || !isRecord(raw.skills)) return out
  for (const [id, v] of Object.entries(raw.skills)) {
    const entry = readEntry(v)
    if (entry) out[id as SkillId] = entry
  }
  return out
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => {
      const update = (id: SkillId, change: (p: SkillProgress, now: number) => SkillProgress) =>
        set((s) => {
          const now = Date.now()
          return { skills: { ...s.skills, [id]: change(s.skills[id] ?? startedProgress(now), now) } }
        })
      return {
        skills: {},
        enter: (id, stage) => update(id, (p, now) => ({ ...p, stage, updatedAt: now })),
        recordPuzzle: (id, exerciseId, right) => update(id, (p, now) => recordPuzzle(p, exerciseId, right, now)),
        recordReview: (id, right) => update(id, (p, now) => recordReview(p, right, now)),
        reset: () => set({ skills: {} }),
      }
    },
    {
      name: 'atelier-progress',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ skills: s.skills }),
      merge: (persisted, current) => ({ ...current, skills: readSkills(persisted) }),
    },
  ),
)
