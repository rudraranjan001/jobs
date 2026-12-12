import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUp, ArrowUpRight, MessageCircle, Minus, Sparkles, Trash2 } from 'lucide-react'
import axios from 'axios'
import { CHAT_API_END_POINT } from '@/utils/constant'

const api = axios.create({ baseURL: CHAT_API_END_POINT, withCredentials: true, timeout: 35000 })
const suggestions = [
  'Find jobs for my skills',
  'Show remote React jobs',
  'Check my applications',
  'Practice an interview',
]

function ChatWindow() {
  const user = useSelector(state => state.auth.user)
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState('')
  const [loading, setLoading] = useState(false)
  const [configured, setConfigured] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [confirmClear, setConfirmClear] = useState(false)
  const launcher = useRef(null)
  const input = useRef(null)
  const sending = useRef(false)
  const log = useRef(null)
  const reduceMotion = useReducedMotion()
  const { pathname } = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open || !user || sending.current) return
    const controller = new AbortController()
    setLoading(true)
    setError('')
    api.get('', { signal: controller.signal }).then(({ data }) => {
      setTurns(data.turns)
      setConfigured(data.configured)
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || 'Couldn’t connect to chat. Check your connection and try again.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [open, user, retry])

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [open, turns, pending, error, loading])

  function close() {
    setOpen(false)
    setConfirmClear(false)
    requestAnimationFrame(() => launcher.current?.focus())
  }

  async function send(message) {
    const question = message.trim()
    if (!question || sending.current || loading) return
    sending.current = true
    setDraft('')
    setPending(question)
    setError('')
    setConfirmClear(false)
    try {
      const { data } = await api.post('', { message: question })
      setTurns(previous => [...previous.slice(-11), data])
    } catch (err) {
      setError(err.response?.data?.message || 'The request failed. Please try again.')
      setDraft(question)
    } finally {
      sending.current = false
      setPending('')
      input.current?.focus()
    }
  }

  async function clearHistory() {
    setLoading(true)
    setConfirmClear(false)
    try {
      await api.delete('')
      setTurns([])
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Couldn’t clear the chat.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return (
    <button ref={launcher} type="button" aria-label="Open job assistant" onClick={() => setOpen(true)}
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#6331b5] px-4 py-3.5 text-sm font-semibold text-white shadow-lg hover:bg-[#51259b] sm:bottom-7 sm:right-7">
      <MessageCircle size={21} /><span className="hidden sm:inline">Ask JobPortal</span>
    </button>
  )

  return (
    <motion.section role="dialog" aria-label="Job assistant" onKeyDown={event => { if (event.key === 'Escape') close() }}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-3 right-3 z-40 flex h-[min(600px,calc(100dvh-24px))] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl border bg-white text-sm text-slate-900 shadow-2xl sm:bottom-6 sm:right-6 sm:max-h-[calc(100dvh-48px)]">
      <header className="flex items-center gap-3 bg-gradient-to-r from-[#52269a] to-[#7542d1] p-4 text-white">
        <span className="rounded-2xl bg-white/15 p-2.5"><Sparkles size={21} /></span>
        <div className="flex-1"><h2 className="font-semibold">Job assistant</h2><p className="text-xs text-violet-100">JobPortal · Gemini</p></div>
        {turns.length > 0 && <button disabled={loading || !!pending} onClick={() => setConfirmClear(!confirmClear)} aria-label="Clear history" className="rounded-lg p-2 hover:bg-white/15"><Trash2 size={17} /></button>}
        <button autoFocus={!user} onClick={close} aria-label="Minimize chat" className="rounded-lg p-2 hover:bg-white/15"><Minus size={20} /></button>
      </header>
      {confirmClear && <div className="flex justify-between gap-2 bg-violet-50 p-3">Delete saved chat?
        <button onClick={() => setConfirmClear(false)}>Cancel</button>
        <button onClick={clearHistory} className="font-semibold text-red-700">Delete</button>
      </div>}
      <div ref={log} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[#f8f8fc] p-4 [overflow-wrap:anywhere]">
        {!turns.length && !pending && !loading && <>
          <div className="pt-3"><h3 className="mb-2 text-xl font-semibold tracking-tight">What’s your next role?</h3>
            <p className="leading-6 text-slate-600">Tell me your skills, preferred location or target salary. I can also help with your resume and interview prep.</p>
          </div>
          {!user ? <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-[#6331b5] px-4 py-2 text-white">Log in to chat <ArrowUpRight size={16} /></Link>
            : configured && !error && <div className="flex flex-wrap gap-2">{suggestions.map(text =>
              <button key={text} onClick={() => send(text)} className="rounded-full border border-violet-200 bg-white px-3 py-2 text-left font-medium text-violet-800 hover:bg-violet-50">{text}</button>
            )}</div>}
        </>}
        {turns.map(({ question, answer }, index) => (
          <div key={index} className="space-y-3">
            <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#6331b5] px-4 py-2.5 text-white">{question}</p>
            <div className="space-y-2">
              <p className="w-fit whitespace-pre-wrap rounded-2xl rounded-bl-sm border bg-white px-4 py-3 leading-6">{answer.text}</p>
              {answer.jobs?.map(job => (
                <Link key={job._id} to={'/description/' + encodeURIComponent(job._id)} onClick={close}
                  className="block rounded-2xl border bg-white p-3.5 hover:border-violet-400">
                  <span className="flex justify-between gap-2 font-semibold text-violet-800">{job.title}<ArrowUpRight className="shrink-0" size={17} /></span>
                  <span className="mt-1 block text-slate-600">{job.company}{job.location && ' · ' + job.location}</span>
                  {job.status ? <span className="mt-2 block font-medium capitalize">{job.status}</span> : <>
                    <span className="my-2 block text-xs font-medium">{job.salary} LPA · {job.experienceLevel === 0 ? 'Fresher' : job.experienceLevel + ' yrs'} · {job.jobType}</span>
                    <span className="text-xs text-slate-500">{job.requirements?.join(' · ')}</span>
                  </>}
                </Link>
              ))}
              {answer.profile && <Link to="/profile" onClick={close} className="inline-block font-medium text-violet-800 underline">View profile</Link>}
            </div>
          </div>
        ))}
        {pending && <p className="ml-auto w-fit max-w-[88%] rounded-2xl bg-[#6331b5] px-4 py-2.5 text-white">{pending}</p>}
        {(pending || loading) && <p className="text-slate-500">{pending ? 'Thinking…' : 'Loading…'}</p>}
        {!configured && <p>Chat is awaiting Gemini setup. You can still <Link className="underline" to="/jobs">browse jobs</Link>.</p>}
        {error && <div role="alert" className="text-red-700">{error} <button className="underline" onClick={() => setRetry(value => value + 1)}>Reconnect</button></div>}
      </div>
      {user && configured && <form className="border-t p-3" onSubmit={event => { event.preventDefault(); send(draft) }}>
        <div className="flex items-center gap-2 rounded-2xl border px-2 py-1.5 focus-within:border-violet-500">
          <input ref={input} autoFocus aria-label="Message job assistant" placeholder="Ask about jobs or your career…" value={draft}
            onChange={event => setDraft(event.target.value)} maxLength={2000} readOnly={!!pending} className="min-w-0 flex-1 px-2 py-2 outline-none" />
          <button aria-label="Send message" disabled={!draft.trim() || !!pending || loading} className="rounded-xl bg-[#6331b5] p-2 text-white disabled:bg-slate-300"><ArrowUp size={19} /></button>
        </div>
        <p className="mt-2 text-center text-[11px] leading-4 text-slate-500">Gemini receives messages, saved skills and recent results. The last 12 exchanges are saved to your account.</p>
      </form>}
    </motion.section>
  )
}

export default function JobAssistant() {
  const user = useSelector(state => state.auth.user)
  const { pathname } = useLocation()
  if (user?.role === 'recruiter' || pathname.startsWith('/admin') || ['/login', '/signup'].includes(pathname)) return null
  return <ChatWindow key={user?._id || 'guest'} />
}
