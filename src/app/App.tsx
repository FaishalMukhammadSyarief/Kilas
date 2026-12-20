import { lazy, useEffect } from 'react'
import { installSoundInteractions } from '../shared/sound/interactions'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Workspace } from './Workspace'
import { usePageTransition } from './usePageTransition'
import { CollectionProvider } from '../features/decks/CollectionProvider'
import { useCollection } from '../features/decks/collection'
import { Settings } from '../features/settings/Settings'
import { Today } from '../features/today/Today'
import { DeckPage } from '../features/decks/DeckPage'
import { StudySetup } from '../features/study/StudySetup'
import { StudyPlayer } from '../features/study/StudyPlayer'
import { Library } from '../features/library/Library'

const DesignLab = import.meta.env.DEV ? lazy(() => import('../features/design-lab/DesignLab')) : null

export function App() {
  useEffect(installSoundInteractions, [])
  return (
    <BrowserRouter>
      <CollectionProvider>
        <WorkspaceRoutes />
      </CollectionProvider>
    </BrowserRouter>
  )
}

function WorkspaceRoutes() {
  const { folders, addFolder } = useCollection()
  const page = usePageTransition()
  return (
    <Routes location={page}>
      <Route element={<Workspace folderPreview={{ folders, onAdd: addFolder }} />}>
        <Route index element={<Navigate to="/today" replace />} />
        {DesignLab && <Route path="design-lab" element={<DesignLab />} />}
        <Route path="today" element={<Today />} />
        <Route path="deck/:deckId" element={<DeckPage />} />
        <Route path="library">
          <Route index element={<Library />} />
          <Route path="favorites" element={<Navigate to="/library/bookmarks" replace />} />
          <Route path="bookmarks" element={<Library section="bookmarks" />} />
          <Route path="folders/:id" element={<Library section="folder" />} />
          <Route path="archive" element={<Library section="archive" />} />
        </Route>
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<h1>Page not found</h1>} />
      </Route>
      <Route path="study" element={<StudySetup />} />
      <Route path="study/:id" element={<StudyPlayer />} />
    </Routes>
  )
}
