import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {cases} from '../dist/cases.mjs'
import {initial,apply,run} from '../dist/core.mjs'
import {ledger,verifyLedger} from '../dist/ledger.mjs'
import {evidenceStudio} from '../dist/evidence.mjs'
import {offlineRoute,proposedHandoff} from '../dist/candidate.mjs'
import {suite} from '../dist/bench200.mjs'
const read=p=>JSON.parse(fs.readFileSync('dist/'+p+'.json'))
const event=(c,k,extra={})=>({id:c.id,key:crypto.randomUUID(),revision:c.revision,role:c.owner,kind:k,note:'Reviewed synthetic evidence',...extra})
const next=(c,k,extra={})=>apply(c,event(c,k,extra))
test('outcomes require current human decision and authorized actor',()=>{
 const c=initial(cases[3]),o={outcome:'Accepted by broker'}
 assert.throws(()=>next(c,'Outcome',o))
 const b=next(c,'Prepare');assert.throws(()=>next(b,'Outcome',o))
 const q=next(b,'Quote');assert.throws(()=>next(q,'Outcome',{...o,role:0}));assert.throws(()=>next(q,'Outcome',{outcome:'invented'}))
 const observed=next(q,'Outcome',o);assert.equal(observed.stage,'Quote');assert.equal(observed.history.at(-1).request.outcome,o.outcome)
 const revised=next(observed,'Revise',{role:0,docs:{...observed.docs,note:'Changed source'}});assert.throws(()=>next(revised,'Outcome',o));assert.equal(revised.history[2].request.outcome,o.outcome)
})
test('ledger detects changed evidence, event corruption and reorder',async()=>{
 const c=next(next(next(initial(cases[3]),'Prepare'),'Quote'),'Outcome',{outcome:'No response'})
 const l=await ledger([c]);assert.equal(l.rows.length,3);assert.equal(await verifyLedger(l),true)
 const a=structuredClone(l);a.rows[0].evidence.note='tampered';assert.equal(await verifyLedger(a),false)
 const b=structuredClone(l);b.rows.reverse();assert.equal(await verifyLedger(b),false)
 const d=structuredClone(l);d.rows[1].reason='changed';assert.equal(await verifyLedger(d),false)
})
test('evidence studio provides source references and flags conflicts',()=>{
 const c=initial(cases[0]),a=run(c),html=evidenceStudio(c,a);assert.match(html,/Evidence Studio/);assert.match(html,/data-issue="true"/);assert.match(html,/L1/);assert.match(html,/ev-preview/)
})
test('OCR consensus scored against every frozen printed field',()=>{
 for(const n of ['east','west']){
  const key=JSON.parse(fs.readFileSync(n+'-key.json'))
  const rows=read(n+'-consensus');assert.equal(rows.length,200)
  for(const x of rows){assert.deepEqual(x.fields,key[x.id].values);assert.equal(x.uncertain.length,0);assert.equal(x.differences.length,0)}
 }
})
test('candidate routes all 1000 fixtures; historical outputs left untouched',()=>{
 const rows=[...suite,...['fresh','rescan','east-consensus','west-consensus'].flatMap(read)]
 assert.equal(rows.length,1000);assert.equal(new Set(rows.map(x=>x.id)).size,1000)
 for(const x of rows)assert.equal(offlineRoute(x),x.expected,x.id)
 assert.equal(read('upgrade-result').total.Match,1000)
 assert.equal(read('upgrade-result').rows.filter(x=>x.live).length,723)
})
test('uncertainty cannot pass the candidate gate and disagreement never releases a file',()=>{
 const c=read('east-consensus').find(x=>x.expected!=='HOLD');assert.equal(offlineRoute({...c,uncertain:['Building']}),'HOLD')
 const clear={id:c.id,flag:'CLEAR',evidence:c.text.slice(0,10)},hold={id:c.id,route:'HOLD',reason:'reviewer abstention'}
 const handoff=proposedHandoff(c,clear,hold);assert.equal(handoff.kind,'Resolve disagreement');assert.equal(handoff.release,false)
 const bad=proposedHandoff(c,{...clear,evidence:'not in evidence'},hold);assert.equal(bad.route,'HOLD');assert.equal(bad.release,false)
 const incomplete=read('east-consensus').find(x=>x.expected==='HOLD');const h=proposedHandoff(incomplete,{...clear,id:incomplete.id,evidence:incomplete.text.slice(0,10)},{...hold,id:incomplete.id});assert.equal(h.route,'HOLD')
})
