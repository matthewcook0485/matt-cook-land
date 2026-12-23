import {defineConfig} from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three/')) return 'three'
          if (id.includes('3d-tiles-renderer') || id.includes('three-mesh-bvh')) return 'tiles'
          return undefined
        },
      },
    },
  },
  server: {host: '127.0.0.1'},
})
