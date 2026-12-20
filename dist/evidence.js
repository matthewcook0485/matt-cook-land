import {exteriors} from './exteriors.js'
export function evidence(id,key){
 const e=exteriors[id]
 if(key?.startsWith('row'))return e?.row?.[+key.slice(3)]
 return key?e?.[key]:e
}
export function slots(id){
 const r=exteriors[id]
 return r?.row?r.row.map((_,i)=>'row'+i):r?.east?['','east']:['']
}
