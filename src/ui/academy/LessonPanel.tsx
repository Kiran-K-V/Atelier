import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { curriculum } from '../../academy/curriculum'
import { STAGES, type Lesson, type Stage } from '../../academy/lesson'
import { MASTERY_POOL, MASTERY_RATIO, REVIEW_PASS, reviewDue, score } from '../../academy/mastery'
import { skillState } from '../../academy/state'
import type { Skill } from '../../academy/types'
import { chooseOption, currentExercise, giveHint, goToStage, nextStep, previousFrame, reviewPassed, showAnswer, useLesson, type Feedback, type LessonRun } from '../../store/lesson'
import { useProgress } from '../../store/progress'
import { Button } from '../Button'
import { buttonClass } from '../buttonClass'
import { SettingsPanel } from '../SettingsPanel'
import { labelClass } from '../styles'
import { reviewDate } from './reviewDate'

const STAGE_LABEL: Record<Stage, string> = { watch: 'Watch', try: 'Try', solve: 'Solve', review: 'Review' }

type ExerciseRun = Extract<LessonRun, { readonly queue: unknown }>

export function LessonPanel({ skill }: { readonly skill: Skill }) {
  const lesson = useLesson((s) => s.lesson)
  const run = useLesson((s) => s.run)
  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-start justify-between gap-3 px-4 pt-3 lg:px-5 lg:pt-5">
        <div className="min-w-0 flex-1">
          <Link href={`/academy/${skill.id}`} className={`${labelClass} no-underline hover:text-text hover:underline focus-visible:underline`}>
            <span aria-hidden>← </span>Leave lesson
          </Link>
          <h1 className="atelier-display m-0 mt-1 text-xl font-normal leading-tight text-text">{skill.title}</h1>
        </div>
        <SettingsPanel />
      </header>
      <StageBar skill={skill} current={run.stage === 'result' ? run.of : run.stage} />
      {lesson && (run.stage === 'watch' ? <Watch lesson={lesson} index={run.index} /> : run.stage === 'result' ? <Result skill={skill} run={run} /> : <ExerciseView run={run} />)}
    </div>
  )
}

