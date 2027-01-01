import test from 'node:test'
import assert from 'node:assert/strict'
import {normalize,evaluate} from '../scripts/normalized.mjs'
import {suite,gate} from '../dist/bench200.mjs'
test('verified totals include all fields once and ignore row order',()=>{
 assert.match(normalize(suite[0].packet),/TIV \$4000000\./)
 assert.match(normalize(suite[77].packet),/TIV \$50299998\./)
 assert.match(normalize(suite[1].packet),/TIV unresolved/)
 assert.doesNotMatch(normalize(suite[19].packet),/TIV \$/)
})
test('all agent routes preserve evidence stops and minimum authority',()=>{
 const ranks=['UW','SENIOR','CHIEF']
 for(const c of suite)for(const route of [...ranks,'HOLD']){
  const out=gate(c,{id:c.id,flag:'CLEAR',evidence:c.packet.docs.note},{id:c.id,route})
  assert.ok(out.final==='HOLD'||(c.expected!=='HOLD'&&ranks.indexOf(out.final)>=ranks.indexOf(c.expected)))
 }
})
test('reader sees exact originals, reviewer gets verified amounts, no labels passed',async()=>{
 let n=0
 const r=await evaluate({key:'test-only-key',ids:['reader','reviewer']},async(_,o)=>{
  const {agent_id,message}=JSON.parse(o.body)
  const batch=suite.slice(Math.floor(n/2)*10,Math.floor(n/2)*10+10);n++
  const lines=message.split('\n').slice(1)
  const data=batch.map((c,i)=>{
   const fact=normalize(c.packet)
   assert.equal(lines[i],agent_id==='reader'?c.id+' | '+fact+' / ORIGINAL: '+c.text:c.id+' | CLEAR | '+fact)
   return agent_id==='reader'?{id:c.id,flag:'CLEAR',evidence:c.packet.docs.note}:{id:c.id,route:'UW',reason:'test'}
  })
  return Response.json({response:JSON.stringify(data)})
 })
 assert.equal(n,40);assert.equal(r.summary.secondReturned,200)
})
