import test from 'node:test'
import assert from 'node:assert/strict'
import {examples,flags,routes,retry,measurements,retest,score,validate,summarizeRun,attached,reviewCheck} from '../dist/studio.mjs'
import {callStudio,pair,benchmark,credentials} from '../scripts/lyzr.mjs'
import {cases} from '../dist/cases.mjs'
import {apply,run,initial} from '../dist/core.mjs'
const demo={key:'transport-fixture-only',ids:['agentOne','agentTwo']}
const mock=data=>async()=>Response.json({response:JSON.stringify(data)})
test('35 distinct expected labels, all responses accounted for',()=>{
 assert.equal(new Set(examples.map(x=>x[0])).size,35)
 assert.deepEqual(summarizeRun(measurements),{count:35,flagMatches:33,exactSpans:33,routeMatches:25,extraHolds:9,tooLow:1,tooHigh:0,missedHolds:0,flagBypasses:0})
 assert.deepEqual(summarizeRun(retest),{count:35,flagMatches:33,exactSpans:33,routeMatches:27,extraHolds:4,tooLow:2,tooHigh:2,missedHolds:0,flagBypasses:1})
})
test('case-sensitive evidence and route errors remain visible',()=>{
 assert.deepEqual(measurements.filter(x=>!x.exact).map(x=>x.id),['M18','H03'])
 assert.deepEqual(retest.filter(x=>x.outcome==='Too low').map(x=>x.id),['M12','M16'])
})
test('non-verbatim or missing results cannot silently substitute rows',()=>{
 assert.throws(()=>score(examples,[],routes))
 assert.throws(()=>validate(examples,[...flags].reverse(),1))
 for(const invalid of [{route:'BIND'},{reason:''},{sideEffect:true},{id:'M02'}])assert.throws(()=>validate(examples,[{...retry[0],...invalid},...retry.slice(1)],2))
})
test('older results never attach to corrected or mutated files',()=>{
 for(const file of cases){
  const c=initial(file)
  assert.equal(attached(c).id,file.id)
  assert.equal(attached({...c,revision:2}),null)
  assert.equal(attached({...c,docs:{...c.docs,note:'change'}}),null)
 }
})
test('Studio HOLD cannot replace an independently required senior referral',()=>{
 let c=initial(cases.at(-1)),check=reviewCheck(c,run(c))
 assert.equal(check.required,'SENIOR');assert.ok(check.disagreement)
 const action=(kind,role,key)=>({id:c.id,kind,role,key,note:'Records manually checked',revision:1,studio:check})
 c=apply(c,action('Prepare',0,'1'))
 assert.equal(c.history[0].request.studio.recording.route,'HOLD')
 assert.throws(()=>apply(c,action('Quote',1,'2')))
 assert.equal(apply(c,action('Refer',1,'3')).owner,2)
})
test('Illinois under-referral and closed claims regression independently exercise desk rules',()=>{
 const c=initial(cases[3])
 for(const docs of [{form:c.docs.form.replace('State: WA','State: IL')},{loss:c.docs.loss.replace('Claims: 0','Claims: 3')}]){
  const a=run({...c,docs:{...c.docs,...docs}})
  assert.equal(a.target,2);assert.equal(a.gaps.length,0)
 }
})
test('live runner with injected transport sends flags, never expected labels, and uses independent sessions',async()=>{
 const sent=[]
 const p=await pair(examples.slice(0,1),demo,async(url,o)=>{
  assert.equal(url,'https://agent-prod.studio.lyzr.ai/v3/inference/chat/')
  assert.equal(o.redirect,'error');assert.equal(o.headers['x-api-key'],demo.key)
  sent.push(JSON.parse(o.body));return mock([sent.length===1?flags[0]:routes[0]])()
 })
 assert.equal(sent[0].message,'M01 | '+examples[0][1]);assert.equal(sent[1].message,'M01 | CONFLICT | '+examples[0][1])
 assert.notEqual(sent[0].session_id,sent[1].session_id);assert.ok(p.results[0].match)
})
test('full runner in injected-transport test uses seven calls and preserves known failures',async()=>{
 const packets=[flags.slice(0,18),routes.slice(0,18),flags.slice(18,26),routes.slice(18,26),flags.slice(26),routes.slice(26),retry]
 const r=await benchmark(demo,()=>mock(packets.shift())())
 assert.equal(packets.length,0);assert.equal(r.baseline.routeMatches,25);assert.equal(r.diagnostic.tooLow,2)
})
test('no API key, timeout, HTTP errors, invalid response, and credential echo fail closed',async()=>{
 assert.throws(()=>credentials({}))
 for(const transport of [async()=>{throw Error('Network')},async()=>new Response('',{status:429}),async()=>new Response('',{status:500}),mock([]),mock([{...flags[0],evidence:demo.key}]),async()=>Response.json({response:'not JSON'})]){
  await assert.rejects(callStudio(examples.slice(0,1),1,demo,null,false,transport),e=>!e.message.includes(demo.key))
 }
})
