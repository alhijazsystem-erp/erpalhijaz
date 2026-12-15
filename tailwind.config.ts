import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'Lato', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['var(--font-sans)', 'Lato', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        orange: {
          50: '#FCEFE7',
          100: '#F9E2D0',
          200: '#F2C9B6',
          300: '#E3A287',
          400: '#D47E60',
          500: '#CE6B49',
          600: '#C7603E',
          700: '#AA4E30',
          800: '#883D24',
          900: '#663300',
          950: '#3D1C00',
        },
        armey: {
          50: '#FCEFE7',
          100: '#F9E2D0',
          200: '#F2C9B6',
          300: '#E3A287',
          400: '#D47E60',
          500: '#CE6B49',
          600: '#C7603E',
          700: '#AA4E30',
          800: '#883D24',
          900: '#663300',
          950: '#3D1C00',
        },
        brand: {
          50: '#FCEFE7',
          100: '#F9E2D0',
          200: '#F2C9B6',
          500: '#CE6B49',
          600: '#C7603E',
          700: '#AA4E30',
          800: '#883D24',
          900: '#663300',
          950: '#3D1C00',
          DEFAULT: '#C7603E',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [],
};
export default config;
