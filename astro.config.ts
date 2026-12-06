import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import svelte from '@astrojs/svelte';

export default defineConfig({
    site: 'https://armutebi.com',

    integrations: [sitemap(), svelte()],

    vite: {
        plugins: [tailwindcss()],
    },

    fonts: [
        {
            provider: fontProviders.google(),
            name: 'Bricolage Grotesque',
            cssVariable: '--font-bricolage',
            weights: ['200 800'],
            styles: ['normal'],
            fallbacks: ['sans-serif'],
        },
        {
            provider: fontProviders.google(),
            name: 'JetBrains Mono',
            cssVariable: '--font-jetbrains',
            weights: ['100 800'],
            styles: ['normal'],
            fallbacks: ['monospace'],
        }
    ],
});
