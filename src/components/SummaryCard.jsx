import React from 'react'
import './SummaryCard.css'

const ERA_NAMES = {
  red: 'Crimson Age',
  blue: 'Azure Dawn',
  green: 'Verdant Epoch',
  yellow: 'Golden Era',
  purple: 'Violet Twilight',
  orange: 'Amber Period',
  cyan: 'Cerulean Age',
  white: 'Pale Reign',
}

function getDominantColor(colors) {
  if (!colors?.length) return null
  const last = colors[colors.length - 1]
  if (!last) return null
  const counts = {}
  Object.values(last).forEach(c => {
    const key = c?.toLowerCase()
    if (key) counts[key] = (counts[key] || 0) + 1
  })
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
  return top ? top[0] : null
}

function getEraName(color) {
  if (!color) return 'Unknown Era'
  for (const [k, v] of Object.entries(ERA_NAMES)) {
    if (color.includes(k)) return v
  }
  return 'Chromatic Age'
}

export default function SummaryCard({ data, config }) {
  if (!data) return null

  const gens = data.pop.length
  const finalPrey = data.pop[gens - 1] ?? 0
  const finalPred = data.pred_pop[gens - 1] ?? 0
  const gcd = (a, b) => b === 0 ? a : gcd(b, a % b)
  const d = gcd(finalPrey || 1, finalPred || 1)
  const ratio = `${Math.round(finalPrey / d)} : ${Math.round(finalPred / d)}`
  const totalKills = data.pred_kills?.reduce((a, b) => a + b, 0) ?? 0
  const totalImmig = data.immigration?.reduce((a, b) => a + b, 0) ?? 0

  const initSize = data.size?.[0] ?? 0
  const finalSize = data.size?.[gens - 1] ?? 0
  const sizeDelta = (finalSize - initSize).toFixed(2)

  const dominantColor = getDominantColor(data.colors)
  const eraName = getEraName(dominantColor)

  return (
    <div className="summary-card card">
      <h3>Summary</h3>
      <div className="summary-rows">
        <div className="summary-row">
          <span>Generations</span>
          <span className="sv">{gens}</span>
        </div>
        <div className="summary-row">
          <span>Final Prey</span>
          <span className="sv" style={{ color: 'var(--accent)' }}>{finalPrey}</span>
        </div>
        <div className="summary-row">
          <span>Final Pred</span>
          <span className="sv" style={{ color: 'var(--red)' }}>{finalPred}</span>
        </div>
        <div className="summary-row">
          <span>P/P Ratio</span>
          <span className="sv" style={{ color: 'var(--green)', fontSize: '13px' }}>{ratio}</span>
        </div>
        <div className="summary-row">
          <span>Total Kills</span>
          <span className="sv" style={{ color: 'var(--orange)' }}>{totalKills}</span>
        </div>
        <div className="summary-row">
          <span>Immigration</span>
          <span className="sv">{totalImmig}</span>
        </div>
        <div className="summary-row">
          <span>Size Δ</span>
          <span className="sv" style={{ color: sizeDelta > 0 ? 'var(--green)' : 'var(--red)' }}>
            {sizeDelta > 0 ? '+' : ''}{sizeDelta}
          </span>
        </div>
      </div>
      <div className="era-badge">
        <span className="era-dot" style={{ background: dominantColor || 'var(--accent)' }} />
        <span className="era-name">{eraName}</span>
      </div>
    </div>
  )
}
