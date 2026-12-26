import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Exercise, Lesson, Stage } from '../academy/lesson'
import { LESSON_IDS, loadLesson } from '../academy/lessons'
import { answerMove } from '../academy/judge'
import { REVIEW_DELAY_MS, resumeStage } from '../academy/mastery'
import { skillId } from '../academy/types'
import type { ChessEngine } from '../engine/engine'
import type { MoveIntent } from '../rules/types'
import { setEngineFactory, useGame } from './game'
import { chooseOption, endLesson, giveHint, goToStage, nextStep, previousFrame, showAnswer, startLesson, useLesson } from './lesson'
import { useProgress } from './progress'

const bestMove = vi.fn((): Promise<MoveIntent> => new Promise(() => {}))
const engine: ChessEngine = { init: () => Promise.resolve(), bestMove, stop() {}, dispose() {} }

const base = { why: 'because', miss: 'no', hint: 'look' }
const TAP: Exercise = { ...base, id: 'tap', fen: '8/8/8/8/8/8/8/8 w - - 0 1', prompt: '', task: { kind: 'tap', squares: ['a1', 'b1'] } }
const LINE: Exercise = {
  ...base, id: 'line', fen: '7k/8/8/8/8/8/8/R5K1 w - - 0 1', prompt: '',
  task: { kind: 'move', line: [{ accept: ['Ra8+'], reply: 'Kg7' }, { accept: ['Ra7+'] }] },
}
const ROUTE: Exercise = { ...base, id: 'route', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', prompt: '', task: { kind: 'route', from: 'a1', to: 'h8', within: 2 } }
const CHOICE: Exercise = { ...base, id: 'choice', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', prompt: '', task: { kind: 'choice', options: ['x', 'y'], answer: 1 } }
const PROMOTE: Exercise = { ...base, id: 'promote', fen: '8/P7/8/8/8/8/8/8 w - - 0 1', prompt: '', task: { kind: 'move', line: [{ accept: ['a8=N'] }] } }

const ID = skillId('test')
const lesson = (solve: readonly Exercise[]): Lesson => ({
  watch: [
    { fen: '8/8/8/8/8/8/8/R7 w - - 0 1', say: 'one' },
    { say: 'two', move: 'Ra8', marks: ['a8'] },
    { say: 'three', move: 'Rh8' },
  ],
  guided: [{ ...LINE, hint: 'look' }],
  solve,
})

const game = () => useGame.getState()
const run = () => useLesson.getState().run
const asking = () => {
  const r = run()
  if (!('queue' in r)) throw new Error('not in an exercise')
  return r
}
const start = (stage: Stage, ...solve: Exercise[]) => startLesson(ID, lesson(solve), stage)
const script = () => vi.advanceTimersByTime(700)
const result = (id: string) => useProgress.getState().skills[ID]?.results[id]

beforeEach(() => {
  vi.useFakeTimers()
  bestMove.mockClear()
  setEngineFactory(() => engine)
  useProgress.getState().reset()
  game().newGame('w')
})
afterEach(() => {
  endLesson()
  vi.useRealTimers()
})

describe('borrowing the board', () => {
  it('gives the Play game back with its history, and undo still works', () => {
    game().tryMove({ from: 'e2', to: 'e4' })
    const { fen, pieces, history } = game()
    start('solve', LINE)
    game().tryMove({ from: 'a1', to: 'a8' })
    script()
    expect(game().fen).not.toBe(fen)
    endLesson()
    expect(game()).toMatchObject({ fen, pieces, history, input: 'move', marks: [] })
    game().undo()
    expect(game().history).toHaveLength(0)
    expect(game().pieces).toHaveLength(32)
  })
  it('never asks the engine during a lesson, and asks it again after', async () => {
    game().tryMove({ from: 'e2', to: 'e4' })
    start('solve', LINE)
    await vi.advanceTimersByTimeAsync(0)
    bestMove.mockClear()
    game().tryMove({ from: 'a1', to: 'a8' })
    await vi.advanceTimersByTimeAsync(700)
    expect(bestMove).not.toHaveBeenCalled()
    endLesson()
    await vi.advanceTimersByTimeAsync(0)
    expect(bestMove).toHaveBeenCalledTimes(1)
  })
})

describe('watch', () => {
  it('plays each move after a pause and steps back to the earlier position', () => {
    start('watch')
    nextStep()
    expect(game().history).toHaveLength(0)
    script()
    expect(game().pieces[0]?.square).toBe('a8')
    expect(game().marks).toEqual([{ square: 'a8', tone: 'show' }])
    nextStep()
    script()
    expect(game().pieces[0]?.square).toBe('h8')
    previousFrame()
    expect(game().pieces[0]?.square).toBe('a8')
  })
  it('keeps the position right when the learner skips ahead of the animation', () => {
    start('watch')
    nextStep()
    nextStep()
    script()
    expect(game().pieces[0]?.square).toBe('h8')
  })
})

describe('exercises', () => {
  it('refuses a wrong move, plays a right one, answers it, and hands the move back', () => {
    start('try')
    expect(game().tryMove({ from: 'a1', to: 'a2' })).toBe(false)
    expect(game().illegalAttempt?.square).toBe('a1')
    expect(asking().feedback).toEqual({ tone: 'bad', text: 'no' })
    expect(game().tryMove({ from: 'a1', to: 'a8' })).toBe(true)
    expect(game().input).toBe('locked')
    script()
    expect(game()).toMatchObject({ turn: 'w', input: 'move' })
    game().tryMove({ from: 'a8', to: 'a7' })
    expect(asking().phase).toBe('done')
  })
  it('collects taps in any order', () => {
    start('solve', TAP)
    game().clickSquare('c1')
    expect(asking().wrongTap).toBe('c1')
    game().clickSquare('b1')
    game().clickSquare('b1')
    expect(asking().phase).toBe('asking')
    game().clickSquare('a1')
    expect(asking().phase).toBe('done')
  })
  it('restarts a route that runs out of moves', () => {
    start('solve', ROUTE)
    game().tryMove({ from: 'a1', to: 'a2' })
    game().tryMove({ from: 'a2', to: 'a3' })
    script()
    expect(game().pieces[0]?.square).toBe('a1')
    game().tryMove({ from: 'a1', to: 'a8' })
    game().tryMove({ from: 'a8', to: 'h8' })
    expect(asking().phase).toBe('done')
  })
  it('judges the piece picked in a promotion', () => {
    start('solve', PROMOTE)
    game().tryMove({ from: 'a7', to: 'a8' })
    game().choosePromotion('q')
    expect(game()).toMatchObject({ pendingPromotion: null, history: [] })
    game().tryMove({ from: 'a7', to: 'a8' })
    game().choosePromotion('n')
    expect(game().pieces[0]?.type).toBe('n')
    expect(asking().phase).toBe('done')
  })
  it('hints with words, then with squares', () => {
    start('try')
    giveHint()
    expect(game().marks).toEqual([])
    giveHint()
    expect(game().marks.map((m) => m.square)).toEqual(['a1', 'a8'])
  })
  it.each([LINE, ROUTE, TAP, CHOICE, PROMOTE])('shows the full answer of $id and counts a miss', (exercise) => {
    start('solve', exercise)
    showAnswer()
    vi.advanceTimersByTime(10_000)
    expect(asking().phase).toBe('done')
    expect(result(exercise.id)).toBe('missed')
  })
  it('drops a scripted reply when the learner leaves the step', () => {
    start('try')
    game().tryMove({ from: 'a1', to: 'a8' })
    goToStage('watch')
    script()
    expect(game().pieces).toHaveLength(1)
    expect(game().history).toHaveLength(0)
  })
})

describe('scoring', () => {
  it('stores a miss at once and does not turn it right in the same try', () => {
    start('solve', CHOICE)
    chooseOption(0)
    expect(result('choice')).toBe('missed')
    chooseOption(1)
    expect(result('choice')).toBe('missed')
    nextStep()
    expect(run()).toMatchObject({ stage: 'result', right: 0, total: 1 })
    goToStage('solve')
    chooseOption(1)
    expect(result('choice')).toBe('repaired')
  })
  it('does not score guided practice', () => {
    start('try')
    game().tryMove({ from: 'a1', to: 'a2' })
    expect(useProgress.getState().skills[ID]?.results).toEqual({})
  })
})

/** Answers the open exercise the way a learner does: clicks, moves and choices on the real stores. */
function answer(): void {
  for (let guard = 0; asking().phase !== 'done' && guard < 40; guard++) {
    const { queue, index, attempt } = asking()
    const exercise = queue[index]!
    const { task } = exercise
    if (task.kind === 'tap') game().clickSquare(task.squares.find((s) => !attempt.found.includes(s))!)
    else if (task.kind === 'choice') chooseOption(task.answer)
    else {
      const { promotion, ...squares } = answerMove(exercise, attempt, game().fen)!
      expect(game().tryMove(squares), exercise.id).toBe(true)
      if (promotion) game().choosePromotion(promotion)
    }
    script()
  }
  expect(asking().phase).toBe('done')
}

describe.each(LESSON_IDS)('the whole %s lesson', (name) => {
  it('goes from the first frame to mastered', async () => {
    const id = skillId(name)
    const real = (await loadLesson(id))!
    const status = () => useProgress.getState().skills[id]!
    startLesson(id, real, 'watch')
    for (let i = 0; i < real.watch.length; i++) {
      script()
      nextStep()
    }
    expect(run()).toMatchObject({ stage: 'try', index: 0 })
    for (let i = 0; i < real.guided.length; i++, nextStep()) answer()
    expect(run()).toMatchObject({ stage: 'solve', index: 0 })
    for (let i = 0; i < real.solve.length; i++, nextStep()) answer()
    expect(run()).toMatchObject({ stage: 'result', right: 12, total: 12 })
    expect(status().status).toBe('learned')

    vi.setSystemTime(Date.now() + REVIEW_DELAY_MS)
    expect(resumeStage(status(), Date.now())).toBe('review')
    goToStage('review')
    for (let i = 0; i < 5; i++, nextStep()) answer()
    expect(status().status).toBe('mastered')
  })
})
