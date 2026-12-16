import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Workspace } from './Workspace'
import type { SampleFolder } from './LibraryFolders'

const initialFolders: SampleFolder[] = [
  { id: 'semester-1', name: 'Semester 1', color: 'Amber' },
  { id: 'semester-2', name: 'Semester 2', color: 'Blue' },
]

const DesignLab = import.meta.env.DEV ? lazy(() => import('../features/design-lab/DesignLab')) : null

export function App() {
  const [folders, setFolders] = useState(import.meta.env.DEV ? initialFolders : [])

  const folderPreview = import.meta.env.DEV ? {
    folders,
    onAdd: (folder: SampleFolder) => setFolders(items => [...items, folder]),
  } : undefined

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Workspace folderPreview={folderPreview} />}>
          <Route index element={<Navigate to={DesignLab ? '/design-lab' : '/today'} replace />} />
          {DesignLab && (
            <Route path="design-lab" element={
              <Suspense fallback={<p role="status">Loading Design Lab…</p>}>
                <DesignLab />
              </Suspense>
            } />
          )}
          <Route path="today" element={<h1>Today</h1>} />
          <Route path="library">
            <Route index element={<h1>Library</h1>} />
            <Route path="favorites" element={<Navigate to="/library/bookmarks" replace />} />
            <Route path="bookmarks" element={<h1>Bookmarks</h1>} />
            {import.meta.env.DEV && folders.map(folder => (
              <Route key={folder.id} path={`folders/${folder.id}`} element={<h1>{folder.name}</h1>} />
            ))}
            {import.meta.env.DEV && <Route path="folders/:id" element={<Navigate to="/library" replace />} />}
            <Route path="archive" element={<h1>Archive</h1>} />
          </Route>
          <Route path="settings" element={<h1>Settings</h1>} />
          <Route path="*" element={<h1>Page not found</h1>} />
        </Route>
        {/* Future Study Player routes belong outside the workspace. */}
      </Routes>
    </BrowserRouter>
  )
}
