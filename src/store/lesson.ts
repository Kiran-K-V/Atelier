import { create } from 'zustand'
import { answerMove, judgeMove, judgeTap, startAttempt, type Attempt } from '../academy/judge'
import type { Exercise, Frame, Lesson, Stage } from '../academy/lesson'
import { REVIEW_PASS, reviewQueue, solveQueue } from '../academy/mastery'
import { playSan, sanToIntent, sideToMove } from '../academy/position'
import type { SkillId } from '../academy/types'
import type { MoveIntent, Square } from '../rules/types'
import { closeLesson, loadLessonPosition, openLesson, playLessonMove, setLessonTurn, useGame } from './game'
import { useProgress } from './progress'
import type { BoardInput, BoardMark } from './types'

export interface Feedback {
  readonly tone: 'good' | 'bad' | 'hint'
  readonly text: string
}

/** One exercise on the board. */
interface Asking {
  readonly attempt: Attempt
  /** `playing`: scripted moves run and the board is locked. `done`: solved or shown. */
  readonly phase: 'asking' | 'playing' | 'done'
  /** A mistake or a shown answer. In Solve and Review the exercise then counts as missed. */
  readonly slipped: boolean
  /** Hints given: 1 is the sentence, 2 also lights the squares. */
  readonly hints: 0 | 1 | 2
  readonly wrongTap: Square | null
  /** The option picked in a `choice`. */
  readonly picked: number | null
  readonly feedback: Feedback | null
}

export type LessonRun =
  | { readonly stage: 'watch'; readonly index: number }
  | ({ readonly stage: 'try' | 'solve' | 'review'; readonly queue: readonly Exercise[]; readonly index: number; readonly right: number } & Asking)
  /** The end of Solve or Review. */
  | { readonly stage: 'result'; readonly of: 'solve' | 'review'; readonly right: number; readonly total: number }

interface LessonState {
  readonly skill: SkillId | null
  readonly lesson: Lesson | null
  readonly run: LessonRun
}

type ExerciseRun = Extract<LessonRun, { readonly queue: unknown }>

const FRESH: Asking = { attempt: { moves: 0, at: null, found: [] }, phase: 'asking', slipped: false, hints: 0, wrongTap: null, picked: null, feedback: null }
const IDLE: LessonState = { skill: null, lesson: null, run: { stage: 'watch', index: 0 } }

/** Pause before a scripted move, so the learner sees the position or their own move first. */
const SCRIPT_DELAY_MS = 650

export const useLesson = create<LessonState>()(() => IDLE)

const get = () => useLesson.getState()

// Scripted moves wait on timers. Leaving the step that scheduled them must cancel them all.
const timers = new Set<ReturnType<typeof setTimeout>>()
function later(run: () => void): void {
  const t = setTimeout(() => {
    timers.delete(t)
    run()
  }, SCRIPT_DELAY_MS)
  timers.add(t)
}
function cancelScript(): void {
  timers.forEach(clearTimeout)
  timers.clear()
}

const exerciseRun = (): ExerciseRun | null => {
  const { run } = get()
  return 'queue' in run ? run : null
}
export const currentExercise = (run: LessonRun): Exercise | null => ('queue' in run ? run.queue[run.index] : null)

// ---- What the board shows, derived from the run ----

const mark = (tone: BoardMark['tone']) => (square: Square): BoardMark => ({ square, tone })

function boardFor(run: LessonRun, frames: readonly Frame[]): { input: BoardInput; marks: readonly BoardMark[] } {
  if (run.stage === 'watch') return { input: 'locked', marks: (frames[run.index]?.marks ?? []).map(mark('show')) }
  const exercise = currentExercise(run)
  if (!exercise || !('queue' in run)) return { input: 'locked', marks: [] }
  const { task } = exercise
  const open = run.phase === 'asking'
  if (task.kind === 'tap') {
    const rest = run.hints === 2 || (run.phase === 'done' && run.attempt.found.length < task.squares.length) ? task.squares.filter((s) => !run.attempt.found.includes(s)) : []
    const wrong = run.wrongTap ? [mark('bad')(run.wrongTap)] : []
    return { input: open ? 'tap' : 'locked', marks: [...run.attempt.found.map(mark('good')), ...rest.map(mark('show')), ...wrong] }
  }
  if (task.kind === 'choice') return { input: 'locked', marks: [] }
  const goal = task.kind === 'route' && open ? [mark('goal')(task.to)] : []
  const answer = open && run.hints === 2 ? answerMove(exercise, run.attempt, useGame.getState().fen) : null
  return { input: open ? 'move' : 'locked', marks: [...goal, ...(answer ? [answer.from, answer.to].map(mark('show')) : [])] }
}

