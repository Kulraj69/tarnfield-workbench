import test from 'node:test'
import assert from 'node:assert/strict'
import {cases} from '../dist/cases.mjs'
import {initial,run} from '../dist/core.mjs'
import {visible,route,bucket} from '../dist/inbox.mjs'
import {citations} from '../dist/evidence.mjs'
const rows=cases.map(initial).map(c=>({c,a:run(c)}))
const search=(status='all',q='',sort='old')=>visible(rows,status,q,sort,new Set(['TC-1055']))
const refs=id=>{const {c,a}=rows.find(x=>x.c.id===id);return citations(c,a)}
test('deep links restore case and tab',()=>{
 for(const [k,tab] of [['desk/TC-1055/trace','Agent trace'],['desk/TC-1055/audit','Audit'],['evidence/TC-1055','Sources']]){
  const r=route('#'+k,cases,cases[0].id);assert.equal(r.tab,tab);assert.equal(r.id,'TC-1055')
 }
 assert.equal(route('#evidence',cases,'TC-1051').id,'TC-1051')
 assert.equal(route('#typo',cases,'bad').page,'overview')
})
test('filters intersect with case, name or broker search',()=>{
 assert.equal(search('gap',' pine ')[0].c.id,'TC-1055')
 assert.equal(search('ready','Pine').length,0)
 assert.equal(search('starred','TC-1055').length,1)
 assert.equal(search('gap','Halden').length,2)
 assert.equal(search('all','unknown').length,0)
})
test('sorting does not mutate the original inbox',()=>{
 assert.equal(search()[0].c.id,'TC-1055')
 assert.equal(search('all','','new')[0].c.wait,Math.min(...rows.map(x=>x.c.wait)))
 assert.equal(search('all','','name')[0].c.name,'Alder & Finch')
 assert.equal(rows[0].c.id,'TC-1048')
})
test('a pending response overrides intake gaps',()=>{
 assert.equal(bucket({...rows[0].c,stage:'Waiting on broker'},rows[0].a),'waiting')
})
test('both sides of a discrepancy surface before ordinary references',()=>{
 assert.deepEqual(refs('TC-1055').slice(0,2).map(s=>[s.key,s.line,s.value]),[['form',11,'$8,650,000'],['sheet',2,'$8,850,000']])
})
test('missing, stale and short claims records surface without inventing citations',()=>{
 assert.equal(refs('TC-1070')[0].line,undefined)
 assert.equal(refs('TC-1070')[0].issue,'Missing')
 assert.deepEqual(refs('TC-1064').filter(s=>s.issue).map(s=>s.label),['Issued','History years'])
 assert.ok(!refs('TC-1062').some(s=>s.issue))
})
