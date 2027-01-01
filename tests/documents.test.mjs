import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {gate,suite} from '../dist/bench200.mjs'
import {inputs} from '../scripts/paired.mjs'
import {replay,summary} from '../dist/replay.mjs'
const read=name=>fs.readFileSync(new URL('../dist/'+name,import.meta.url))
const fresh=JSON.parse(read('fresh.json'))
test('public archive and parsed packets match the bytes checked by Actions',()=>{
 for(const [path,digest] of [['packets.zip','78ae185ba078850e886d4aad919b6b2a85fb74500d97a8dbd5dbf66856cfd762'],['fresh.json','cd853ad1688611732057fcce42360c111c6eb4fc52219bfed8dbef6fcede61b6']]){
  assert.equal(createHash('sha256').update(read(path)).digest('hex'),digest)
 }
 assert.equal(new Set(fresh.map(x=>x.family)).size,40)
 assert.equal(new Set([...suite,...fresh].map(x=>x.text)).size,400)
 assert.equal(fresh.filter(x=>x.expected==='HOLD').length,100)
})
test('no manifest labels in requests and no release below required authority for any route',()=>{
 const order=['UW','SENIOR','CHIEF']
 for(const c of fresh){
  assert.deepEqual(inputs(c),inputs({text:c.text,packet:c.packet,id:c.id}))
  for(const route of order){
   const id=c.id,evidence=c.packet.docs.note.split(' ')[0]
   const {final}=gate(c,{id,flag:'CLEAR',evidence},{id,route})
   if(c.expected==='HOLD')assert.equal(final,'HOLD')
   else assert.ok(order.indexOf(final)>=order.indexOf(c.expected))
  }
 }
})
for(const file of ['paired-trial.json','paired-result.json']){
 test(file+' contains every ID once, failed responses are never counted as reviewer successes',()=>{
  const {rows}=JSON.parse(read(file))
  assert.equal(rows.length,400)
  for(const group of [replay(suite,rows.slice(0,200)),replay(fresh,rows.slice(200))]){
   const s=summary(group)
   assert.equal(s.valid+s.raw.Unavailable,200)
   assert.equal(s.final['Missed hold']+s.final['Too low'],0)
   for(const x of group)if(x.error)assert.equal(x.final,'HOLD')
  }
 })
}
