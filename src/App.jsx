import React, { useState } from 'react'
import ControlPanel from './components/ControlPanel'
import WorldCanvas from './components/WorldCanvas'
import StatsPanel from './components/StatsPanel'
import GraphPanel from './components/GraphPanel'
import SummaryCard from './components/SummaryCard'
import ColorKey from './components/ColorKey'
import LoadingScreen from './components/LoadingScreen'
import IntroModal from './components/IntroModal'
import { useSimulation } from './hooks/useSimulation'
import { useParticles } from './hooks/useParticles'
import './App.css'

const DEFAULT_CONFIG = {
  generations: 100,
  atp_count: 40,
  predator_ratio: 0.15,
  predator_ratio_cap: 0.40,
  kill_cap_fraction: 0.25,
  mutation_rate: 0.05,
  events: { plague: 0, cold_snap: 0, famine: 0, mutation: 0 }
}

export default function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [showIntro, setShowIntro] = useState(() => !localStorage.getItem('gl-seen'))
  const { data, loading, error, run } = useSimulation()
  const { generation, setGeneration, getFrame, play, stop, isPlaying } = useParticles(data?.spatial)

  const maxGen = data ? data.pop.length - 1 : 0

  const handleCloseIntro = () => {
    localStorage.setItem('gl-seen', '1')
    setShowIntro(false)
  }

  return (
    <div className="app-layout">
      {showIntro && <IntroModal onClose={handleCloseIntro} />}
      <LoadingScreen visible={loading} />

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-mark">GL</span>
            <div>
              <div className="logo-text">Gene Lab</div>
              <div className="logo-sub">Natural Selection Simulator</div>
            </div>
          </div>
          <button className="intro-reopen" onClick={() => setShowIntro(true)} title="About this project">?</button>
        </div>

        <div className="sidebar-scroll">
          <ControlPanel config={config} setConfig={setConfig} onRun={() => run(config)} loading={loading} />
        </div>

        {/* Color key always visible at bottom of sidebar */}
        <div className="sidebar-key">
          <ColorKey />
        </div>
      </aside>

      {/* Main */}
      <main className="main-content">
        <div className="top-row">
          <div className="world-section card">
            <div className="world-header">
              <h2>Ecosystem View</h2>
              {data && (
                <button className="btn-secondary" onClick={isPlaying ? stop : play}>
                  {isPlaying ? '⏹ Stop' : '▶ Play'}
                </button>
              )}
            </div>
            <WorldCanvas frame={getFrame(generation)} />
            {data && (
              <div className="scrubber-row">
                <span className="scrubber-label">Gen {generation}</span>
                <input
                  type="range" min={0} max={maxGen} value={generation}
                  onChange={e => { stop(); setGeneration(Number(e.target.value)) }}
                  className="scrubber"
                />
                <span className="scrubber-label">{maxGen}</span>
              </div>
            )}
          </div>

          <div className="stats-section">
            <StatsPanel data={data} generation={generation} />
            {data && <SummaryCard data={data} config={config} />}
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <span className="error-icon">⚠</span> {error}
          </div>
        )}

        {data ? (
          <GraphPanel data={data} generation={generation} />
        ) : (
          <div className="empty-state">
            <div className="empty-icon">◉</div>
            <p>Configure parameters and click <strong>Run Simulation</strong> to start</p>
            <p className="empty-hint">Backend must be running: <code>python3 backend.py</code></p>
          </div>
        )}
      </main>
    </div>
  )
}
