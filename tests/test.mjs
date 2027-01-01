import test from 'node:test'
import assert from 'node:assert/strict'
import {cases} from '../dist/cases.mjs'
import {initial,run,apply,tier,parse,header} from '../dist/core.mjs'
const f=i=>initial(cases[i])
const evt=(c,kind,role=c.owner,extra={})=>({id:c.id,revision:c.revision,key:crypto.randomUUID(),role,kind,note:'Reviewed submitted documents.',...extra})
const go=(c,k,r,extra)=>apply(c,evt(c,k,r,extra))
const modify=(c,docs)=>go(c,'Revise',0,{docs:{...c.docs,...docs}})
test('nine case expectations',()=>{
 assert.deepEqual(cases.map(c=>run(c).recommendation),['Ask broker','Ask broker','Ask broker','Consider quote','Ask broker','Refer','Ask broker','Consider quote','Refer'])
})
test('same total can conceal two value discrepancies',()=>{
 const a=run(f(0));assert.deepEqual(a.values.totals,[9410000,9410000]);assert.deepEqual(a.values.issues.map(r=>r.delta),[-550000,550000]);assert.equal(a.tiv,null)
 assert.throws(()=>go(f(0),'Prepare'))
})
test('one follow-up, revised evidence, correct human approval and preserved history',()=>{
 const c=go(f(0),'Request');assert.throws(()=>go(c,'Request'))
 const d=modify(c,{sheet:header+c.docs.form.split(header)[1]})
 const b=go(d,'Prepare');assert.equal(b.history[2].record.tiv,9410000)
 const e=go(b,'Quote');assert.equal(e.stage,'Quote');assert.equal(e.history[0].assessment.values.issues.length,2)
})
test('voluntary referral and decline require humans',()=>{
 const b=go(f(3),'Prepare');assert.throws(()=>go(b,'Quote',0))
 const s=go(b,'Refer');assert.equal(s.owner,2);assert.equal(go(s,'Decline').stage,'Decline')
})
test('TIV thresholds inclusive and above threshold',()=>{
 assert.deepEqual([1e7,1e7+1,5e7,5e7+1].map(tier),[1,2,2,3])
 const b=go(f(5),'Prepare');assert.throws(()=>go(b,'Quote'));const chief=go(b,'Refer');assert.equal(chief.owner,3);assert.throws(()=>go(chief,'Quote',2));assert.equal(go(chief,'Quote').stage,'Quote')
})
test('exception below $10m requires a human referral',()=>{
 const c=go(f(8),'Prepare');assert.throws(()=>go(c,'Decline'));assert.equal(go(c,'Refer').owner,2)
})
test('underwriter cannot reuse approval after corrected file',()=>{
 const b=go(f(3),'Prepare'),stale=evt(b,'Quote'),d=modify(b,{note:'Unknown activity'})
 assert.throws(()=>apply(d,stale));assert.equal(d.owner,0);assert.equal(run(d).target,2)
})
test('duplicate retry, different key, collision and wrong file',()=>{
 const c=f(3),e=evt(c,'Prepare'),d=apply(c,e);assert.equal(apply(d,e),d);assert.throws(()=>go(d,'Prepare',0));assert.throws(()=>apply(d,{...e,note:'new'}));assert.throws(()=>apply(f(5),e))
})
test('five years, age 90 vs 91 and future',()=>{
 const c=f(3);for(const [age,held] of [[90,false],[91,true],[-1,true]]){
 const date=new Date(Date.UTC(2027,0,1-age)).toISOString().slice(0,10)
 assert.equal(!!run({...c,docs:{...c.docs,loss:c.docs.loss.replace(/Issued: .*/,'Issued: '+date)}}).gaps.length,held)
 }assert.equal(run(f(4)).gaps.length,2)
})
test('invalid or duplicated amounts and wrong IDs',()=>{
 const c=f(3);for(const v of ['-1','1e7','1.3','NaN','=12','1,000'])assert.throws(()=>parse(c.id,header+'\n'+c.id+',L1,'+v+',0,0'))
 assert.throws(()=>parse(c.id,c.docs.sheet+'\n'+c.docs.sheet.split('\n')[1]))
 assert.throws(()=>parse('wrong',c.docs.sheet))
})
test('row order is irrelevant, blank is not zero, missing locations block',()=>{
 const c=f(3),[h,a,b]=c.docs.sheet.split('\n')
 assert.equal(run(modify(c,{sheet:[h,b,a].join('\n')})).tiv,5190000)
 for(const sheet of [[h,a].join('\n'),c.docs.sheet.replace('890000','')])assert.equal(run(modify(c,{sheet})).tiv,null)
})
test('100 equal and opposite changes block handoff',()=>{
 const c=f(3)
 for(let i=1;i<=100;i++){
  const d=modify(c,{sheet:c.docs.sheet.replace('890000',String(890000+i)).replace('440000',String(440000-i))})
  assert.equal(run(d).values.net,0);assert.throws(()=>go(d,'Prepare'))
 }
})
test('ambiguous operations, missing reason, repeated field',()=>{
 const c=f(3);assert.equal(run(modify(c,{note:'unfamiliar'})).target,2);assert.throws(()=>go(c,'Prepare',0,{note:' '}))
 assert.throws(()=>go(modify(c,{form:'State: IL\n'+c.docs.form}),'Prepare'))
})
import {routeInbox} from '../dist/agents.mjs'
test('read tools selected by line, no writes, failed tool triggers hold',async()=>{
 const list=cases.map(initial),copy=structuredClone(list)
 const rows=await routeInbox(list,async(c,k)=>c.docs[k])
 assert.equal(rows.filter(r=>r.rank===1).length,4)
 assert.equal(rows.filter(r=>r.rank===2).length,5)
 assert.equal(rows.find(x=>x.id==='TC-1071').steps.some(s=>s.tool==='read.sheet'),false)
 assert.deepEqual(list,copy)
 const bad=await routeInbox([list[0]],async(c,k)=>{if(k==='sheet')throw Error('Missing file');return c.docs[k]})
 assert.equal(bad[0].rank,0)
 const drift=await routeInbox([list[0]],async(c,k)=>k==='sheet'?'different':c.docs[k])
 assert.equal(drift[0].rank,0)
})
test('ignore only line-end whitespace in PDF extraction, retain missing year',async()=>{
 const rows=await routeInbox([f(1)],async(c,k)=>c.docs[k].replace('Year built: ','Year built:'))
 assert.equal(rows[0].rank,2);assert.match(rows[0].reason,/year built/)
})
test('hazard or mixed trade takes precedence over the predicted industry',()=>{
 const c=f(3)
 for(const note of ['Fireworks warehouse for packaged goods','Business services in retail shops','Wholesale distribution of packaged explosives','Chemicals distributor for printing inks','Office services for a petroleum contractor']){
  const r=run(modify(c,{note}));assert.equal(r.target,2);assert.equal(r.recommendation,'Refer')
 }
})
test('one correction can change the required authority',()=>{
 const c=f(2),form=c.docs.form,sheet=c.docs.sheet
 assert.equal(run(c).tiv,null)
 assert.equal(run(modify(c,{sheet:sheet.replace('8850000','8650000')})).target,1)
 assert.equal(run(modify(c,{form:form.replace('8650000','8850000')})).target,2)
})
import {compareChecks} from '../dist/evaluation.mjs'
test('totals-only check misses planted faults while both controls clear',()=>{
 const r=compareChecks()
 assert.equal(r.filter(x=>!x.expected&&x.totalOnly).length,5)
 assert.equal(r.filter(x=>x.expected!==x.full).length,0)
 assert.equal(r.filter(x=>x.expected&&x.full).length,2)
})
test('a changed original must produce a hold even when it would be internally valid',async()=>{
 const {investigate}=await import('../dist/agents.mjs')
 const c=f(3)
 const r=await investigate(c,async(x,k)=>x.docs[k]+(k==='note'?' distribution':''))
 assert.equal(r.rank,0)
 assert.match(r.reason,/Sources changed/)
})
