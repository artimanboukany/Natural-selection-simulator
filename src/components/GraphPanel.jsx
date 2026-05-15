import React, { useMemo, useState } from 'react'
import Plot from 'react-plotly.js'
import './GraphPanel.css'

const GRAPH_INFO = {
  population: {
    title: 'Population Dynamics',
    text: 'Tracks prey (left axis, blue) and predators (right axis, red) over every generation. Watch for classic Lotka–Volterra oscillations — as prey grows, predators multiply; predator pressure crashes prey, then predators starve back down. Events appear as orange dotted lines.',
  },
  traits: {
    title: 'Trait Evolution',
    text: 'Shows the population-wide average of four heritable traits over time. Shaded bands show one standard deviation — wider bands mean more genetic diversity. A trait rising means organisms with high values survived and reproduced more. This is natural selection in action.',
  },
  deaths: {
    title: 'Death Causes',
    text: 'A stacked bar of what killed prey each generation. Predation (red) shows direct kills. Starvation (orange) occurs when ATP food is scarce. Old age (gray) is natural lifespan. Climate (blue) spikes on plague or cold snap events. Dominance of any cause reveals evolutionary pressure.',
  },
  phase: {
    title: 'Phase Portrait',
    text: 'Plots prey vs predator counts as a trajectory through state-space — each dot is one generation. Clockwise spirals are the hallmark of predator-prey co-evolution. If the spiral tightens to a fixed point, the ecosystem reached stable equilibrium. The orange marker shows the current generation.',
  },
  diet: {
    title: 'Predator Diet',
    text: 'Compares how predators obtain energy: directly killing prey (red) vs scavenging ATP food (gold). A high ATP ratio means predators are foraging rather than hunting — often seen when prey populations crash. This balance affects prey evolutionary pressure for speed vs. foraging traits.',
  },
}

function GraphCard({ id, children }) {
  const [open, setOpen] = useState(false)
  const info = GRAPH_INFO[id]
  return (
    <div className="graph-card">
      <div className="graph-card-header">
        <span className="graph-card-title">{info.title}</span>
        <button className="graph-info-btn" onClick={() => setOpen(o => !o)} title="What is this?">?</button>
      </div>
      {open && (
        <div className="graph-info-popover">
          <button className="info-close" onClick={() => setOpen(false)}>✕</button>
          <h4>{info.title}</h4>
          <p>{info.text}</p>
        </div>
      )}
      <div className="graph-plot-area">{children}</div>
    </div>
  )
}

const LAYOUT_BASE = {
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'rgba(10,13,20,0.6)',
  font: { color: '#e2e8f0', family: 'Inter, system-ui, sans-serif', size: 10 },
  margin: { l: 44, r: 14, t: 4, b: 36 },
  xaxis: { gridcolor: '#1e2436', linecolor: '#1e2436', tickcolor: '#1e2436', zerolinecolor: '#1e2436' },
  yaxis: { gridcolor: '#1e2436', linecolor: '#1e2436', tickcolor: '#1e2436', zerolinecolor: '#1e2436' },
  legend: { bgcolor: 'rgba(17,21,32,0.85)', bordercolor: '#1e2436', borderwidth: 1, font: { size: 9 }, x: 0, y: 1, xanchor: 'left', yanchor: 'top' },
  autosize: true,
}

const PLOTLY_CFG = { displayModeBar: false, responsive: true }

function eventShapes(event_list) {
  if (!event_list?.length) return []
  return event_list.map(ev => ({
    type: 'line', x0: ev.generation, x1: ev.generation,
    y0: 0, y1: 1, yref: 'paper',
    line: { color: '#e07820', width: 1, dash: 'dot' },
  }))
}

function eventAnnotations(event_list) {
  if (!event_list?.length) return []
  return event_list.map(ev => ({
    x: ev.generation, y: 1, yref: 'paper',
    text: ev.name, showarrow: false,
    font: { size: 8, color: '#e07820' },
    xanchor: 'left', bgcolor: 'rgba(17,21,32,0.75)', borderpad: 2,
  }))
}

