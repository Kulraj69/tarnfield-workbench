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
   assert.equal(lines[i],agent_id==='reader'?c.id+' | '+c.text:c.id+' | CLEAR | '+fact)
   return agent_id==='reader'?{id:c.id,flag:'CLEAR',evidence:c.packet.docs.note}:{id:c.id,route:'UW',reason:'test'}
  })
  return Response.json({response:JSON.stringify(data)})
 })
 assert.equal(n,40);assert.equal(r.summary.secondReturned,200)
})
test('computed prose cannot substitute for a source quotation',()=>{
 const item=suite[0], id=item.id
 const reviewer={id,route:'UW'}
 for(const evidence of ['',normalize(item.packet),'Sites reconciled by ID and field.']){
  assert.equal(gate(item,{id,flag:'CLEAR',evidence},reviewer).final,'HOLD')
 }
 const reader={id,flag:'CLEAR',evidence:item.packet.docs.note}
 assert.equal(gate(item,reader,reviewer).final,'UW')
 assert.equal(gate(item,reader,{id,route:'HOLD'}).final,'HOLD')
 assert.equal(gate(item,{...reader,flag:'UNCLEAR'},reviewer).final,'HOLD')
})
test('threshold comparisons respect inclusive signer limits',()=>{
 for(const [i,ten,fifty] of [[14,true,false],[15,false,false],[16,true,false],[17,true,true]]){
  assert.ok(normalize(suite[i].packet).includes('over 10M '+ten+', over 50M '+fifty))
 }
})
test('malformed batches stop after three attempts and never fabricate a route',async()=>{
 let calls=0
 const result=await evaluate({key:'test-only-key',ids:['reader','reviewer']},async()=>{
  calls++
  return Response.json({response:'[]'})
 })
 assert.equal(calls,60)
 assert.equal(result.summary.secondReturned,0)
 assert.equal(result.summary.raw.Unavailable,200)
 assert.equal(result.summary.gated['Extra hold'],100)
})
