import {gate,outcome,tally} from './bench200.mjs'
import {validate} from './studio.mjs'
export function replay(cases,rows){
 if(cases.length!==200||rows.length!==200||new Set(cases.map(c=>c.id)).size!==200)throw Error('Invalid cohort')
 return cases.map((c,i)=>{
  const r=rows[i]
  if(c.id!==r.id||c.extractionError)throw Error('Incomplete extraction or ID mismatch')
  if(r.first)validate([[r.id]],[r.first],1)
  if(r.second)validate([[r.id]],[r.second],2)
  const g=gate(c,r.first,r.second)
  return {...c,...r,...g,raw:outcome(c.expected,r.second?.route),result:outcome(c.expected,g.final)}
 })
}
export const summary=a=>({valid:a.filter(x=>x.first&&x.second).length,raw:tally(a,'raw'),final:tally(a,'result')})
