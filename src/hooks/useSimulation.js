import { useState, useCallback } from 'react'
import axios from 'axios'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5001') + '/api/simulate'

export function useSimulation() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const run = useCallback(async (config) => {
    setLoading(true)
    setError(null)
    try {
      const res = await axios.post(API_URL, config, { timeout: 120000 })
      setData(res.data)
    } catch (err) {
      if (err.code === 'ERR_NETWORK' || err.code === 'ECONNREFUSED') {
        setError('Cannot connect to backend at localhost:5000. Start the Flask server first.')
      } else if (err.response) {
        setError(`Server error ${err.response.status}: ${err.response.data?.error || err.message}`)
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, error, run }
}