/** The four steps. All are open at any time except the review, which waits for its date. */
function StageBar({ skill, current }: { skill: Skill; current: Stage }) {
  const progress = useProgress((s) => s.skills[skill.id])
  const [now] = useState(() => Date.now())
  const due = reviewDue(progress, now)
  return (
    <ol aria-label="Lesson steps" className="m-0 mt-1 grid list-none grid-cols-4 gap-1.5 px-4 lg:mt-4 lg:px-5">
      {STAGES.map((stage) => {
        const active = stage === current
        return (
          <li key={stage}>
            <button
              type="button"
              aria-current={active ? 'step' : undefined}
              disabled={stage === 'review' && !due && !active}
              title={stage === 'review' && !due && !active ? 'Opens one day after you learn the skill' : undefined}
              onClick={() => goToStage(stage)}
              className={`flex min-h-11 w-full flex-col justify-end gap-1.5 bg-transparent pb-1 text-left text-sm transition-colors duration-fast ease-standard enabled:hover:text-text disabled:cursor-not-allowed disabled:text-text-faint lg:min-h-9 ${active ? 'font-medium text-text' : 'text-text-muted'}`}
            >
              {STAGE_LABEL[stage]}
              <span aria-hidden className={`h-0.5 w-full rounded-pill ${active ? 'bg-accent-strong' : 'bg-line-strong'}`} />
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** Count, text, answer area, then the buttons at the bottom, in the same place on every step. */
function Step({ count, text, children, actions }: { count: string; text: string; children?: ReactNode; actions: ReactNode }) {
  const top = useRef<HTMLDivElement>(null)
  // The panel scrolls on phones: a new step starts at its text, not where the last one ended.
  useEffect(() => {
    top.current?.closest('aside')?.scrollTo({ top: 0 })
  }, [text])
  return (
    <>
      <div ref={top} className="flex-1 px-4 py-3 lg:px-5 lg:py-7">
        <p className="m-0 font-mono text-xs text-text-muted">{count}</p>
        <p className="atelier-display m-0 mt-1.5 text-lg leading-snug text-text lg:mt-3 lg:text-2xl">{text}</p>
        {children}
      </div>
      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-surface px-4 py-3 lg:px-5 lg:py-4">{actions}</div>
    </>
  )
}

function Watch({ lesson, index }: { lesson: Lesson; index: number }) {
  const last = index === lesson.watch.length - 1
  return (
    <Step
      count={`${index + 1} / ${lesson.watch.length}`}
      text={lesson.watch[index]?.say ?? ''}
      actions={
        <>
          <Button disabled={index === 0} onClick={previousFrame}>Back</Button>
          <Button variant="primary" className="flex-1" onClick={nextStep}>{last ? 'Try it yourself' : 'Next'}</Button>
        </>
      }
    />
  )
}

const FEEDBACK_CLASS: Record<Feedback['tone'], string> = { good: 'border-success', bad: 'border-danger', hint: 'border-accent' }
const FEEDBACK_LABEL: Record<Feedback['tone'], string> = { good: 'Right', bad: 'Not yet', hint: 'Look' }

function ExerciseView({ run }: { run: ExerciseRun }) {
  const exercise = currentExercise(run)
  const next = useRef<HTMLButtonElement>(null)
  const done = run.phase === 'done'
  useEffect(() => {
    if (done) next.current?.focus({ preventScroll: true })
  }, [done])
  if (!exercise) return null
  const asking = run.phase === 'asking'
  const last = run.index === run.queue.length - 1

  return (
    <Step
      count={`${run.index + 1} / ${run.queue.length}`}
      text={exercise.prompt}
      actions={
        done ? (
          <Button ref={next} variant="primary" className="flex-1" onClick={nextStep}>
            {!last ? 'Next' : run.stage === 'try' ? 'Start the puzzles' : 'See the result'}
          </Button>
        ) : (
          <>
            {run.stage === 'try' && run.hints < 2 && (
              <Button className="flex-1" disabled={!asking} onClick={giveHint}>{run.hints === 0 ? 'Hint' : 'Another hint'}</Button>
            )}
            <Button variant="ghost" className="flex-1" disabled={!asking} onClick={showAnswer}>Show answer</Button>
          </>
        )
      }
    >
      {exercise.task.kind === 'choice' && (
        <ul aria-label="Answers" className="m-0 mt-5 flex list-none flex-col gap-2 p-0">
          {exercise.task.options.map((option, i) => {
            const right = done && exercise.task.kind === 'choice' && i === exercise.task.answer
            const wrong = !right && run.picked === i
            return (
              <li key={option}>
                <Button
                  className={`w-full justify-between text-left ${right ? '!border-success' : wrong ? '!border-danger' : ''}`}
                  aria-disabled={!asking}
                  onClick={() => chooseOption(i)}
                >
                  {option}
                  {(right || wrong) && <span className={right ? 'text-success' : 'text-danger'}>{right ? 'Right' : 'No'}</span>}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      {run.feedback && (
        <div className={`mt-5 border-l-2 pl-3 ${FEEDBACK_CLASS[run.feedback.tone]}`}>
          <p className={`${labelClass} m-0`}>{FEEDBACK_LABEL[run.feedback.tone]}</p>
          <p className="m-0 mt-1 text-base leading-relaxed text-text">{run.feedback.text}</p>
        </div>
      )}
    </Step>
  )
}

function resultText(run: Extract<LessonRun, { stage: 'result' }>, learned: boolean, right: number, total: number, reviewAt: number | null): { title: string; body: string } {
  if (run.of === 'review') {
    return reviewPassed(run.right)
      ? { title: 'Mastered', body: 'You still knew it a day later. This skill is now mastered on your map.' }
      : { title: 'Not yet', body: `You need ${REVIEW_PASS} right. Practise the puzzles. The review opens again ${reviewAt ? reviewDate(reviewAt) : 'tomorrow'}.` }
  }
  if (learned) return { title: 'Learned', body: reviewAt ? `A short review opens ${reviewDate(reviewAt)}. Pass it to master the skill.` : 'You passed the puzzles for this skill.' }
  if (total < MASTERY_POOL) return { title: 'Keep going', body: `${right} of ${total} puzzles right so far. Finish all of them to learn the skill.` }
  return { title: 'Almost there', body: `${right} of ${total} puzzles right. You need ${Math.ceil(total * MASTERY_RATIO)}. Repeat only the ones you missed.` }
}

function Result({ skill, run }: { skill: Skill; run: Extract<LessonRun, { stage: 'result' }> }) {
  const skills = useProgress((s) => s.skills)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const progress = skills[skill.id]
  const learned = progress?.status === 'learned' || progress?.status === 'mastered'
  const { right, total } = score(progress?.results ?? {})
  const { title, body } = resultText(run, learned, right, total, progress?.reviewAt ?? null)
  const following = curriculum.skills.find((s) => s.level === skill.level && ['recommended', 'inProgress'].includes(skillState(s, skills)) && s.id !== skill.id)

  return (
    <>
      <div className="flex-1 px-4 py-3 lg:px-5 lg:py-7">
        <p className="m-0 font-mono text-xs text-text-muted">{run.right} / {run.total} right this time</p>
        <h2 ref={heading} tabIndex={-1} className="atelier-display m-0 mt-3 text-3xl font-light text-text outline-none">{title}</h2>
        <p className="m-0 mt-3 text-base leading-relaxed text-text-muted">{body}</p>
      </div>
      <div className="sticky bottom-0 flex gap-2.5 border-t border-line bg-surface px-4 py-4 lg:px-5">
        {learned && following ? (
          <>
            <Link href="/academy" className={`${buttonClass('secondary')} no-underline`}>Map</Link>
            <Link href={`/academy/${following.id}/learn`} className={`${buttonClass('primary')} min-w-0 flex-1 no-underline`}>
              <span className="truncate">Next: {following.title}</span>
            </Link>
          </>
        ) : learned ? (
          <Link href="/academy" className={`${buttonClass('primary')} flex-1 no-underline`}>Back to the map</Link>
        ) : (
          <Button variant="primary" className="flex-1" onClick={() => goToStage('solve')}>Repeat the missed puzzles</Button>
        )}
      </div>
    </>
  )
}
