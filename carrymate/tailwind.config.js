/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        // CarryMate Dark Glass Theme
        background: {
          app: '#0F172A',
          glass: 'rgba(30, 41, 59, 0.6)',
          'glass-heavy': 'rgba(30, 41, 59, 0.8)',
          input: 'rgba(15, 23, 42, 0.5)',
        },
        text: {
          primary: '#F8FAFC',
          secondary: '#94A3B8',
          tertiary: '#64748B',
          accent: '#2DD4BF',
        },
        border: {
          subtle: 'rgba(255, 255, 255, 0.05)',
          distinct: 'rgba(255, 255, 255, 0.15)',
          focus: 'rgba(124, 58, 237, 0.5)',
        },
        accent: {
          teal: '#14B8A6',
          'teal-light': '#2DD4BF',
          'teal-bg': 'rgba(20, 184, 166, 0.2)',
          error: '#EF4444',
          purple: '#7C3AED',
          orange: '#F97316',
        },
        // Legacy support
        primary: {
          DEFAULT: '#7C3AED',
          foreground: '#F8FAFC',
        },
        secondary: {
          DEFAULT: '#F97316',
          foreground: '#F8FAFC',
        },
        destructive: {
          DEFAULT: '#EF4444',
          foreground: '#F8FAFC',
        },
        muted: {
          DEFAULT: '#1E293B',
          foreground: '#94A3B8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      fontSize: {
        'xs': '12px',
        'sm': '14px',
        'base': '16px',
        'lg': '18px',
        'xl': '24px',
        '2xl': '32px',
      },
      spacing: {
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '6': '24px',
        '8': '32px',
        '12': '48px',
        '16': '64px',
      },
      borderRadius: {
        'sm': '8px',
        'md': '12px',
        'lg': '20px',
        'full': '9999px',
      },
      boxShadow: {
        'card': '0 8px 32px 0 rgba(0, 0, 0, 0.36)',
        'glow-purple': '0 0 20px 0 rgba(124, 58, 237, 0.3)',
        'inner-white': 'inset 0 0 0 1px rgba(255, 255, 255, 0.1)',
      },
      backdropBlur: {
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
      },
      animation: {
        'fast': '200ms ease-out',
        'normal': '300ms ease-out',
        'slow': '500ms cubic-bezier(0.4, 0, 0.2, 1)',
        'shimmer': 'shimmer 2s infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
