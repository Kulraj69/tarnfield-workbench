import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {suite,score200,tally} from '../dist/bench200.mjs'
import {validate} from '../dist/studio.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../dist/'+name+'.json',import.meta.url))).results
test('published rerun has complete paired responses, fewer excess holds and no final safety regressions',()=>{
 const base=read('bench200-result'), current=read('normalized-result')
 const rows=suite.map(c=>[c.id,c.text])
 for(const log of [base,current]){
  assert.deepEqual(log.map(x=>x.id),suite.map(x=>x.id))
  validate(rows,log.map(x=>x.first),1)
  validate(rows,log.map(x=>x.second),2)
  assert.ok(log.every(x=>!x.error))
 }
 const result=tally(score200(current),'gatedOutcome')
 assert.equal(result['Missed hold'],0)
 assert.equal(result['Too low'],0)
 assert.ok(result['Extra hold']<tally(score200(base),'gatedOutcome')['Extra hold'])
})
