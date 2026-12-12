import axios from 'axios'
import { useEffect, useState } from 'react'
import { APPLICATION_API_END_POINT } from '@/utils/constant'

export default function useGetAppliedJobs() {
  const [result, setResult] = useState({ jobs: [], loading: true, error: false })
  useEffect(() => {
    const controller = new AbortController()
    axios.get(APPLICATION_API_END_POINT + '/get', { withCredentials: true, signal: controller.signal })
      .then(({ data }) => setResult({ jobs: data.application, loading: false, error: false }))
      .catch(() => { if (!controller.signal.aborted) setResult({ jobs: [], loading: false, error: true }) })
    return () => controller.abort()
  }, [])
  return result
}
