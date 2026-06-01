import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './context/AuthContext'
import CalendlySettings from './pages/CalendlySettings'
import Cleanup from './pages/Cleanup'
import Contacts from './pages/Contacts'
import Dashboard from './pages/Dashboard'
import EmailLogs from './pages/EmailLogs'
import EmailSettings from './pages/EmailSettings'
import EmailTemplateBuilder from './pages/EmailTemplateBuilder'
import FileContacts from './pages/FileContacts'
import Login from './pages/Login'
import SendEmails from './pages/SendEmails'
import UploadExcel from './pages/UploadExcel'
import UploadedFiles from './pages/UploadedFiles'
import UserHome from './pages/UserHome'
import UserProfile from './pages/UserProfile'
import Users from './pages/Users'

/** Routes shared by admin, manager, and viewer (not legacy portal-only `user`). */
const WORKSPACE_ROLES = ['admin', 'manager', 'viewer']

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm font-medium text-slate-600">Loading…</p>
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (user.role === 'user') {
    return <Navigate to="/user" replace />
  }
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomeRedirect />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <UploadExcel />
                </ProtectedRoute>
              }
            />
            <Route
              path="/uploaded-files/:fileId/contacts"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <FileContacts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/uploaded-files"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <UploadedFiles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/contacts"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <Contacts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/templates"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <EmailTemplateBuilder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/send-emails"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <SendEmails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/email-logs"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <EmailLogs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/email-settings"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <EmailSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/calendly-settings"
              element={
                <ProtectedRoute roles={['admin', 'manager']}>
                  <CalendlySettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cleanup"
              element={
                <ProtectedRoute roles={WORKSPACE_ROLES}>
                  <Cleanup />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Users />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/users" element={<Navigate to="/users" replace />} />
            <Route
              path="/user"
              element={
                <ProtectedRoute roles={['user']}>
                  <UserHome />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute roles={['admin', 'manager', 'viewer', 'user']}>
                  <UserProfile />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
