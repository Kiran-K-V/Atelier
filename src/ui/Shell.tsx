import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { useSettings } from '../store/settings'
import { useKeyboardPlay } from './a11y/useKeyboardPlay'
import { PromotionPicker } from './PromotionPicker'
import { PlayWordmark } from './Wordmark'
import './ui.css'

interface ShellProps {
  readonly board: ReactNode
  readonly panel: ReactNode
  readonly panelLabel: string
  /** The page heading is the brand in Play; a lesson has its own title. */
  readonly brand?: 'span' | 'h1'
  /** More room for the panel on phones, for pages that explain as much as they show. */
  readonly tallPanel?: boolean
  /** Over the board, and anything that renders nothing visible. */
  readonly children?: ReactNode
}

/** Focus target for the board, for flows that hand the keyboard back to it. */
export const BOARD_ID = 'board'

/** Board page frame, shared by Play and lessons: the 3D board, its keyboard control, and a side panel. */
export function Shell({ board, panel, panelLabel, brand, tallPanel = false, children }: ShellProps) {
  const reducedMotion = useSettings((s) => s.reducedMotion)
  const keyboard = useKeyboardPlay()

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-bg app-bg text-text lg:flex-row">
        {/* Explicit height on phones, flex fill on desktop: the canvas needs a sized parent.
            On phones the panel below overlaps the board's empty bottom edge by 12px, like a sheet. */}
        <main className={`relative ${tallPanel ? 'h-[50dvh]' : 'h-[60dvh]'} min-h-0 w-full shrink-0 lg:h-auto lg:min-w-0 lg:flex-1 lg:shrink`}>
          <div
            id={BOARD_ID}
            tabIndex={0}
            role="application"
            aria-label="Chess board, use arrow keys to move the cursor, Enter to select"
            className="absolute inset-0 touch-none outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-focus"
            {...keyboard}
          >
            {board}
          </div>
          <PlayWordmark as={brand} />
          <PromotionPicker />
          {children}
        </main>
        <aside
          aria-label={panelLabel}
          className="glass atelier-scroll relative z-10 -mt-3 min-h-0 w-full flex-1 overflow-y-auto rounded-t-md border-t border-line-strong bg-surface shadow-lg lg:my-4 lg:mr-4 lg:mt-4 lg:w-[372px] lg:flex-none lg:rounded-md lg:border"
        >
          {panel}
        </aside>
      </div>
    </MotionConfig>
  )
}
