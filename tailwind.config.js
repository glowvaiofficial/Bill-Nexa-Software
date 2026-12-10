/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        nx: {
          ink: '#0B1026',
          'ink-2': '#161E42',
          canvas: '#F4F6FC',
          blue: '#3347FF',
          'blue-dark': '#2231D9',
          'blue-tint': '#E6E9FF',
          gold: '#FFB81C',
          'gold-tint': '#FFF0C7',
          mint: '#0FB68A',
          'mint-tint': '#D5F5EA',
          coral: '#FF5C5C',
          'coral-tint': '#FFE1E1',
          line: '#D9DDF0',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          hover: '#F9FAFB',
          border: '#E5E7EB',
          input: '#D1D5DB',
          subtle: '#F3F4F6',
        },
        text: {
          primary: '#111827',
          secondary: '#4B5563',
          muted: '#9CA3AF',
        },
      },
      fontFamily: {
        head: ['var(--font-head)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'xs': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      },
      backdropBlur: {
        'xs': '2px',
      },
    },
  },
  plugins: [],
};
