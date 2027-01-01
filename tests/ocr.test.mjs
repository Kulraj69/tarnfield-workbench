import {suite} from '../dist/bench200.mjs'
import {replay,summary} from '../dist/replay.mjs'
import {inputs} from '../scripts/triage.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
const read=p=>JSON.parse(fs.readFileSync(p+'.json'))
const scans=read('dist/scans'),docs=read('dist/fresh'),results=read('dist/ocr-result')
test('200 new OCR cases, balanced, raw readings compared to source key',()=>{
 const key=read('scan-key')
 assert.equal(scans.length,200)
 assert.equal(scans.filter(x=>x.expected==='HOLD').length,100)
 assert.equal(new Set(scans.map(x=>x.ocr)).size,200)
 for(const c of scans){
  const gold=key[c.id]
  assert.equal(c.expected,gold.expected)
  assert.deepEqual(c.differences,Object.keys(gold.values).filter(k=>gold.values[k]!==c.fields[k]))
  if(c.uncertain.length)assert.ok(inputs(c)[1][1].includes('suspended'))
 }
})
test('request construction does not depend on reference labels, layout or OCR scoring',()=>{
 for(const c of [...suite,...docs,...scans]){
  assert.deepEqual(inputs(c),inputs({packet:c.packet,text:c.text,id:c.id}))
 }
})
test('recorded Studio batches cover every ID with accountable outputs',()=>{
 for(const [cases,rows] of [[suite,results.original],[docs,results.documents],[scans,results.scans]]){
  const s=summary(replay(cases,rows))
  assert.equal(s.valid,200)
  assert.equal(s.raw.Unavailable,0)
  assert.equal(s.final['Missed hold']+s.final['Too low'],0)
 }
})
