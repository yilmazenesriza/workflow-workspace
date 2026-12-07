import { useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import AuthPages, { ForgotPage, ResetPage } from './pages/AuthPages'
import DashboardPage from './pages/DashboardPage'
import SkillsPage from './pages/SkillsPage'
import TasksPage from './pages/TasksPage'
import JobsPage from './pages/JobsPage'
import DocumentsPage from './pages/DocumentsPage'
import ProjectsPage from './pages/ProjectsPage'
import NotesPage from './pages/NotesPage'
import SearchPage from './pages/SearchPage'

function Private({ children }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  if (!ready) return <div className="center-screen">Yükleniyor…</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return (
    <Layout open={open} setOpen={setOpen}>
      {children}
    </Layout>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPages mode="login" />} />
      <Route path="/register" element={<AuthPages mode="register" />} />
      <Route path="/forgot-password" element={<ForgotPage />} />
      <Route path="/reset-password" element={<ResetPage />} />
      <Route path="/" element={<Private><DashboardPage /></Private>} />
      <Route path="/skills" element={<Private><SkillsPage /></Private>} />
      <Route path="/tasks" element={<Private><TasksPage /></Private>} />
      <Route path="/jobs" element={<Private><JobsPage /></Private>} />
      <Route path="/documents" element={<Private><DocumentsPage /></Private>} />
      <Route path="/projects" element={<Private><ProjectsPage /></Private>} />
      <Route path="/notes" element={<Private><NotesPage /></Private>} />
      <Route path="/search" element={<Private><SearchPage /></Private>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
