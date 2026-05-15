import React, { useEffect, useRef, useCallback } from 'react'
import * as PIXI from 'pixi.js'
import './WorldCanvas.css'

const WORLD    = 100
const PREY_POOL = 200
const PRED_POOL = 50
const LERP      = 0.08   // smoother drift — ~14 frames to close 70% of gap

function hexColor(hex) {
  if (!hex) return 0x5a8fd0
  const n = parseInt(hex.replace('#', ''), 16)
  return isNaN(n) ? 0x5a8fd0 : n
}

function rng(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

// ── Environment drawing ──────────────────────────────────────────────────
function drawEnvironment(g, W, H) {
  const r = rng(7)

  // 1. Base ground — dark warm earth
  g.beginFill(0x0e1409); g.drawRect(0, 0, W, H); g.endFill()

  // 2. Large biome zones: meadow clearing in the center-ish
  g.beginFill(0x162b10, 0.55)
  g.drawEllipse(W * 0.48, H * 0.52, W * 0.38, H * 0.32)
  g.endFill()

  // 3. Dense undergrowth around the edges (dark green masses)
  const edgePatches = [
    { cx: 0.08, cy: 0.12, rx: 0.22, ry: 0.18 },
    { cx: 0.92, cy: 0.1,  rx: 0.20, ry: 0.16 },
    { cx: 0.05, cy: 0.88, rx: 0.24, ry: 0.20 },
    { cx: 0.95, cy: 0.9,  rx: 0.22, ry: 0.18 },
    { cx: 0.5,  cy: 0.04, rx: 0.30, ry: 0.12 },
    { cx: 0.5,  cy: 0.97, rx: 0.32, ry: 0.10 },
  ]
  edgePatches.forEach(p => {
    g.beginFill(0x0a1508, 0.72)
    g.drawEllipse(p.cx * W, p.cy * H, p.rx * W, p.ry * H)
    g.endFill()
    g.beginFill(0x0e1e0a, 0.35)
    g.drawEllipse(p.cx * W + 5, p.cy * H + 4, p.rx * W * 0.65, p.ry * H * 0.65)
    g.endFill()
  })

  // 4. A winding river / stream across the map
  // Draw as a series of connected thick circles to fake a bezier path
  const streamPoints = [
    { x: 0.18, y: 0.0  },
    { x: 0.22, y: 0.15 },
    { x: 0.15, y: 0.30 },
    { x: 0.25, y: 0.48 },
    { x: 0.35, y: 0.60 },
    { x: 0.30, y: 0.75 },
    { x: 0.20, y: 0.88 },
    { x: 0.24, y: 1.0  },
  ]
  // Stream bed (dark blue-grey)
  for (let i = 0; i < streamPoints.length - 1; i++) {
    const a = streamPoints[i], b = streamPoints[i + 1]
    const steps = 12
    for (let t = 0; t <= steps; t++) {
      const f = t / steps
      const x = (a.x + (b.x - a.x) * f) * W
      const y = (a.y + (b.y - a.y) * f) * H
      g.beginFill(0x071e30, 0.82)
      g.drawCircle(x, y, W * 0.038)
      g.endFill()
    }
  }
  // Stream highlight
  for (let i = 0; i < streamPoints.length - 1; i++) {
    const a = streamPoints[i], b = streamPoints[i + 1]
    const steps = 10
    for (let t = 0; t <= steps; t++) {
      const f = t / steps
      const x = (a.x + (b.x - a.x) * f) * W + W * 0.008
      const y = (a.y + (b.y - a.y) * f) * H + H * 0.005
      g.beginFill(0x0d3a58, 0.25)
      g.drawCircle(x, y, W * 0.022)
      g.endFill()
    }
  }

  // 5. Sandy/bare patches (dirt clearings)
  const dirtPatches = [
    { cx: 0.62, cy: 0.28, rx: 0.10, ry: 0.07 },
    { cx: 0.75, cy: 0.65, rx: 0.09, ry: 0.06 },
    { cx: 0.42, cy: 0.78, rx: 0.07, ry: 0.05 },
  ]
  dirtPatches.forEach(p => {
    g.beginFill(0x1c1608, 0.50)
    g.drawEllipse(p.cx * W, p.cy * H, p.rx * W, p.ry * H)
    g.endFill()
  })

  // 6. Tree canopies — top-down silhouettes
  // Each tree: a darker outer ring + slightly lighter inner blob + tiny trunk dot
  const trees = [
    { x: 0.82, y: 0.18, s: 0.055 }, { x: 0.88, y: 0.30, s: 0.048 },
    { x: 0.78, y: 0.38, s: 0.042 }, { x: 0.12, y: 0.55, s: 0.052 },
    { x: 0.08, y: 0.68, s: 0.046 }, { x: 0.16, y: 0.42, s: 0.040 },
    { x: 0.65, y: 0.82, s: 0.044 }, { x: 0.55, y: 0.90, s: 0.038 },
    { x: 0.72, y: 0.06, s: 0.050 }, { x: 0.60, y: 0.12, s: 0.043 },
    { x: 0.38, y: 0.08, s: 0.046 }, { x: 0.88, y: 0.78, s: 0.044 },
    { x: 0.94, y: 0.55, s: 0.050 }, { x: 0.70, y: 0.50, s: 0.036 },
  ]
  trees.forEach(t => {
    const cx = t.x * W, cy = t.y * H, rs = t.s * Math.min(W, H)
    // Canopy shadow
    g.beginFill(0x060d04, 0.60); g.drawCircle(cx + rs * 0.15, cy + rs * 0.15, rs * 1.05); g.endFill()
    // Canopy outer
    g.beginFill(0x0c1e08, 0.85); g.drawCircle(cx, cy, rs); g.endFill()
    // Canopy inner (lighter centre)
    g.beginFill(0x142e0e, 0.55); g.drawCircle(cx - rs * 0.1, cy - rs * 0.1, rs * 0.58); g.endFill()
    // Trunk dot
    g.beginFill(0x0a0a06, 0.80); g.drawCircle(cx, cy, rs * 0.14); g.endFill()
  })

  // 7. Rock clusters
  const rocks = [
    { x: 0.52, y: 0.35 }, { x: 0.55, y: 0.37 }, { x: 0.50, y: 0.38 },
    { x: 0.68, y: 0.58 }, { x: 0.71, y: 0.56 },
    { x: 0.33, y: 0.68 }, { x: 0.36, y: 0.70 },
    { x: 0.80, y: 0.85 }, { x: 0.83, y: 0.87 },
  ]
  rocks.forEach(rock => {
    const rx = rock.x * W, ry = rock.y * H
    const rs = (3.5 + r() * 4) * (W / 440)
    g.beginFill(0x18181e, 0.75); g.drawEllipse(rx, ry, rs * 1.6, rs); g.endFill()
    g.beginFill(0x242430, 0.30); g.drawEllipse(rx - rs * 0.2, ry - rs * 0.2, rs * 0.7, rs * 0.45); g.endFill()
  })

  // 8. Grass texture dots (ground detail)
  for (let i = 0; i < 80; i++) {
    const gx = r() * W, gy = r() * H
    const gs = 0.8 + r() * 1.6
    g.beginFill(0x162010, 0.25 + r() * 0.2)
    g.drawCircle(gx, gy, gs); g.endFill()
  }

  // 9. Vignette — darken all four edges
  const vstr = 0.45, vw = W * 0.14, vh = H * 0.14
  g.beginFill(0x000000, vstr); g.drawRect(0, 0, vw, H); g.endFill()
  g.beginFill(0x000000, vstr); g.drawRect(W - vw, 0, vw, H); g.endFill()
  g.beginFill(0x000000, vstr); g.drawRect(0, 0, W, vh); g.endFill()
  g.beginFill(0x000000, vstr); g.drawRect(0, H - vh, W, vh); g.endFill()
}

// ── Shape drawing (called once per pool slot, then just move container) ──
function drawPreyShape(gfx, r, color) {
  gfx.clear()
  gfx.beginFill(0x000000, 0.18); gfx.drawEllipse(1.5, r * 0.62, r * 0.8, r * 0.28); gfx.endFill()
  gfx.beginFill(color, 0.07);    gfx.drawCircle(0, 0, r * 2.1);  gfx.endFill()
  gfx.beginFill(color, 0.86);    gfx.drawCircle(0, 0, r);        gfx.endFill()
  gfx.beginFill(0xffffff, 0.20); gfx.drawCircle(-r * 0.28, -r * 0.30, r * 0.28); gfx.endFill()
}

function drawPredShape(gfx, r) {
  gfx.clear()
  gfx.beginFill(0x000000, 0.20); gfx.drawEllipse(2, r * 0.72, r * 0.7, r * 0.26); gfx.endFill()
  gfx.beginFill(0xb02020, 0.07); gfx.drawCircle(0, 0, r * 1.9); gfx.endFill()
  // Dark outline triangle
  gfx.beginFill(0x601010, 0.88)
  gfx.moveTo(0, -r * 1.07); gfx.lineTo(r * 0.92, r * 0.53); gfx.lineTo(-r * 0.92, r * 0.53); gfx.closePath(); gfx.endFill()
  // Main body
  gfx.beginFill(0xc03838, 0.90)
  gfx.moveTo(0, -r); gfx.lineTo(r * 0.866, r * 0.5); gfx.lineTo(-r * 0.866, r * 0.5); gfx.closePath(); gfx.endFill()
  gfx.beginFill(0xffffff, 0.16); gfx.drawCircle(-r * 0.14, -r * 0.38, r * 0.20); gfx.endFill()
}

function drawStar(g, cx, cy, pts, outerR, innerR) {
  const step = Math.PI / pts
  for (let i = 0; i < pts * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR
    const a = i * step - Math.PI / 2
    const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y)
  }
  g.closePath()
}

