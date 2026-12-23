const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        brand: token('brand'),
        onbrand: token('onbrand'),
        inc: token('inc'),
        exp: token('exp'),
        trf: token('trf'),
        warn: token('warn'),
      },
      fontFamily: {
        // SF Pro di sistema (Apple HIG Typography); SF Pro Rounded solo per gli importi grandi (classe font-rounded)
        sans: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'SF Pro Display', 'Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        rounded: ['ui-rounded', 'SF Pro Rounded', 'Nunito', '-apple-system', 'system-ui', 'sans-serif'],
      },
      // pesi ben definiti (400, 500, 600, 700): il «extrabold» dei titoli diventa 700, come nelle app di sistema
      fontWeight: { extrabold: '700', black: '700' },
      borderRadius: { card: 'var(--r-card)', sheet: 'var(--r-sheet)', popover: 'var(--r-popover)', inner: 'var(--r-inner)', field: 'var(--r-field)' },
      keyframes: {
        sheet: { from: { transform: 'translateY(48px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        float1: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(30px,40px) scale(1.15)' } },
        float2: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(-40px,30px) scale(1.1)' } },
        float3: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(20px,-40px) scale(1.2)' } },
      },
      animation: { sheet: 'sheet .45s cubic-bezier(0.32, 0.72, 0, 1)', fade: 'fade .2s cubic-bezier(0.22, 1, 0.36, 1)', float1: 'float1 18s ease-in-out infinite', float2: 'float2 22s ease-in-out infinite', float3: 'float3 26s ease-in-out infinite' },
    },
  },
  plugins: [],
}
