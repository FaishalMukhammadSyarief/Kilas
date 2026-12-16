import { BrowserRouter, Route, Routes } from 'react-router'
import styles from './App.module.css'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <main className={styles.foundation}>
              <h1 className={styles.title}>Flashy</h1>
              <p className={styles.status}>Project foundation is ready.</p>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
