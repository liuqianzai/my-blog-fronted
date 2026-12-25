/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{vue,js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#2B5BB8',
                    dark: '#1E4799',
                },
                accent: {
                    DEFAULT: '#0F9F8F',
                },
                background: 'var(--bg-main)',
                'card-bg': 'var(--card-bg)',
                'text-main': 'var(--text-main)',
                'text-sub': 'var(--text-sub)',
            },
            borderRadius: {
                '2xl': '20px',
            }
        },
    },
    plugins: [],
}
