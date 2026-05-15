import React, { useEffect, useState } from 'react'
import './LoadingScreen.css'

const STEPS = [
  'Spawning initial population…',
  'Distributing ATP food sources…',
  'Introducing predators…',
  'Running natural selection…',
  'Computing trait inheritance…',
  'Applying mutation events…',
  'Tallying survivors…',
  'Building generation snapshots…',
  'Finalizing evolution data…',
]

export default function LoadingScreen({ visible }) {
  const [stepIdx, setStepIdx] = useState(0)
  const [dots, setDots] = useState('')

  useEffect(() => {
    if (!visible) { setStepIdx(0); return }
    const stepTimer = setInterval(() => {
      setStepIdx(i => (i + 1) % STEPS.length)
    }, 1400)
    const dotTimer = setInterval(() => {
      setDots(d => d.length >= 3 ? '' : d + '.')
    }, 400)
    return () => { clearInterval(stepTimer); clearInterval(dotTimer) }
  }, [visible])

  if (!visible) return null

  return (
    <div className="loading-screen">
      {/* Animated particle field */}
      <div className="particle-field">
        {Array.from({ length: 24 }).map((_, i) => (
          <div key={i} className="loading-particle" style={{
            '--delay': `${(i * 0.37) % 3}s`,
            '--x': `${(i * 37) % 100}%`,
            '--size': `${6 + (i % 5) * 3}px`,
            '--color': ['#4f8ef7','#1d9e75','#e24b4a','#e0a800','#9b59b6','#00bcd4'][i % 6],
            '--duration': `${2.5 + (i % 4) * 0.6}s`,
          }} />
        ))}
      </div>

      {/* DNA Helix */}
      <div className="dna-wrap">
        <div className="dna-helix">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="dna-rung" style={{ '--i': i }}>
              <span className="dna-node left" />
              <span className="dna-bar" />
              <span className="dna-node right" />
            </div>
          ))}
        </div>
      </div>

      {/* Text content */}
      <div className="loading-content">
        <h2 className="loading-title">Simulating Evolution</h2>
        <p className="loading-step">{STEPS[stepIdx]}{dots}</p>
        <div className="loading-bar-wrap">
          <div className="loading-bar-fill" />
        </div>
        <p className="loading-hint">
          Each generation, only those who survive and reproduce pass on their genes.
        </p>
      </div>
    </div>
  )
}
