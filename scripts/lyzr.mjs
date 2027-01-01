import {examples,validate,score,summarizeRun,protocol,measurements,retest} from '../dist/studio.mjs'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'

const endpoint='https://agent-prod.studio.lyzr.ai/v3/inference/chat/'
export function credentials(env=process.env){
 const key=env.LYZR_API_KEY?.trim(),ids=[env.LYZR_READER_ID||'6b3780480542fca6dc513359',env.LYZR_REVIEWER_ID||'6b3780c46d8a9a342fd6545d']
 if(!key||!ids.every(id=>/^[A-Za-z0-9_-]{5,80}$/.test(id)))throw Error('Missing Lyzr credential or invalid agent configuration')
 return {key,ids}
}
export async function callStudio(rows,stage,config,first,variant=false,transport=fetch){
 const agent_id=config.ids[stage-1],session_id=agent_id+'-'+crypto.randomUUID()
 if(stage===2)validate(rows,first,1)
 const message=(typeof variant==='string'?variant:variant?protocol:'')+rows.map(([id,t],i)=>[id,...(stage===2?[first[i].flag]:[]),t].join(' | ')).join('\n')
 const res=await transport(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),headers:{'content-type':'application/json','x-api-key':config.key},body:JSON.stringify({agent_id,session_id,message,user_id:'tarnfield-synthetic@example.com'})}).catch(()=>{throw Error('Studio transport failed or timed out')})
 if(!res.ok)throw Error('Studio returned HTTP '+res.status)
 try{
  const {response}=await res.json()
  if(typeof response!=='string'||response.length>80000||response.includes(config.key))throw Error()
  return validate(rows,JSON.parse(response.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\x60\x60\x60$/,'')),stage)
 }catch{throw Error('Invalid Studio response at stage '+stage+' — no fallback used')}
}
export async function pair(rows,config,transport){
 const first=await callStudio(rows,1,config,null,false,transport)
 const second=await callStudio(rows,2,config,first,false,transport)
 return {first,second,results:score(rows,first,second)}
}
export async function benchmark(config,transport){
 const first=[],second=[]
 for(const batch of [examples.slice(0,18),examples.slice(18,26),examples.slice(26)]){
  const p=await pair(batch,config,transport)
  first.push(...p.first);second.push(...p.second)
 }
 const variant=await callStudio(examples,2,config,first,true,transport)
 return {at:new Date().toISOString(),first,second,variant,baseline:summarizeRun(score(examples,first,second)),diagnostic:summarizeRun(score(examples,first,variant))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  if(process.argv[2]==='--live'){
   const result=await benchmark(credentials())
   await writeFile('studio-latest.json',JSON.stringify(result,null,2),{mode:0o600})
   console.log('Fresh Studio run',result.baseline,result.diagnostic)
  }else console.log('Recorded Studio run',summarizeRun(measurements),summarizeRun(retest))
 }catch(e){console.error(e.message);process.exitCode=1}
}
