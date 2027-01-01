import {run,labels} from './core.mjs'
// Agents can read documents and prepare work only. They never receive the write adapter.
export async function investigate(c,read){
 const evidence={},steps=[],errors=[]
 const get=async name=>{
  try{
   const text=await read(c,name)
   if(typeof text!=='string'||text.length>80000)throw Error('Unsupported input length')
   evidence[name]=text
   steps.push({tool:'read.'+name,observation:text.length?text.split('\n').length+' lines':'missing'})
  }catch(err){evidence[name]='';errors.push(labels[name]+': '+err.message)}
 }
 // Observe the result of each tool, then choose the next missing prerequisite.
 for(let budget=6;budget>0;budget--){
  if(!('form' in evidence)){await get('form');continue}
  if(!('note' in evidence)){await get('note');continue}
  if(!('loss' in evidence)){await get('loss');continue}
  if(!('sheet' in evidence)&&(/Coverage:.*Property/i.test(evidence.form)||c.docs.sheet)){await get('sheet');continue}
  break
 }
 evidence.sheet??=''
 const normalize=s=>s.trim().split(/\r?\n/).map(x=>x.trimEnd()).join('\n')
 const drift=Object.keys(labels).filter(k=>normalize(evidence[k])!==normalize(c.docs[k]))
 if(errors.length||drift.length)return {id:c.id,action:'Hold for inspection',reason:errors.join(' ')||'Sources changed: '+drift.join(', '),steps,rank:0}
 const a=run({...c,docs:evidence})
 steps.push(...a.trace)
 // Test whether trusting a source without confirmation changes authority.
 const v=a.values
 const rank=a.gaps.length?2:1
 const action=a.gaps.length?'Request evidence':a.target>1?'Prepare referral':'Prepare review'
 const reason=a.gaps[0]||a.exceptions[0]||(a.target>1?'Value exceeds signing limit.':'All mandatory checks passed.')
 return {id:c.id,action,reason,steps,rank,draft:a.draft,revision:c.revision,verified:a.tiv,checked:v?.rows.length??0}
}
export async function routeInbox(list,read,progress=()=>{}){
 const pending=list.filter(c=>c.stage==='Intake')
 const out=[]
 for(const c of pending){
  progress(out.length,pending.length,c)
  const r=await investigate(c,read)
  out.push({...r,wait:c.wait,name:c.name})
 }
 return out.sort((a,b)=>a.rank-b.rank||b.wait-a.wait)
}
