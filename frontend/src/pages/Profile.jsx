import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/api'
import { useQueryClient } from '@tanstack/react-query'
import { User, Save, Loader2, CheckCircle } from 'lucide-react'

export default function Profile() {
  const { user, login, token } = useAuth()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    name:     user?.name    || '',
    email:    user?.email   || '',
    password: '',
    age:      user?.age     || '',
    gender:   user?.gender  || '',
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error,   setError]   = useState('')

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    if (form.password && form.password.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        name:     form.name,
        email:    form.email,
        // Only send password if the user actually typed one
        password: form.password || null,
        age:      form.age ? parseInt(form.age) : null,
        gender:   form.gender || null,
      }
      const { data } = await authAPI.update(payload)

      // Update auth context so Navbar/Sidebar reflect new name immediately
      login(token, data)

      // Invalidate any cached queries that depend on user data
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })

      setSuccess(true)
      setForm(f => ({ ...f, password: '' }))
    } catch (err) {
      setError(err.response?.data?.detail || 'Update failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your account information</p>
      </div>

      {/* Avatar card */}
      <div className="card flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold text-2xl">
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </div>
        <div>
          <p className="font-semibold text-slate-900">{user?.name}</p>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-brand-100 text-brand-700 rounded-full capitalize">
            {user?.role}
          </span>
        </div>
      </div>

      <div className="card">
        <h2 className="font-medium text-slate-900 mb-5 flex items-center gap-2">
          <User className="w-4 h-4 text-brand-500" />
          Edit Profile
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Profile updated successfully
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={set('name')}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={set('email')}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              New Password{' '}
              <span className="text-slate-400">(leave blank to keep current)</span>
            </label>
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="Min. 6 characters"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Age</label>
              <input
                type="number"
                min="1"
                max="120"
                value={form.age}
                onChange={set('age')}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Gender</label>
              <select
                value={form.gender}
                onChange={set('gender')}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}
