import { Route, Switch } from 'wouter'
import { Announcer } from './ui/a11y/Announcer'
import { GameOverOverlay } from './ui/GameOverOverlay'
import { LazyScene } from './ui/LazyScene'
import { NotFound } from './ui/NotFound'
import { GamePanel } from './ui/panel/GamePanel'
import { Shell } from './ui/Shell'
import { AcademyHome } from './ui/academy/AcademyHome'
import { AcademyLayout } from './ui/academy/AcademyLayout'
import { LessonPage } from './ui/academy/LessonPage'
import { LessonPlayer } from './ui/academy/LessonPlayer'
import { useDocumentTitle } from './ui/useDocumentTitle'

function Play() {
  useDocumentTitle('Atelier Chess')
  return (
    <Shell board={<LazyScene />} panel={<GamePanel />} panelLabel="Game" brand="h1">
      <GameOverOverlay />
      <Announcer />
    </Shell>
  )
}

function Academy() {
  useDocumentTitle('Academy · Atelier Chess')
  return (
    <AcademyLayout>
      <AcademyHome />
    </AcademyLayout>
  )
}

export function App() {
  return (
    <Switch>
      <Route path="/" component={Play} />
      <Route path="/academy" component={Academy} />
      <Route path="/academy/:skillId">{(params) => <LessonPage skillId={params.skillId} />}</Route>
      <Route path="/academy/:skillId/learn">{(params) => <LessonPlayer key={params.skillId} skillId={params.skillId} />}</Route>
      <Route component={NotFound} />
    </Switch>
  )
}