function shadedBand(x, mean, std, color, name) {
  const upper = mean.map((v, i) => v + (std?.[i] || 0))
  const lower = mean.map((v, i) => v - (std?.[i] || 0))
  return {
    x: [...x, ...x.slice().reverse()],
    y: [...upper, ...lower.slice().reverse()],
    fill: 'toself',
    fillcolor: color.replace('rgb(', 'rgba(').replace(')', ',0.15)'),
    line: { color: 'transparent' },
    hoverinfo: 'skip', showlegend: false, name: name + ' band',
  }
}

export default function GraphPanel({ data, generation }) {
  const gens = useMemo(() => data.pop.map((_, i) => i), [data])
  const shapes = useMemo(() => eventShapes(data.event_list), [data])
  const annots = useMemo(() => eventAnnotations(data.event_list), [data])

  // ── Population Dynamics ─────────────────────────────────────────────────
  const popTraces = useMemo(() => [
    {
      x: gens, y: data.pop,
      name: 'Prey', type: 'scatter', mode: 'lines',
      line: { color: '#4f8ef7', width: 2 },
      fill: 'tozeroy', fillcolor: 'rgba(79,142,247,0.06)',
    },
    {
      x: gens, y: data.pred_pop,
      name: 'Predators', type: 'scatter', mode: 'lines',
      line: { color: '#e24b4a', width: 2 }, yaxis: 'y2',
    },
    {
      x: [generation], y: [data.pop[generation] ?? 0],
      mode: 'markers', showlegend: false,
      marker: { color: '#fff', size: 7, line: { color: '#4f8ef7', width: 2 } },
    },
  ], [gens, data, generation])

  const popLayout = useMemo(() => ({
    ...LAYOUT_BASE,
    xaxis: { ...LAYOUT_BASE.xaxis, title: { text: 'Generation', font: { size: 9 } } },
    yaxis: { ...LAYOUT_BASE.yaxis, title: { text: 'Prey', font: { color: '#4f8ef7', size: 9 } } },
    yaxis2: {
      title: { text: 'Predators', font: { color: '#e24b4a', size: 9 } },
      tickfont: { color: '#e24b4a' },
      overlaying: 'y', side: 'right', gridcolor: 'transparent',
    },
    shapes, annotations: annots,
  }), [shapes, annots, generation])

  // ── Trait Evolution ─────────────────────────────────────────────────────
  const traitDefs = [
    { key: 'size',  label: 'Size',  color: 'rgb(79,142,247)',  stdKey: 'std_size'  },
    { key: 'speed', label: 'Speed', color: 'rgb(29,158,117)',  stdKey: 'std_speed' },
    { key: 'iq',    label: 'IQ',    color: 'rgb(224,168,0)',   stdKey: 'std_iq'    },
    { key: 'eq',    label: 'EQ',    color: 'rgb(224,120,32)',  stdKey: 'std_eq'    },
  ]

  const traitTraces = useMemo(() => {
    const traces = []
    traitDefs.forEach(({ key, label, color, stdKey }) => {
      const mean = data[key] || []
      if (!mean.length) return
      const std = data[stdKey] || []
      traces.push(shadedBand(gens, mean, std, color, label))
      traces.push({ x: gens, y: mean, name: label, line: { color, width: 2 }, type: 'scatter', mode: 'lines' })
    })
    return traces
  }, [gens, data])

  const traitLayout = useMemo(() => ({
    ...LAYOUT_BASE,
    xaxis: { ...LAYOUT_BASE.xaxis, title: { text: 'Generation', font: { size: 9 } } },
    yaxis: { ...LAYOUT_BASE.yaxis, title: { text: 'Trait Value', font: { size: 9 } } },
    shapes, annotations: annots,
  }), [shapes, annots])

  // ── Death Causes ────────────────────────────────────────────────────────
  // Ensure arrays exist and have values — fill with 0 if missing
  const deathTraces = useMemo(() => {
    const n = gens.length
    const fill = (arr) => arr?.length ? arr : Array(n).fill(0)
    return [
      { x: gens, y: fill(data.d_pred),  name: 'Predation',  type: 'bar', marker: { color: '#e24b4a' } },
      { x: gens, y: fill(data.d_starv), name: 'Starvation', type: 'bar', marker: { color: '#e07820' } },
      { x: gens, y: fill(data.d_age),   name: 'Old Age',    type: 'bar', marker: { color: '#8892a4' } },
      { x: gens, y: fill(data.d_clim),  name: 'Climate',    type: 'bar', marker: { color: '#4f8ef7' } },
    ]
  }, [gens, data])

  const deathLayout = useMemo(() => ({
    ...LAYOUT_BASE,
    barmode: 'stack',
    xaxis: { ...LAYOUT_BASE.xaxis, title: { text: 'Generation', font: { size: 9 } } },
    yaxis: { ...LAYOUT_BASE.yaxis, title: { text: 'Deaths', font: { size: 9 } } },
    shapes, annotations: annots,
  }), [shapes, annots])

  // ── Phase Portrait ──────────────────────────────────────────────────────
  const phaseTraces = useMemo(() => {
    const n = Math.min(data.pop.length, data.pred_pop.length)
    if (!n) return []
    const colors = gens.slice(0, n)
    return [
      {
        x: data.pop.slice(0, n), y: data.pred_pop.slice(0, n),
        mode: 'markers+lines', type: 'scatter', name: 'Trajectory',
        marker: {
          color: colors, colorscale: [[0,'#1e2436'],[0.5,'#4f8ef7'],[1,'#1d9e75']],
          size: 5, showscale: true,
          colorbar: { title: 'Gen', thickness: 8, len: 0.6, tickfont: { size: 8 } },
        },
        line: { color: 'rgba(79,142,247,0.25)', width: 1 },
      },
      {
        x: [data.pop[generation] ?? 0], y: [data.pred_pop[generation] ?? 0],
        mode: 'markers', name: 'Now', showlegend: false,
        marker: { color: '#e07820', size: 11, symbol: 'circle', line: { color: '#fff', width: 1.5 } },
      },
    ]
  }, [data, gens, generation])

  const phaseLayout = useMemo(() => ({
    ...LAYOUT_BASE,
    margin: { ...LAYOUT_BASE.margin, r: 64 },
    xaxis: { ...LAYOUT_BASE.xaxis, title: { text: 'Prey', font: { size: 9 } } },
    yaxis: { ...LAYOUT_BASE.yaxis, title: { text: 'Predators', font: { size: 9 } } },
  }), [])

  // ── Predator Diet ───────────────────────────────────────────────────────
  const dietTraces = useMemo(() => [
    {
      x: gens, y: data.pred_kills || [],
      name: 'Prey Killed', type: 'scatter', mode: 'lines',
      line: { color: '#e24b4a', width: 2 },
      fill: 'tozeroy', fillcolor: 'rgba(226,75,74,0.08)',
    },
    {
      x: gens, y: data.pred_atp_eaten || [],
      name: 'ATP Eaten', type: 'scatter', mode: 'lines',
      line: { color: '#e0a800', width: 2 },
      fill: 'tozeroy', fillcolor: 'rgba(224,168,0,0.08)',
    },
  ], [gens, data])

  const dietLayout = useMemo(() => ({
    ...LAYOUT_BASE,
    xaxis: { ...LAYOUT_BASE.xaxis, title: { text: 'Generation', font: { size: 9 } } },
    yaxis: { ...LAYOUT_BASE.yaxis, title: { text: 'Count', font: { size: 9 } } },
    shapes, annotations: annots,
  }), [shapes, annots])

  return (
    <div className="graph-panel">
      <GraphCard id="population">
        <Plot data={popTraces}   layout={popLayout}   config={PLOTLY_CFG} style={{ width:'100%', height:'100%' }} useResizeHandler />
      </GraphCard>
      <GraphCard id="traits">
        <Plot data={traitTraces} layout={traitLayout} config={PLOTLY_CFG} style={{ width:'100%', height:'100%' }} useResizeHandler />
      </GraphCard>
      <GraphCard id="deaths">
        <Plot data={deathTraces} layout={deathLayout} config={PLOTLY_CFG} style={{ width:'100%', height:'100%' }} useResizeHandler />
      </GraphCard>
      <GraphCard id="phase">
        <Plot data={phaseTraces} layout={phaseLayout} config={PLOTLY_CFG} style={{ width:'100%', height:'100%' }} useResizeHandler />
      </GraphCard>
      <GraphCard id="diet">
        <Plot data={dietTraces}  layout={dietLayout}  config={PLOTLY_CFG} style={{ width:'100%', height:'100%' }} useResizeHandler />
      </GraphCard>
    </div>
  )
}
