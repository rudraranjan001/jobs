import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import axios from 'axios'
import { toast } from 'sonner'
import { USER_API_END_POINT } from '@/utils/constant'
import { setUser } from '@/redux/authSlice'

export default function Navbar() {
  const user = useSelector(state => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const workLinks = user?.role === 'recruiter'
    ? [['Companies', '/admin/companies'], ['Jobs', '/admin/jobs']]
    : [['Jobs', '/jobs'], ['Browse', '/browse']]
  const links = [['Home', '/'], ...workLinks, ['Dashboard', '/dashboard'], ['Profile', '/profile']]

  async function logout() {
    try {
      await axios.get(USER_API_END_POINT + '/logout', { withCredentials: true })
      dispatch(setUser(null))
      navigate('/', { replace: true })
    } catch {
      toast.error('Could not log out. Please try again.')
    }
  }

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
        <Link to="/" aria-label="JobPortal home" className="text-2xl font-bold">Job<span className="text-[#F83002]">Portal</span></Link>
        <nav aria-label="Main navigation" className="order-last flex w-full flex-wrap gap-x-1 sm:order-none sm:w-auto">
          {links.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'}
            className={({isActive}) => 'rounded-lg px-2 py-2 text-sm font-medium hover:bg-violet-50 sm:px-3 ' +
              (isActive ? 'bg-violet-50 text-violet-800' : 'text-slate-700')}>{label}</NavLink>)}
        </nav>
        <div className="flex items-center gap-3 text-sm font-medium">
          {user ? <button onClick={logout} className="rounded-lg border px-3 py-2">Log out</button> : <>
            <Link to="/login">Login</Link><Link to="/signup" className="rounded-lg bg-[#6331b5] px-3 py-2 text-white">Signup</Link>
          </>}
        </div>
      </div>
    </header>
  )
}
