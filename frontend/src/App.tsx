import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components'
import { LangProvider } from './lib/i18n'
import AlertPage from './pages/Alert'
import Demo from './pages/Demo'
import Fields from './pages/Fields'
import Landing from './pages/Landing'
import MorningPage from './pages/Morning'
import Register from './pages/Register'

export default function App() {
  return (
    <LangProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Fields />} />
            <Route path="register" element={<Register />} />
            <Route path="field/:id" element={<AlertPage />} />
            <Route path="field/:id/morning" element={<MorningPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </LangProvider>
  )
}
