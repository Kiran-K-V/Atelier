import { lazy, Suspense } from 'react'
import { BoardLoading } from './BoardLoading'

// Only imported when a board page renders, so the Academy map and overviews never fetch the 3D chunk.
const Scene = lazy(() => import('../scene/Scene'))

export function LazyScene() {
  return (
    <Suspense fallback={<BoardLoading />}>
      <Scene />
    </Suspense>
  )
}
