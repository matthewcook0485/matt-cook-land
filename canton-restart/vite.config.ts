import {defineConfig} from 'vite'
import wasm from 'vite-plugin-wasm'
export default defineConfig({worker:{format:'es',plugins:()=>[wasm()]},build:{target:'esnext'},optimizeDeps:{exclude:['@dimforge/rapier3d-simd']}})
