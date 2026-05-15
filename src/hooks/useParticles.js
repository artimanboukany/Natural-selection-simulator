import { useState, useCallback, useRef } from 'react'

export function useParticles(spatialData) {
  const [generation, setGeneration] = useState(0)
  const animFrameRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const getFrame = useCallback((gen) => {
    if (!spatialData || !spatialData[gen]) return null
    return spatialData[gen]
  }, [spatialData])

  const play = useCallback(() => {
    if (!spatialData) return
    const gens = Object.keys(spatialData).map(Number).sort((a, b) => a - b)
    let i = 0
    setIsPlaying(true)

    const step = () => {
      if (i >= gens.length) { setIsPlaying(false); return }
      setGeneration(gens[i])
      i++
      animFrameRef.current = setTimeout(step, 700)
    }
    step()
  }, [spatialData])

  const stop = useCallback(() => {
    clearTimeout(animFrameRef.current)
    setIsPlaying(false)
  }, [])

  return { generation, setGeneration, getFrame, play, stop, isPlaying }
}
