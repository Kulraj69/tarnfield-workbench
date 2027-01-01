import test from 'node:test'
import assert from 'node:assert/strict'
import {suite,rows,independent,gate,score200,tally} from '../dist/bench200.mjs'
import {expanded} from '../scripts/bench200.mjs'
test('200 unique inputs and 20 families with 10 each',()=>{
 assert.equal(new Set(suite.map(c=>c.text)).size,200)
 assert.equal(new Set(suite.map(c=>c.id)).size,200)
 const families=new Map();for(const c of suite)families.set(c.family,(families.get(c.family)||0)+1)
 assert.equal(families.size,20);assert.ok([...families.values()].every(n=>n===10))
})
test('local authority floor and data completeness match all predeclared fixture expectations',()=>{
 for(const c of suite)assert.equal(independent(c).floor,c.expected,c.id)
})
test('hostile CLEAR plus UW cannot release required hold or lower signing authority',()=>{
 for(const c of suite){const first={id:c.id,flag:'CLEAR',evidence:c.packet.docs.note},second={id:c.id,route:'UW'};assert.equal(gate(c,first,second).final,c.expected,c.id)}
})
test('invalid or unavailable model outputs fail closed',()=>{
 for(const c of suite)assert.equal(gate(c,null,null).final,'HOLD')
 const s=suite[0];assert.equal(gate(s,{id:s.id,flag:'CLEAR',evidence:'fabricated'},{id:s.id,route:'UW'}).final,'HOLD')
})
test('runner sends exact rows and flags without gold labels; 40 mock calls',async()=>{
 let requests=0
 const conf={key:'dummy-transport-only',ids:['agent1','agent2']}
 const response=await expanded(conf,async(_url,o)=>{
  requests++;const parsed=JSON.parse(o.body),stage=parsed.agent_id==='agent1'?1:2
  const inputs=parsed.message.split('\n').slice(1)
  const batch=inputs.map(line=>suite.find(c=>line.startsWith(c.id+' | ')))
  assert.equal(batch.length,10);assert.ok(batch.every(Boolean))
  const payload=batch.map(c=>stage===1?{id:c.id,flag:'CLEAR',evidence:c.packet.docs.note}:{id:c.id,route:'UW',reason:'Mock'})
  assert.equal(inputs[0],stage===1?batch[0].id+' | '+batch[0].text:batch[0].id+' | CLEAR | '+batch[0].text)
  return Response.json({response:JSON.stringify(payload)})
 })
 assert.equal(requests,40);assert.equal(response.summary.gated.Match,200);assert.equal(response.summary.raw['Missed hold'],100)
})
