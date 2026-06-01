import { Navigate, useLocation } from 'react-router-dom'
import { LoadingState } from './ui/LoadingState'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center px-4">
        <LoadingState message="Checking session…" compact className="py-12" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    const fallback = user.role === 'user' ? '/user' : '/dashboard'
    return <Navigate to={fallback} replace />
  }

  return children
}
