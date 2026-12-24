// i colori sono i System Token di Material 3 (src/styles/tokens.css); color-mix permette l'opacità di Tailwind (bg-primary/10)
const token = (name) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`
const sys = (name) => token(`md-sys-color-${name}`)
const ROLES = ['primary', 'on-primary', 'primary-container', 'on-primary-container', 'secondary', 'on-secondary', 'secondary-container', 'on-secondary-container',
  'tertiary', 'on-tertiary', 'tertiary-container', 'on-tertiary-container', 'error', 'on-error', 'error-container', 'on-error-container',
  'on-surface', 'on-surface-variant', 'surface-variant', 'surface-dim', 'surface-bright', 'surface-container-lowest', 'surface-container-low', 'surface-container',
  'surface-container-high', 'surface-container-highest', 'outline', 'outline-variant', 'inverse-surface', 'inverse-on-surface', 'inverse-primary',
  'income', 'income-container', 'transfer', 'transfer-container', 'warning', 'warning-container']
// type scale M3: text-title-large, text-body-medium, text-label-small…
const SCALE = ['display', 'headline', 'title', 'body', 'label'].flatMap((r) => ['large', 'medium', 'small'].map((s) => `${r}-${s}`))
const v = (role, k) => `var(--md-sys-typescale-${role}-${k})`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(ROLES.map((r) => [r, sys(r)])),
        // alias storici: stessi ruoli M3 (ink = on-surface, muted = on-surface-variant, line = outline-variant, brand = primary…)
        bg: token('bg'), surface: token('surface'), ink: token('ink'), muted: token('muted'), line: token('line'),
        brand: token('brand'), onbrand: token('onbrand'), inc: token('inc'), exp: token('exp'), trf: token('trf'), warn: token('warn'),
      },
      fontFamily: {
        sans: ['Google Sans Flex Variable', 'Google Sans Flex', 'Roboto', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        rounded: ['Google Sans Flex Variable', 'Google Sans Flex', 'Roboto', 'system-ui', 'sans-serif'],
      },
      // le taglie di Tailwind seguono la type scale M3 (interlinea e spaziatura comprese)
      fontSize: {
        ...Object.fromEntries(SCALE.map((r) => [r, [v(r, 'size'), { lineHeight: v(r, 'line-height'), letterSpacing: v(r, 'tracking'), fontWeight: v(r, 'weight') }]])),
        xs: ['12px', { lineHeight: '16px', letterSpacing: '0.4px' }],
        sm: ['14px', { lineHeight: '20px', letterSpacing: '0.25px' }],
        base: ['16px', { lineHeight: '24px', letterSpacing: '0.5px' }],
        lg: ['18px', { lineHeight: '24px', letterSpacing: '0.1px' }],
        xl: ['22px', { lineHeight: '28px', letterSpacing: '0px' }],
        '2xl': ['24px', { lineHeight: '32px', letterSpacing: '0px' }],
        '3xl': ['28px', { lineHeight: '36px', letterSpacing: '0px' }],
        '4xl': ['32px', { lineHeight: '40px', letterSpacing: '0px' }],
      },
      fontWeight: { extrabold: '700', black: '700' },
      borderRadius: {
        none: 'var(--md-sys-shape-corner-none)', xs: 'var(--md-sys-shape-corner-extra-small)', sm: 'var(--md-sys-shape-corner-small)',
        md: 'var(--md-sys-shape-corner-medium)', lg: 'var(--md-sys-shape-corner-large)', xl: 'var(--md-sys-shape-corner-large)',
        '2xl': 'var(--md-sys-shape-corner-large)', '3xl': 'var(--md-sys-shape-corner-extra-large)', full: 'var(--md-sys-shape-corner-full)',
        'extra-small': 'var(--md-sys-shape-corner-extra-small)', small: 'var(--md-sys-shape-corner-small)', medium: 'var(--md-sys-shape-corner-medium)',
        large: 'var(--md-sys-shape-corner-large)', 'extra-large': 'var(--md-sys-shape-corner-extra-large)',
        // nomi storici
        card: 'var(--md-sys-shape-corner-medium)', sheet: 'var(--md-sys-shape-corner-extra-large)', popover: 'var(--md-sys-shape-corner-large)',
        inner: 'var(--md-sys-shape-corner-medium)', field: 'var(--md-sys-shape-corner-extra-small)',
      },
      boxShadow: {
        sm: 'var(--md-sys-elevation-level1)', DEFAULT: 'var(--md-sys-elevation-level1)', md: 'var(--md-sys-elevation-level2)',
        lg: 'var(--md-sys-elevation-level3)', xl: 'var(--md-sys-elevation-level4)', '2xl': 'var(--md-sys-elevation-level5)',
      },
      transitionTimingFunction: {
        DEFAULT: 'var(--md-sys-motion-easing-standard)', emphasized: 'var(--md-sys-motion-easing-emphasized)',
        'emphasized-decelerate': 'var(--md-sys-motion-easing-emphasized-decelerate)', 'emphasized-accelerate': 'var(--md-sys-motion-easing-emphasized-accelerate)',
        standard: 'var(--md-sys-motion-easing-standard)', spring: 'var(--md-sys-motion-spring-fast-spatial)',
      },
      keyframes: {
        sheet: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        sheet: 'sheet .5s cubic-bezier(0.05, 0.7, 0.1, 1)',
        fade: 'fade .2s cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
}
