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
        // The values live in `styles/theme.css` as space-separated channels, so the light theme can
        // swap them. Three elevations of the background: the page and fields, cards and docks, menus and sheets.
        surface: 'rgb(var(--surface) / <alpha-value>)',
        raised: 'rgb(var(--raised) / <alpha-value>)',
        overlay: 'rgb(var(--overlay) / <alpha-value>)',
        // ! `white` is the colour of ink, not literally white: dark text on the light theme.
        white: 'rgb(var(--ink) / <alpha-value>)',
        // The warm off-white of main buttons and active marks, and the amber accent.
        cream: {
          DEFAULT: 'rgb(var(--cream) / <alpha-value>)',
          hover: 'rgb(var(--cream-hover) / <alpha-value>)',
          ink: 'rgb(var(--cream-ink) / <alpha-value>)'
        },
        // The ghost of the temporary chat: its body and its eyes.
        ghost: { DEFAULT: 'rgb(var(--ghost) / <alpha-value>)', ink: 'rgb(var(--ghost-ink) / <alpha-value>)' },
        accent: { DEFAULT: 'rgb(var(--accent) / <alpha-value>)', wash: 'rgb(var(--accent-wash) / <alpha-value>)' }
      },
      fontSize: {
        // Sizes are in rem so the text size chosen in Settings scales them. The smallest text allowed: labels and counters only, never a sentence.
        micro: ['0.6875rem', '1.3'],
        // Titles in bars, answers, the message box and the choices: one step above sm.
        ui: ['0.9375rem', '1.5'],
        // Code and tables.
        code: ['0.8125rem', '1.5']
      },
      zIndex: {
        // dock 20 · sidebar 30 · sheets 40 · menus 50 · toasts and cards over a sheet 60
        60: '60'
      }
    }
  },
  plugins: [require('@tailwindcss/typography')]
}
