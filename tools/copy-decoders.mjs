// Serves the Draco and Basis transcoders from our own origin so tile decoding never depends on a CDN.
import {cpSync, mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const libs = fileURLToPath(new URL('../node_modules/three/examples/jsm/libs/', import.meta.url))
const out = fileURLToPath(new URL('../public/decoders/', import.meta.url))
mkdirSync(out, {recursive: true})
cpSync(libs + 'draco/gltf', out + 'draco', {recursive: true})
cpSync(libs + 'basis', out + 'basis', {recursive: true})
