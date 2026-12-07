import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f7f8',
          100: '#eaeef1',
          200: '#d0d9e0',
          300: '#a8b8c5',
          400: '#768fa3',
          500: '#49667d',
          600: '#2c4152',
          700: '#233442',
          800: '#1b2833',
          900: '#131d25',
        },
        accent: {
          DEFAULT: '#b09975',
          dark: '#8c7552',
        },
        ink: {
          900: '#1a1a1a',
          700: '#333333',
          500: '#666666',
          300: '#999999',
          100: '#e5e5e5',
        },
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
