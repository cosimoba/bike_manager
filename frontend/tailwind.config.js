/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          light: '#2563eb',
          dark: '#3b82f6'
        },
        secondary: {
          light: '#10b981',
          dark: '#34d399'
        },
        accent: {
          light: '#f59e0b',
          dark: '#fbbf24'
        },
        background: {
          light: '#ffffff',
          dark: '#1f2937'
        },
        surface: {
          light: '#f3f4f6',
          dark: '#374151'
        },
        text: {
          light: '#1f2937',
          dark: '#f9fafb'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
