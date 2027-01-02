// A browser-local, reproducible export. Hashes reveal accidental edits to an exported
// snapshot, not a trusted signature or a server-side immutable audit log.
export const outcomeTypes=['Accepted by broker','Declined by broker','Withdrawn','Needs correction','No response']
async function digest(v){
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))
 return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
}
export function events(cases){
 return cases.flatMap(c=>c.history.map(h=>({caseId:c.id,name:c.name,revision:h.request.revision,at:h.at,actor:h.actor,kind:h.request.kind,reason:h.request.note,outcome:h.request.outcome??null,assessment:h.assessment.recommendation,authority:h.assessment.target,evidence:h.sources,operation:h.request.key,record:h.record??null,studio:h.request.studio??null}))).sort((a,b)=>a.at.localeCompare(b.at))
}
export async function ledger(cases){
 let previous=null
 const rows=[]
 for(const e of events(cases)){
  const payload={...e,sourceHash:await digest(e.evidence),previous}
  const hash=await digest(payload);rows.push({...payload,hash});previous=hash
 }
 return {schema:'tarnfield.outcomes.v1',scope:'Synthetic browser-local history; not signed or tamper-proof',rows,head:previous}
}
export async function verifyLedger(l){
 if(l.schema!=='tarnfield.outcomes.v1'||!Array.isArray(l.rows))return false
 let previous=null,seen=new Set()
 for(const row of l.rows){
  const {hash,...payload}=row
  if(seen.has(payload.operation)||payload.previous!==previous||payload.sourceHash!==await digest(payload.evidence)||hash!==await digest(payload))return false
  seen.add(payload.operation);previous=hash
 }
 return l.head===previous
}
