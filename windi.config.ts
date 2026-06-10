import { defineConfig } from 'windicss/helpers'
import typography from 'windicss/plugin/typography'

export default defineConfig({
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif'
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'SF Mono',
          'Menlo',
          'Consolas',
          'Liberation Mono',
          'monospace'
        ]
      },
      colors: {
        theme: {
          bg: '#FBFBFC', // Soft light surface
          sidebar: '#F7F7F8', // Slightly darker sidebar
          surface: '#FFFFFF', // Pure white for cards/content
          border: 'rgba(0, 0, 0, 0.06)',
          hover: 'rgba(0, 0, 0, 0.03)',
          active: 'rgba(0, 0, 0, 0.05)',
          text: '#1A1A1E', // Deep gray/black
          textDim: '#71717A', // Muted gray (Zinc-500)
          accent: '#4F46E5', // Clean Indigo (Indigo-600)
          accentHover: '#4338CA' // Indigo-700
        }
      },
      backgroundImage: {
        'gradient-main':
          'radial-gradient(circle at 50% 0%, rgba(79, 70, 229, 0.04) 0%, rgba(251, 251, 252, 0) 50%)',
        'glass-gradient':
          'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.4) 100%)'
      },
      boxShadow: {
        soft: '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'glass-light': '0 8px 32px 0 rgba(31, 38, 135, 0.07)'
      },
      typography: {
        DEFAULT: {
          css: {
            color: '#3F3F46', // Zinc-700
            a: {
              color: '#4F46E5',
              '&:hover': {
                color: '#4338CA'
              }
            },
            h1: { color: '#18181B', fontWeight: '800', letterSpacing: '-0.05em' },
            h2: { color: '#27272A', fontWeight: '700', letterSpacing: '-0.025em' },
            h3: { color: '#27272A' },
            code: {
              color: '#18181B',
              backgroundColor: 'rgba(0,0,0,0.05)',
              borderRadius: '6px',
              padding: '3px 6px'
            },
            strong: { color: '#111827' },
            blockquote: { borderLeftColor: '#E4E4E7', color: '#71717A', fontStyle: 'italic' }
          }
        }
      }
    }
  },
  plugins: [typography]
})