function setRun(run: LessonRun): void {
  useLesson.setState({ run })
  useGame.setState(boardFor(run, get().lesson?.watch ?? []))
}

function patch(change: Partial<Asking>): void {
  const run = exerciseRun()
  if (run) setRun({ ...run, ...change })
}

// ---- Watch ----

/** The position after every frame, so the learner can step back. */
function frameEnd(frames: readonly Frame[], index: number): string {
  let fen = ''
  for (const f of frames.slice(0, index + 1)) {
    fen = f.fen ?? fen
    if (f.move) fen = playSan(fen, f.move).after
  }
  return fen
}

const placement = (fen: string) => fen.split(' ')[0]

function showFrame(index: number, animate: boolean): void {
  const frames = get().lesson?.watch ?? []
  const frame = frames[index]
  if (!frame) return
  cancelScript()
  const end = frameEnd(frames, index)
  if (!animate || !frame.move) {
    if (frame.fen !== undefined || placement(useGame.getState().fen) !== placement(end)) loadLessonPosition(end, 'w')
  } else {
    const start = frame.fen ?? frameEnd(frames, index - 1)
    if (frame.fen !== undefined || placement(useGame.getState().fen) !== placement(start)) loadLessonPosition(start, 'w')
    const { intent } = playSan(start, frame.move)
    setRun({ stage: 'watch', index })
    // Marks describe the position after the move, so they wait for it.
    const { marks } = useGame.getState()
    useGame.setState({ marks: [] })
    later(() => {
      playLessonMove(intent)
      useGame.setState({ marks })
    })
    return
  }
  setRun({ stage: 'watch', index })
}

// ---- Exercises ----

function showExercise(stage: ExerciseRun['stage'], queue: readonly Exercise[], index: number, right: number): void {
  const exercise = queue[index]
  if (!exercise) return
  cancelScript()
  loadLessonPosition(exercise.fen)
  setRun({ stage, queue, index, right, ...FRESH, attempt: startAttempt(exercise.task) })
}

/** First mistake: in Solve it is stored at once, so leaving the page cannot hide it. */
function slip(change: Partial<Asking>): void {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  const { skill } = get()
  if (!run || !exercise) return
  if (!run.slipped && run.stage === 'solve' && skill) useProgress.getState().recordPuzzle(skill, exercise.id, false)
  setRun({ ...run, slipped: true, ...change })
}

function finish(change: Partial<Asking> = {}): void {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  const { skill } = get()
  if (!run || !exercise) return
  if (!run.slipped && run.stage === 'solve' && skill) useProgress.getState().recordPuzzle(skill, exercise.id, true)
  setRun({ ...run, right: run.right + (run.slipped ? 0 : 1), phase: 'done', feedback: { tone: run.slipped ? 'hint' : 'good', text: exercise.why }, ...change })
}

const missText = (exercise: Exercise): string => {
  if (exercise.miss) return exercise.miss
  return exercise.task.kind === 'tap' ? 'Not that square. Look again.' : 'Not this move. Look again.'
}

/** Runs the scripted reply, then gives the board back or closes the exercise. */
function afterMove(exercise: Exercise, reply: string | undefined, done: boolean, resume: () => void): void {
  const side = sideToMove(exercise.fen)
  const settle = () => {
    if (done) return finish()
    setLessonTurn(side)
    resume()
  }
  if (!reply) return settle()
  patch({ phase: 'playing' })
  later(() => {
    playLessonMove(sanToIntent(useGame.getState().fen, reply))
    settle()
  })
}

function onMove(intent: MoveIntent): boolean {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  if (!run || !exercise || run.phase !== 'asking') return false
  const verdict = judgeMove(exercise.task, run.attempt, useGame.getState().fen, intent)
  switch (verdict.kind) {
    case 'wrong':
      slip({ feedback: { tone: 'bad', text: missText(exercise) } })
      return false
    case 'restart':
      playLessonMove(intent)
      slip({ phase: 'playing', feedback: { tone: 'bad', text: 'That is one move too many. Start again.' } })
      later(() => {
        loadLessonPosition(exercise.fen)
        patch({ phase: 'asking', attempt: startAttempt(exercise.task) })
      })
      return true
    case 'right':
      playLessonMove(intent)
      patch({ attempt: verdict.next, hints: 0, feedback: null })
      afterMove(exercise, verdict.reply, verdict.done, () => patch({ phase: 'asking' }))
      return true
  }
}

