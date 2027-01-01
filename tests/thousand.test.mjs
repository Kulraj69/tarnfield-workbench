import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {suite} from '../dist/bench200.mjs'
import {inputs} from '../scripts/thousand.mjs'
import {summary,replay} from '../dist/replay.mjs'
const read=x=>JSON.parse(fs.readFileSync('dist/'+x+'.json'))
test('one thousand unique submissions and no evaluation labels in inputs',()=>{
 const cases=[...suite,...['fresh','rescan','east','west'].flatMap(read)]
 assert.equal(new Set(cases.map(x=>x.id)).size,1000)
 for(const c of cases)assert.deepEqual(inputs(c),inputs({id:c.id,text:c.text,packet:c.packet}))
})
test('rescans reproduce the original normalized key including intentional blanks',()=>{
 const key=JSON.parse(fs.readFileSync('scan-key.json'))
 for(const x of read('rescan'))assert.deepEqual(x.fields,key[x.id].values)
})
test('partial live captures cover all rows in order',()=>{
 const data=read('thousand-result')
 for(const [src,k] of [['','original'],['fresh','documents'],['rescan','scans'],['east','east'],['west','west']]){
  const a=replay(src?read(src):suite,data[k])
  assert.equal(summary(a).valid+a.filter(x=>x.error==='Studio returned HTTP 402').length,200)
  assert.equal(a.filter(x=>x.expected==='HOLD').length,100)
 }
})
test('cleanup scored only against printed field keys',()=>{
 for(const region of ['east','west']){
  const key=JSON.parse(fs.readFileSync(region+'-key.json'))
  for(const r of read(region+'-clean'))assert.deepEqual(r.differences,Object.keys(r.fields).filter(k=>r.fields[k]!==key[r.id].values[k]))
 }
})
