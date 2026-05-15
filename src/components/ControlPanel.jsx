import React from 'react'
import './ControlPanel.css'

function SliderRow({ label, id, min, max, step, value, onChange, format }) {
  const display = format ? format(value) : value
  return (
    <div className="slider-row">
      <div className="slider-header">
        <label htmlFor={id}>{label}</label>
        <span className="slider-value">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
  )
}

function EventField({ label, value, onChange, placeholder }) {
  return (
    <div className="event-field">
      <label>{label}</label>
      <input
        type="number"
        min={0}
        value={value}
        placeholder={placeholder}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
  )
}

export default function ControlPanel({ config, setConfig, onRun, loading }) {
  const set = (key) => (val) => setConfig(c => ({ ...c, [key]: val }))
  const setEvent = (key) => (val) => setConfig(c => ({
    ...c, events: { ...c.events, [key]: val }
  }))

  const pct = v => `${Math.round(v * 100)}%`

  return (
    <div className="control-panel">
      <section>
        <h3>Population</h3>
        <SliderRow
          label="Generations"
          id="gen"
          min={10} max={500} step={10}
          value={config.generations}
          onChange={set('generations')}
        />
        <SliderRow
          label="ATP Food Count"
          id="atp"
          min={5} max={150} step={5}
          value={config.atp_count}
          onChange={set('atp_count')}
        />
        <SliderRow
          label="Predator Ratio"
          id="pred_ratio"
          min={0.01} max={0.5} step={0.01}
          value={config.predator_ratio}
          onChange={set('predator_ratio')}
          format={pct}
        />
        <SliderRow
          label="Max Predator Ratio"
          id="pred_ratio_cap"
          min={0.1} max={0.8} step={0.01}
          value={config.predator_ratio_cap}
          onChange={set('predator_ratio_cap')}
          format={pct}
        />
      </section>

      <div className="divider" />

      <section>
        <h3>Mechanics</h3>
        <SliderRow
          label="Kill Cap %"
          id="kill_cap"
          min={0.05} max={0.5} step={0.01}
          value={config.kill_cap_fraction}
          onChange={set('kill_cap_fraction')}
          format={pct}
        />
        <SliderRow
          label="Mutation Rate"
          id="mut"
          min={0} max={0.3} step={0.005}
          value={config.mutation_rate}
          onChange={set('mutation_rate')}
          format={v => `${(v * 100).toFixed(1)}%`}
        />
      </section>

      <div className="divider" />

      <section>
        <h3>Events (generation)</h3>
        <div className="event-grid">
          <EventField
            label="Plague"
            value={config.events.plague || ''}
            onChange={setEvent('plague')}
            placeholder="0 = off"
          />
          <EventField
            label="Cold Snap"
            value={config.events.cold_snap || ''}
            onChange={setEvent('cold_snap')}
            placeholder="0 = off"
          />
          <EventField
            label="Famine"
            value={config.events.famine || ''}
            onChange={setEvent('famine')}
            placeholder="0 = off"
          />
          <EventField
            label="Mutation Surge"
            value={config.events.mutation || ''}
            onChange={setEvent('mutation')}
            placeholder="0 = off"
          />
        </div>
      </section>

      <div className="divider" />

      <div className="run-section">
        <button
          className="btn-primary"
          onClick={onRun}
          disabled={loading}
        >
          {loading ? (
            <span className="btn-loading">
              <span className="btn-spinner" /> Running…
            </span>
          ) : '▶ Run Simulation'}
        </button>
      </div>

      <div className="legend">
        <div className="legend-item">
          <span className="legend-dot prey-dot" />
          <span>Prey</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot pred-dot" />
          <span>Predator</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot atp-dot" />
          <span>ATP Food</span>
        </div>
      </div>
    </div>
  )
}
