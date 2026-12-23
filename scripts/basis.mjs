import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('public/basis',{recursive:true})
for(const suffix of ['js','wasm']){
 const file='basis_transcoder.'+suffix
 copyFileSync('node_modules/three/examples/jsm/libs/basis/'+file,'public/basis/'+file)
}
