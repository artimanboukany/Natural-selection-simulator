import React, { createContext, useContext, useState, useEffect } from 'react'

const THEMES = {
  dark: {
    label: 'Dark',
    icon: '◼',
    vars: {
      '--bg': '#0a0d14',
      '--card': '#111520',
      '--border': '#1e2436',
      '--text': '#e2e8f0',
      '--text-muted': '#8892a4',
      '--accent': '#4f8ef7',
      '--red': '#e24b4a',
      '--orange': '#e07820',
      '--gold': '#e0a800',
      '--green': '#1d9e75',
    },
  },
  ocean: {
    label: 'Ocean',
    icon: '◉',
    vars: {
      '--bg': '#030e1a',
      '--card': '#07192b',
      '--border': '#0d2d47',
      '--text': '#d0eaf8',
      '--text-muted': '#5a8fa8',
      '--accent': '#00c2e0',
      '--red': '#e24b4a',
      '--orange': '#e07820',
      '--gold': '#e0c840',
      '--green': '#00d4a0',
    },
  },
  forest: {
    label: 'Forest',
    icon: '◆',
    vars: {
      '--bg': '#060e06',
      '--card': '#0c180c',
      '--border': '#182818',
      '--text': '#d4e8d0',
      '--text-muted': '#6a9060',
      '--accent': '#56cc6e',
      '--red': '#e05050',
      '--orange': '#d08030',
      '--gold': '#c8c030',
      '--green': '#40c870',
    },
  },
  volcanic: {
    label: 'Volcanic',
    icon: '◈',
    vars: {
      '--bg': '#120806',
      '--card': '#1e100c',
      '--border': '#341810',
      '--text': '#f0d8cc',
      '--text-muted': '#9a6050',
      '--accent': '#ff7040',
      '--red': '#ff4030',
      '--orange': '#ff9020',
      '--gold': '#ffcc00',
      '--green': '#60cc60',
    },
  },
}

const ThemeContext = createContext({ theme: 'dark', setTheme: () => {}, themes: THEMES })

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('evo-theme') || 'dark')

  useEffect(() => {
    const vars = THEMES[theme]?.vars || THEMES.dark.vars
    const root = document.documentElement
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v))
    localStorage.setItem('evo-theme', theme)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
