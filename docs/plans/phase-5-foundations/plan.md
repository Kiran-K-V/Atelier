# Plan: Phase 5 — Foundations lessons

> **Request:** Plan and implement Phase 5: the ten Foundations skills as full lessons in the Watch, Try, Solve, Review loop, on the 3D board.
> **Depth:** Quick. User: "Start phase 5 plan and implementation". Decisions below are assumed and revisable.
> **Last updated:** 2026-12-26

## Goal and scope

A beginner can learn every Foundations skill on the real 3D board, practise it, and see it become mastered on the map.

**In scope:** lesson data format, lesson engine, lesson player page, ten lessons, mastery rule with one delayed retest, resume.

**Out of scope:** review queue across skills, streaks (Phase 6). Lessons for other levels. Those skills keep their overview page and say that the lesson is not ready.

**Success measure:** each lesson has a worked example, at least 3 guided exercises and at least 12 puzzles. A test proves that every position loads, every scripted move is legal and every puzzle can be solved.

## Architecture

Lessons are data. A pure judge decides if an answer is right. A lesson store walks the learner through the lesson and drives the board. The board is the same scene as in Play.

```mermaid
flowchart LR
  Data[lessons/*.ts] --> Store[useLesson]
  Judge[judge.ts pure] --> Store
  Store -->|open, load, play, close| Game[useGame]
  Game -->|player move or tap| Store
  Game --> Scene[3D scene]
  Store --> Panel[Lesson panel]
  Store -->|record| Progress[useProgress + mastery.ts pure]
```

The scene reads one global game store. A lesson borrows it: `openLesson` parks the Play game, and `closeLesson` puts it back. Lesson moves run on a second chess.js instance, so the Play game keeps its full move history.

## Decisions

| ID | Question | Choice | Status |
|----|----------|--------|--------|
| L1 | How lessons get a board | Borrow the game store with a second chess.js instance and park the Play game. A store per scene would touch about 20 files for the same result | assumed |
| L2 | Task types | `move` (a line with scripted replies), `tap` (find squares), `route` (reach a square in N moves), `choice` (a question). One union, one judge | assumed |
| L3 | Wrong answer | The move is refused with the snap-back shake and a reason. Nothing to undo | assumed |
| L4 | Hints | Try only: first a sentence, then marked squares. Solve has none, but shows the answer on request, which counts as a miss | assumed |
| L5 | Derived answers | Where a rule decides the answer (reachable squares, all mates, all escapes), a helper computes it from the position. Hand-typed answers can miss a valid move | assumed |
| L6 | Boards without kings | Allowed, so the first lessons show one piece alone. Draw and stalemate rules apply only when both kings are present | assumed |
| L7 | Mastery rule (refines A7) | At least 85% right over 12 or more puzzles. A puzzle's newest result replaces its older one, so a learner repairs misses without repeating the full set | assumed |
| L8 | Delayed retest | Passing Solve makes a skill `learned`. One day later, 5 review puzzles, missed ones first. 4 of 5 makes it `mastered`; less moves the review one day on | assumed |
| L9 | What unlocks the next skill | `learned` is enough. Waiting a day after every lesson would stop a keen beginner | assumed |
| L10 | Loading | Each lesson is its own chunk. The overview page still never loads the 3D scene | assumed |
| L11 | Reduced motion | The scene rules already apply. Marks appear at once instead of one by one | assumed |
| L12 | Scripted and accepted moves | A block or a guard counts only if Black cannot take the piece for free. A legal but losing answer teaches a bad habit | assumed |

## Steps

1. Types, judge, mastery rules, with tests.
2. Lesson session in the game store, then the lesson store, with tests.
3. Lesson page: panel, stage bar, marks on the board, keyboard and screen reader.
4. Ten lessons, with a validator test that runs over all of them.
5. Check in the real app: complete a lesson, wrong answers, resume, Play game restored, phone size.
