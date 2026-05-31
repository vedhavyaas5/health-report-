import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import UploadReport from './pages/UploadReport'
import Reports from './pages/Reports'
import ReportDetail from './pages/ReportDetail'
import Trends from './pages/Trends'
import Profile from './pages/Profile'
import AdminDashboard from './pages/AdminDashboard'

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login"    element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="upload"       element={<UploadReport />} />
        <Route path="reports"      element={<Reports />} />
        <Route path="reports/:id"  element={<ReportDetail />} />
        <Route path="trends"       element={<Trends />} />
        <Route path="profile"      element={<Profile />} />
        <Route path="admin"        element={<AdminDashboard />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
