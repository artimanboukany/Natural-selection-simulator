import React from 'react'
import './StatsPanel.css'

function StatCard({ label, value, color, unit }) {
  return (
    <div className="stat-card card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>
        {value ?? '—'}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
    </div>
  )
}

export default function StatsPanel({ data, generation }) {
  if (!data) {
    return (
      <div className="stats-panel">
        {['Prey', 'Predators', 'Generation', 'Kills', 'P/P Ratio'].map(l => (
          <StatCard key={l} label={l} value={null} />
        ))}
      </div>
    )
  }

  const g = Math.min(generation, data.pop.length - 1)
  const prey = data.pop[g] ?? 0
  const pred = data.pred_pop[g] ?? 0
  const kills = data.pred_kills?.[g] ?? 0
  const gcd = (a, b) => b === 0 ? a : gcd(b, a % b)
  const d = gcd(prey || 1, pred || 1)
  const ratio = `${Math.round(prey / d)} : ${Math.round(pred / d)}`

  return (
    <div className="stats-panel">
      <StatCard label="Prey" value={prey} color="var(--accent)" />
      <StatCard label="Predators" value={pred} color="var(--red)" />
      <StatCard label="Generation" value={g} color="var(--text)" />
      <StatCard label="Kills" value={kills} color="var(--orange)" />
      <StatCard label="Prey : Pred" value={ratio} color="var(--green)" />
    </div>
  )
}
