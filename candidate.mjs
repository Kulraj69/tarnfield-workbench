import {independent,gate,outcome,tally} from './bench200.mjs'
// Only a non-binding human review suggestion. Never replaces the historical gate.
export function proposedHandoff(item,reader,reviewer){
 const g=gate(item,reader,reviewer)
 const valid=reader?.id===item.id&&reviewer?.id===item.id&&reader.flag==='CLEAR'&&typeof reader.evidence==='string'&&reader.evidence.trim()&&item.text.includes(reader.evidence)
 if(g.floor!=='HOLD'&&g.final==='HOLD'&&valid&&reviewer.route==='HOLD')
  return {route:g.floor,kind:'Resolve disagreement',release:false,reason:'Complete structured evidence and a valid CLEAR citation. A signer must resolve the contradictory reviewer hold.'}
 return {route:g.final,kind:g.final==='HOLD'?'Evidence or agent hold':'Review at required authority',release:false,reason:g.why}
}
export function offlineRoute(item){
 // Explicitly unresolved OCR stays in intake; no automatic quote even for complete files.
 if(item.uncertain?.length)return 'HOLD'
 return independent(item).floor
}
