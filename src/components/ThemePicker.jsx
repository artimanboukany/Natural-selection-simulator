import React from 'react'
import { useTheme } from '../context/ThemeContext'
import './ThemePicker.css'

export default function ThemePicker() {
  const { theme, setTheme, themes } = useTheme()
  return (
    <div className="theme-picker">
      <span className="theme-label">Theme</span>
      <div className="theme-buttons">
        {Object.entries(themes).map(([key, t]) => (
          <button
            key={key}
            className={`theme-btn ${theme === key ? 'active' : ''}`}
            onClick={() => setTheme(key)}
            title={t.label}
          >
            <span className="theme-swatch" style={{ background: t.vars['--accent'] }} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
