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
        // The workspace re-uses Tailwind's gray, blue and indigo names, so these scales retheme every screen at once:
        // gray is a cool midnight-tinted neutral, blue and indigo are the Bill Nexa ultramarine.
        gray: {
          50: '#F6F7FC', 100: '#EDEFF8', 200: '#DCE0F0', 300: '#C3C9E0', 400: '#8E96B8',
          500: '#636B8F', 600: '#4A5275', 700: '#343B5C', 800: '#1E2547', 900: '#0B1026', 950: '#070A1A',
        },
        blue: {
          50: '#EEF0FF', 100: '#E6E9FF', 200: '#CDD3FF', 300: '#A9B3FF', 400: '#7482FF',
          500: '#4D5DFF', 600: '#3347FF', 700: '#2231D9', 800: '#1B27AD', 900: '#172286', 950: '#0E1560',
        },
        indigo: {
          50: '#EEF0FF', 100: '#E6E9FF', 200: '#CDD3FF', 300: '#A9B3FF', 400: '#7482FF',
          500: '#4D5DFF', 600: '#3347FF', 700: '#2231D9', 800: '#1B27AD', 900: '#172286', 950: '#0E1560',
        },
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
