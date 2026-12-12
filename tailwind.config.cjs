/**
 * Design tokens of Fioca. Anything visual that repeats belongs here, not as a value written by hand
 * in a component: see `.claude/skills/grafica/SKILL.md` for when to use each one.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./src/renderer/**/*.{html,tsx,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Nunito Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      colors: {
        // Three elevations of the dark background: the page and fields, cards and docks, menus and sheets.
        surface: '#0a0a0a',
        raised: '#141414',
        overlay: '#1c1c1c',
        // The warm off-white of main buttons and active marks, and the amber accent.
        cream: { DEFAULT: '#f4efe6', hover: '#e9e1d2', ink: '#1a140c' },
        accent: { DEFAULT: '#e7a33a', wash: '#241a0c' }
      },
      fontSize: {
        // The smallest text allowed: labels and counters only, never a sentence.
        micro: ['11px', '1.3'],
        // Titles in bars, answers, the message box and the choices: one step above sm.
        ui: ['15px', '1.5'],
        // Code and tables.
        code: ['13px', '1.5']
      },
      zIndex: {
        // dock 20 · sidebar 30 · sheets 40 · menus 50 · toasts and cards over a sheet 60
        60: '60'
      }
    }
  },
  plugins: [require('@tailwindcss/typography')]
}
