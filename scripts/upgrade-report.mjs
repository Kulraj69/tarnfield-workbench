import fs from 'node:fs'
import {suite,outcome,tally} from '../dist/bench200.mjs'
import {offlineRoute,proposedHandoff} from '../dist/candidate.mjs'
import {replay} from '../dist/replay.mjs'
const read=n=>JSON.parse(fs.readFileSync('dist/'+n+'.json'))
const live=read('thousand-result')
const cohorts=[['original',suite,suite],['documents',read('fresh'),read('fresh')],['scans',read('rescan'),read('rescan')],['east',read('east'),read('east-consensus')],['west',read('west'),read('west-consensus')]]
const rows=[], groups=[]
for(const [name,old,now] of cohorts){
 const historical=replay(old,live[name])
 const results=now.map((item,i)=>{
  const x=historical[i],h=x.second?proposedHandoff(old[i],x.first,x.second):null
  const local=offlineRoute(item)
  return {id:item.id,cohort:name,expected:item.expected,live:x.second?x.final:null,liveResult:x.second?x.result:'Unavailable',handoff:h,local,localResult:outcome(item.expected,local),ocrDifferences:item.differences??null,uncertain:item.uncertain??null,oldDifferences:old[i].differences??null}
 })
 const score=tally(results,'localResult')
 groups.push({name,count:now.length,score,ocr:now[0].fields?{exact:now.filter(x=>!x.differences.length).length,flagged:now.filter(x=>x.uncertain.length).length,silent:now.filter(x=>x.differences.length&&!x.uncertain.length).length}:null})
 rows.push(...results)
}
const summary={scope:'Retrospective offline candidate; existing live outputs unchanged',groups,total:tally(rows,'localResult'),reviewable:rows.filter(x=>x.handoff?.kind==='Resolve disagreement').length,correctReviewable:rows.filter(x=>x.handoff?.kind==='Resolve disagreement'&&x.handoff.route===x.expected).length,rows}
fs.writeFileSync('dist/upgrade-result.json',JSON.stringify(summary))
console.log(JSON.stringify({...summary,rows:undefined},null,2))
