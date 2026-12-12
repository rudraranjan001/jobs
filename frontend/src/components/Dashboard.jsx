import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { ArrowUpRight } from 'lucide-react'
import AppliedJobTable from './AppliedJobTable'

export default function Dashboard() {
  const user = useSelector(state => state.auth.user)
  const recruiter = user.role === 'recruiter'
  const actions = recruiter
    ? [['Manage companies', '/admin/companies'], ['Manage jobs and applicants', '/admin/jobs'], ['Post a job', '/admin/jobs/create']]
    : [['Find jobs', '/jobs'], ['Update profile and resume', '/profile']]

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">{recruiter ? 'Recruiter dashboard' : 'Job seeker dashboard'}</h1>
      <p className="mt-2 text-slate-600">Welcome, {user.fullname}.</p>
      <div className="my-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map(([label, to]) => <Link key={to} to={to} className="flex items-center justify-between gap-4 rounded-xl border bg-white p-5 font-semibold text-violet-800 hover:border-violet-400">{label}<ArrowUpRight size={18} /></Link>)}
      </div>
      {!recruiter && <section className="rounded-xl border p-4">
        <h2 className="mb-3 text-xl font-semibold">My applications</h2>
        <AppliedJobTable />
      </section>}
    </main>
  )
}
