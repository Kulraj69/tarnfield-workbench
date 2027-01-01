import test from 'node:test'
import assert from 'node:assert/strict'
import {inputs,evaluate} from '../scripts/paired.mjs'
import {suite,gate} from '../dist/bench200.mjs'
test('agent inputs independent of gold labels, include original and cross-checks',()=>{
 for(const c of suite){
  assert.deepEqual(inputs(c),inputs({...c,expected:'poison',family:'poison',expectedFlag:'poison'}))
  assert.ok(inputs(c)[0][1].includes(c.packet.docs.note))
 }
})
test('reader veto and evidence remain mandatory on all complete files',()=>{
 for(const c of suite){
  const id=c.id,b={id,route:'CHIEF'}
  for(const flag of ['UNCLEAR','CONFLICT','MISSING'])assert.equal(gate(c,{id,flag,evidence:c.packet.docs.note},b).final,'HOLD')
  assert.equal(gate(c,{id,flag:'CLEAR',evidence:'fabricated quote'},b).final,'HOLD')
 }
})
test('bad batch never gets substituted answers',async()=>{
 const rows=[]
 const s=await evaluate(suite.slice(0,10),{ids:['a','b'],key:'fake-key'},x=>rows.push(x),async()=>Response.json({response:'[]'}))
 assert.equal(s.valid,0);assert.equal(rows.length,10);assert.deepEqual(rows[0].attempts,[3,0])
})