export default function WorldCanvas({ frame }) {
  const containerRef = useRef(null)
  const appRef       = useRef(null)
  const layersRef    = useRef({})
  const preyPoolRef  = useRef([])
  const predPoolRef  = useRef([])
  const tickRef      = useRef(0)

  const initPixi = useCallback(() => {
    if (!containerRef.current) return
    const el = containerRef.current
    const W = el.clientWidth  || 500
    const H = el.clientHeight || 320

    const app = new PIXI.Application({
      width: W, height: H,
      backgroundColor: 0x0e1409,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    })
    el.innerHTML = ''
    el.appendChild(app.view)
    appRef.current = app

    const envLayer  = new PIXI.Container()
    const waterAnim = new PIXI.Container()
    const huntLayer = new PIXI.Container()
    const atpLayer  = new PIXI.Container()
    const preyLayer = new PIXI.Container()
    const predLayer = new PIXI.Container()
    app.stage.addChild(envLayer, waterAnim, huntLayer, atpLayer, preyLayer, predLayer)
    layersRef.current = { huntLayer, atpLayer, preyLayer, predLayer, waterAnim }

    // Draw static environment
    const envG = new PIXI.Graphics()
    drawEnvironment(envG, W, H)
    envLayer.addChild(envG)

    // Animated stream shimmer (follows the stream path roughly)
    const streamG = new PIXI.Graphics()
    waterAnim.addChild(streamG)
    const streamPoints = [
      { x: 0.18, y: 0.0 }, { x: 0.22, y: 0.15 }, { x: 0.15, y: 0.30 },
      { x: 0.25, y: 0.48 }, { x: 0.35, y: 0.60 }, { x: 0.30, y: 0.75 },
      { x: 0.20, y: 0.88 }, { x: 0.24, y: 1.0 },
    ]

    // Prey pool
    const preyPool = []
    for (let i = 0; i < PREY_POOL; i++) {
      const c = new PIXI.Container()
      const gfx = new PIXI.Graphics()
      c.addChild(gfx); c.visible = false; preyLayer.addChild(c)
      preyPool.push({ container: c, gfx, vx: 0, vy: 0, tx: 0, ty: 0, active: false, color: null, r: 0 })
    }
    preyPoolRef.current = preyPool

    // Predator pool
    const predPool = []
    for (let i = 0; i < PRED_POOL; i++) {
      const c = new PIXI.Container()
      const gfx = new PIXI.Graphics()
      c.addChild(gfx); c.visible = false; predLayer.addChild(c)
      predPool.push({ container: c, gfx, vx: 0, vy: 0, tx: 0, ty: 0, active: false, r: 0 })
    }
    predPoolRef.current = predPool

    // Ticker: lerp positions + gentle stream shimmer
    app.ticker.add(() => {
      tickRef.current += 0.016

      for (const p of preyPool) {
        if (!p.active) { p.container.visible = false; continue }
        p.container.visible = true
        p.vx += (p.tx - p.vx) * LERP
        p.vy += (p.ty - p.vy) * LERP
        p.container.x = p.vx
        p.container.y = p.vy
      }

      for (const p of predPool) {
        if (!p.active) { p.container.visible = false; continue }
        p.container.visible = true
        p.vx += (p.tx - p.vx) * LERP
        p.vy += (p.ty - p.vy) * LERP
        p.container.x = p.vx
        p.container.y = p.vy
      }

      // Gentle stream shimmer — ripple effect on a few points along stream
      streamG.clear()
      for (let i = 1; i < streamPoints.length - 1; i++) {
        const sp = streamPoints[i]
        const pulse = Math.sin(tickRef.current * 0.8 + i * 0.9) * 0.018 + 0.038
        streamG.beginFill(0x1a5880, pulse)
        streamG.drawEllipse(sp.x * W, sp.y * H, W * 0.025, H * 0.018)
        streamG.endFill()
      }
    })
  }, [])

  useEffect(() => {
    initPixi()
    return () => { appRef.current?.ticker?.stop(); appRef.current?.destroy(true) }
  }, [initPixi])

  useEffect(() => {
    const app = appRef.current
    const layers = layersRef.current
    if (!app || !layers.atpLayer) return

    const dpr = window.devicePixelRatio || 1
    const W = app.renderer.width  / dpr
    const H = app.renderer.height / dpr
    const px = v => (v / WORLD) * W
    const py = v => (v / WORLD) * H

    // Prey
    const preyPool = preyPoolRef.current
    const preyData = frame?.prey || []
    preyData.forEach((p, i) => {
      if (i >= PREY_POOL) return
      const slot = preyPool[i]
      const r    = Math.max(3, Math.min(8, (p.size || 1) * 3.5))
      const col  = hexColor(p.color)
      if (!slot.active) { slot.vx = px(p.x); slot.vy = py(p.y) }
      slot.tx = px(p.x); slot.ty = py(p.y); slot.active = true
      if (col !== slot.color || Math.abs(r - slot.r) > 0.4) {
        drawPreyShape(slot.gfx, r, col); slot.color = col; slot.r = r
      }
    })
    for (let i = preyData.length; i < PREY_POOL; i++) preyPoolRef.current[i].active = false

    // Predators
    const predPool = predPoolRef.current
    const predData = frame?.predators || []
    predData.forEach((p, i) => {
      if (i >= PRED_POOL) return
      const slot = predPool[i]
      const r    = Math.max(5, Math.min(12, (p.size || 1) * 4.5))
      if (!slot.active) { slot.vx = px(p.x); slot.vy = py(p.y) }
      slot.tx = px(p.x); slot.ty = py(p.y); slot.active = true
      if (Math.abs(r - slot.r) > 0.4) { drawPredShape(slot.gfx, r); slot.r = r }
    })
    for (let i = predData.length; i < PRED_POOL; i++) predPoolRef.current[i].active = false

    // Hunt zones (lightweight redraw each frame)
    const huntLayer = layers.huntLayer
    huntLayer.removeChildren().forEach(c => c.destroy({ children: true }))
    predData.forEach((p, i) => {
      if (i >= PRED_POOL) return
      const slot = predPool[i]
      const g = new PIXI.Graphics()
      const huntR = 8 * (p.size || 1) * (W / WORLD)
      g.lineStyle(0.7, 0xb02020, 0.14); g.drawCircle(slot.vx, slot.vy, huntR)
      g.lineStyle(0.3, 0xb02020, 0.06); g.drawCircle(slot.vx, slot.vy, huntR * 1.4)
      huntLayer.addChild(g)
    })

    // ATP food
    const atpLayer = layers.atpLayer
    atpLayer.removeChildren().forEach(c => c.destroy({ children: true }))
    ;(frame?.atp || []).forEach(a => {
      const g = new PIXI.Graphics()
      const x = px(a.x), y = py(a.y)
      g.lineStyle(0.5, 0xb08800, 0.22); g.drawCircle(x, y, 7.5)
      g.beginFill(0xb08800, 0.08); g.drawCircle(x, y, 7.5); g.endFill()
      g.beginFill(0xd4aa30, 0.88); drawStar(g, x, y, 5, 4.2, 2.0); g.endFill()
      g.beginFill(0xfff0a0, 0.45); g.drawCircle(x, y, 1.1); g.endFill()
      atpLayer.addChild(g)
    })
  }, [frame])

  return (
    <div className="world-canvas-wrap">
      <div ref={containerRef} className="world-canvas-el" />
      {!frame && (
        <div className="canvas-placeholder">
          <div className="placeholder-inner">
            <div className="placeholder-pulse" />
            <span>Ecosystem renders after simulation</span>
          </div>
        </div>
      )}
    </div>
  )
}
