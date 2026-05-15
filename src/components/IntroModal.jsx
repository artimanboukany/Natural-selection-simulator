import React, { useState, useEffect } from 'react'
import './IntroModal.css'

const PILLARS = [
  {
    numeral: 'I',
    accent: '#4f8ef7',
    title: 'Genes Are the Goal',
    text: 'Every organism alive today exists because its ancestors were better at one thing: copying their genes into the next generation. Not the strongest, not the smartest — the one that reproduced.',
  },
  {
    numeral: 'II',
    accent: '#c04848',
    title: 'Survival Is the Filter',
    text: 'The environment is ruthless. Predators, famine, cold, disease — each acts as a filter. Only organisms with the right traits survive long enough to pass their blueprint forward.',
  },
  {
    numeral: 'III',
    accent: '#1d9e75',
    title: 'Mutation Drives Change',
    text: 'Each reproduction introduces tiny random errors. Most are neutral or harmful. But occasionally one trait gives a tiny edge. Over thousands of generations, that edge becomes the species.',
  },
  {
    numeral: 'IV',
    accent: '#b89030',
    title: 'Selection Is Cumulative',
    text: 'Small advantages compound. A prey that is 5% faster survives slightly more, reproduces slightly more. Its offspring inherit that speed. Within 50 generations, fast genes dominate the population.',
  },
]

const EXPLORE = [
  { shape: 'circle', color: '#4f8ef7', label: 'Prey with 8 heritable color gene variants' },
  { shape: 'tri',    color: '#c04848', label: 'Predators that evolve hunting pressure' },
  { shape: 'star',   color: '#b89030', label: 'ATP food shaping foraging strategies' },
  { shape: 'bars',   color: '#1d9e75', label: 'Live graphs of every evolutionary force' },
]

function ShapeIcon({ shape, color }) {
  if (shape === 'circle') return <span className="si si-circle" style={{ background: color }} />
  if (shape === 'tri')    return <span className="si si-tri"    style={{ borderBottomColor: color }} />
  if (shape === 'star')   return <span className="si si-star"   style={{ color }} />
  if (shape === 'bars')   return (
    <span className="si si-bars">
      <span style={{ height: 6,  background: color }} />
      <span style={{ height: 10, background: color }} />
      <span style={{ height: 8,  background: color }} />
      <span style={{ height: 12, background: color }} />
    </span>
  )
  return null
}

export default function IntroModal({ onClose }) {
  const [visible, setVisible] = useState(false)
  const [pillar, setPillar]   = useState(0)

  useEffect(() => { const t = setTimeout(() => setVisible(true), 40); return () => clearTimeout(t) }, [])
  useEffect(() => { const t = setInterval(() => setPillar(p => (p + 1) % PILLARS.length), 3200); return () => clearInterval(t) }, [])

  const handleClose = () => { setVisible(false); setTimeout(onClose, 280) }

  return (
    <div className={`intro-backdrop ${visible ? 'shown' : ''}`} onClick={handleClose}>
      <div className="intro-modal" onClick={e => e.stopPropagation()}>
        <div className="intro-orbs">
          <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
        </div>

        {/* Header */}
        <div className="intro-header">
          <div className="intro-bases">
            {['A','T','G','C','T','A','G','C'].map((b, i) => (
              <span key={i} className="base-chip" style={{
                '--c': ['#3a6ec0','#9a2828','#146b50','#9a7800'][i % 4],
                '--i': i,
              }}>{b}</span>
            ))}
          </div>
          <h1 className="intro-title">Natural Selection</h1>
          <p className="intro-subtitle">A Computational Biology Simulator</p>
        </div>

        {/* Quote */}
        <div className="intro-concept">
          <blockquote className="intro-quote">
            "Organisms that are better suited to their environment survive and reproduce more successfully,
            passing their traits to offspring."
          </blockquote>
          <p className="intro-author">— Charles Darwin, <em>On the Origin of Species</em>, 1859</p>
        </div>

        {/* Pillars */}
        <div className="intro-pillars">
          {PILLARS.map((p, i) => (
            <div key={i} className={`intro-pillar ${i === pillar ? 'active' : ''}`} onClick={() => setPillar(i)}>
              <span className="pillar-num" style={{ color: p.accent, borderColor: p.accent + '55' }}>{p.numeral}</span>
              <div className="pillar-content">
                <strong>{p.title}</strong>
                <p>{p.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="intro-dots">
          {PILLARS.map((_, i) => (
            <span key={i} className={`intro-dot ${i === pillar ? 'active' : ''}`}
              style={i === pillar ? { background: PILLARS[i].accent } : {}}
              onClick={() => setPillar(i)} />
          ))}
        </div>

        {/* Explore */}
        <div className="intro-explore">
          <h3>What you will explore</h3>
          <div className="explore-grid">
            {EXPLORE.map((e, i) => (
              <div key={i} className="explore-item">
                <ShapeIcon shape={e.shape} color={e.color} />
                <span>{e.label}</span>
              </div>
            ))}
          </div>
        </div>

        <button className="intro-cta" onClick={handleClose}>Begin Simulation</button>
        <p className="intro-dismiss">or click anywhere outside</p>
      </div>
    </div>
  )
}
