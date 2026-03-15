
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EDUGEN - Zambian 3-6-6-3 Portal',
    short_name: 'EDUGEN',
    description: 'AI-Powered Academic Workspace for the Republic of Zambia.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#064e3b',
    icons: [
      {
        src: 'https://picsum.photos/seed/zambia-coat-of-arms/192/192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: 'https://picsum.photos/seed/zambia-coat-of-arms/512/512',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
