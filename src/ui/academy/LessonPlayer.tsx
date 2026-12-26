import { useEffect, useLayoutEffect, useState } from 'react'
import { curriculum } from '../../academy/curriculum'
import type { Lesson } from '../../academy/lesson'
import { hasLesson, loadLesson } from '../../academy/lessons'
import { resumeStage } from '../../academy/mastery'
import type { Skill } from '../../academy/types'
import { useGame } from '../../store/game'
import { currentExercise, endLesson, startLesson, useLesson } from '../../store/lesson'
import { useProgress } from '../../store/progress'
import { announce } from '../a11y/announce'
import { LiveRegion } from '../a11y/Announcer'
import { describeMove } from '../a11y/describeMove'
import { BoardLoading } from '../BoardLoading'
import { LazyScene } from '../LazyScene'
import { NotFound } from '../NotFound'
import { BOARD_ID, Shell } from '../Shell'
import { useDocumentTitle } from '../useDocumentTitle'
import { LessonPanel } from './LessonPanel'

/** Speaks each step, each answer and each move on the board. */
function LessonAnnouncer() {
  const lesson = useLesson((s) => s.lesson)
  const run = useLesson((s) => s.run)
  const history = useGame((s) => s.history)
  const say = run.stage === 'watch' ? lesson?.watch[run.index]?.say : currentExercise(run)?.prompt
  const feedback = 'feedback' in run ? run.feedback : null

  useEffect(() => {
    if (say) announce(say, 'join')
  }, [say])
  useEffect(() => {
    if (feedback) announce(feedback.text, 'join')
  }, [feedback])
  useEffect(() => {
    const last = history.at(-1)
    if (last) announce(describeMove(last, useGame.getState().status), 'join')
  }, [history])
  return <LiveRegion />
}

/** Each new exercise hands the keyboard to the board. A question is answered in the panel. */
function useBoardFocus(): void {
  const exercise = useLesson((s) => currentExercise(s.run))
  useEffect(() => {
    if (exercise && exercise.task.kind !== 'choice') document.getElementById(BOARD_ID)?.focus({ preventScroll: true })
  }, [exercise])
}

function Player({ skill, lesson }: { readonly skill: Skill; readonly lesson: Lesson }) {
  // Before paint, so the parked Play game never flashes on the lesson board.
  useLayoutEffect(() => {
    startLesson(skill.id, lesson, resumeStage(useProgress.getState().skills[skill.id], Date.now()))
    return endLesson
  }, [skill.id, lesson])
  useBoardFocus()
  return (
    <Shell board={<LazyScene />} panel={<LessonPanel skill={skill} />} panelLabel="Lesson" tallPanel>
      <LessonAnnouncer />
    </Shell>
  )
}

export function LessonPlayer({ skillId }: { readonly skillId: string }) {
  const skill = curriculum.skills.find((s) => s.id === skillId)
  const known = skill !== undefined && hasLesson(skill.id)
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [failed, setFailed] = useState(false)
  useDocumentTitle(skill ? `${skill.title} · Lesson · Atelier Chess` : 'Not found · Atelier Chess')

  useEffect(() => {
    if (!skill || !known) return
    let live = true
    loadLesson(skill.id).then(
      (l) => live && setLesson(l),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [skill, known])

  if (!skill || !known) return <NotFound />
  if (failed) return <p role="alert" className="grid h-dvh place-items-center bg-bg p-6 text-text">The lesson could not load. Reload the page to try again.</p>
  if (!lesson) return <div className="h-dvh"><BoardLoading /></div>
  return <Player skill={skill} lesson={lesson} />
}