function onTap(square: Square): void {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  if (!run || !exercise || run.phase !== 'asking') return
  const verdict = judgeTap(exercise.task, run.attempt, square)
  if (verdict.kind !== 'right') return slip({ wrongTap: square, feedback: { tone: 'bad', text: missText(exercise) } })
  if (verdict.done) finish({ attempt: verdict.next, wrongTap: null })
  else patch({ attempt: verdict.next, wrongTap: null, feedback: { tone: 'good', text: `${verdict.next.found.length} found. Keep going.` } })
}

// ---- Actions for the panel ----

export function chooseOption(index: number): void {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  if (!run || exercise?.task.kind !== 'choice' || run.phase !== 'asking') return
  if (index === exercise.task.answer) finish({ picked: index })
  else slip({ picked: index, feedback: { tone: 'bad', text: exercise.miss ?? 'Not this answer. Look again.' } })
}

export function giveHint(): void {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  if (!run || !exercise?.hint || run.stage !== 'try' || run.phase !== 'asking') return
  if (run.hints === 0) return patch({ hints: 1, feedback: { tone: 'hint', text: exercise.hint } })
  patch({ hints: 2 })
  // Named as well as lit, for a learner who does not see the board.
  const lit = useGame.getState().marks.filter((m) => m.tone === 'show').map((m) => m.square)
  if (lit.length > 0) patch({ feedback: { tone: 'hint', text: `${exercise.hint} Look at ${lit.join(', ')}.` } })
}

/** Plays or marks the rest of the answer. */
export function showAnswer(): void {
  const run = exerciseRun()
  const exercise = run && currentExercise(run)
  if (!run || !exercise || run.phase !== 'asking') return
  const { task } = exercise
  slip({ phase: 'playing', wrongTap: null, feedback: null })
  if (task.kind === 'tap') return finish()
  if (task.kind === 'choice') return finish({ picked: task.answer })
  const step = () => {
    const now = exerciseRun()
    if (!now) return
    const fen = useGame.getState().fen
    const intent = answerMove(exercise, now.attempt, fen)
    const verdict = intent && judgeMove(task, now.attempt, fen, intent)
    if (!intent || !verdict || verdict.kind === 'wrong') return finish()
    playLessonMove(intent)
    if (verdict.kind === 'restart') return finish()
    patch({ attempt: verdict.next })
    afterMove(exercise, verdict.reply, verdict.done, () => later(step))
  }
  // A route the learner has half used up starts again, so the shown answer fits its move limit.
  if (task.kind === 'route' && run.attempt.moves > 0) {
    loadLessonPosition(exercise.fen)
    patch({ attempt: startAttempt(task) })
  }
  later(step)
}

export function goToStage(stage: Stage): void {
  const { lesson, skill } = get()
  if (!lesson || !skill) return
  const progress = useProgress.getState()
  progress.enter(skill, stage)
  const results = useProgress.getState().skills[skill]?.results ?? {}
  if (stage === 'watch') showFrame(0, true)
  else if (stage === 'try') showExercise('try', lesson.guided, 0, 0)
  else if (stage === 'solve') showExercise('solve', solveQueue(lesson.solve, results), 0, 0)
  else showExercise('review', reviewQueue(lesson.solve, results), 0, 0)
}

export function nextStep(): void {
  const { lesson, run, skill } = get()
  if (!lesson || !skill || run.stage === 'result') return
  if (run.stage === 'watch') {
    if (run.index + 1 < lesson.watch.length) showFrame(run.index + 1, true)
    else goToStage('try')
    return
  }
  if (run.phase !== 'done') return
  if (run.index + 1 < run.queue.length) return showExercise(run.stage, run.queue, run.index + 1, run.right)
  if (run.stage === 'try') return goToStage('solve')
  cancelScript()
  if (run.stage === 'review') useProgress.getState().recordReview(skill, run.right)
  setRun({ stage: 'result', of: run.stage, right: run.right, total: run.queue.length })
}

export function previousFrame(): void {
  const { run } = get()
  if (run.stage === 'watch' && run.index > 0) showFrame(run.index - 1, false)
}

export function startLesson(skill: SkillId, lesson: Lesson, stage: Stage): void {
  cancelScript()
  openLesson({ onMove, onTap })
  useLesson.setState({ skill, lesson })
  goToStage(stage)
}

export function endLesson(): void {
  cancelScript()
  closeLesson()
  useLesson.setState(IDLE)
}

export const reviewPassed = (right: number): boolean => right >= REVIEW_PASS
