/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
        extend: {
                borderRadius: {
                        lg: 'var(--radius)',
                        md: 'calc(var(--radius) - 2px)',
                        sm: 'calc(var(--radius) - 4px)',
                        xl: '0.75rem'
                },
                fontFamily: {
                        heading: ['Work Sans', 'sans-serif'],
                        body: ['IBM Plex Sans', 'sans-serif'],
                        mono: ['IBM Plex Mono', 'monospace']
                },
                colors: {
                        background: {
                                DEFAULT: '#F9F8F6',
                                paper: '#FFFFFF',
                                muted: '#F0EBE1'
                        },
                        primary: {
                                DEFAULT: '#2A4D3B',
                                foreground: '#FFFFFF',
                                hover: '#3D6B53'
                        },
                        accent: {
                                terracotta: '#D47A6A',
                                clay: '#A16550',
                                ochre: '#D9A05B'
                        },
                        text: {
                                primary: '#1E1C1A',
                                secondary: '#6B655C',
                                muted: '#A39D93'
                        },
                        border: {
                                DEFAULT: '#E2DCD0',
                                focus: '#2A4D3B'
                        },
                        chart: {
                                '1': '#2A4D3B',
                                '2': '#D47A6A',
                                '3': '#D9A05B',
                                '4': '#5E735D',
                                '5': '#A16550'
                        },
                        foreground: 'hsl(var(--foreground))',
                        card: {
                                DEFAULT: 'hsl(var(--card))',
                                foreground: 'hsl(var(--card-foreground))'
                        },
                        popover: {
                                DEFAULT: 'hsl(var(--popover))',
                                foreground: 'hsl(var(--popover-foreground))'
                        },
                        secondary: {
                                DEFAULT: 'hsl(var(--secondary))',
                                foreground: 'hsl(var(--secondary-foreground))'
                        },
                        muted: {
                                DEFAULT: 'hsl(var(--muted))',
                                foreground: 'hsl(var(--muted-foreground))'
                        },
                        destructive: {
                                DEFAULT: 'hsl(var(--destructive))',
                                foreground: 'hsl(var(--destructive-foreground))'
                        },
                        input: 'hsl(var(--input))',
                        ring: 'hsl(var(--ring))'
                },
                keyframes: {
                        'accordion-down': {
                                from: {
                                        height: '0'
                                },
                                to: {
                                        height: 'var(--radix-accordion-content-height)'
                                }
                        },
                        'accordion-up': {
                                from: {
                                        height: 'var(--radix-accordion-content-height)'
                                },
                                to: {
                                        height: '0'
                                }
                        }
                },
                animation: {
                        'accordion-down': 'accordion-down 0.2s ease-out',
                        'accordion-up': 'accordion-up 0.2s ease-out'
                }
        }
  },
  plugins: [require("tailwindcss-animate")],
};