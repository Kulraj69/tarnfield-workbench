import {run} from './core.mjs'
import {cases} from './cases.mjs'
// Authored synthetic expectations. Baseline checks only availability and aggregate equality.
export function compareChecks(){
 const c=cases.find(x=>x.id==='TC-1062')
 const sheet=c.docs.sheet,[head,one,two]=sheet.split('\n')
 const tests=[
  ['Original schedule',sheet,true],
  ['Sites reversed',[head,two,one].join('\n'),true],
  ['Building reduced',sheet.replace('2450000','2250000'),false],
  ['Offset between sites',sheet.replace('2450000','2250000').replace('1150000','1350000'),false],
  ['Moved between fields',sheet.replace('2450000,890000','2350000,990000'),false],
  ['Repeated location ID',sheet.replace('L2','L1'),false],
  ['Unrelated case',sheet.replaceAll(c.id,'TC-9090'),false],
  ['One site omitted',[head,two].join('\n'),false],
  ['Site renamed',sheet.replace('L2','L9'),false],
  ['Blank amount',sheet.replace('890000',''),false],
  ['No schedule','',false]
 ]
 return tests.map(([name,s,expected])=>{
  const amounts=s.split('\n').slice(1).flatMap(row=>row.split(',').slice(2))
  const totalOnly=amounts.length>0&&amounts.every(x=>/^\d+$/.test(x))&&amounts.reduce((sum,x)=>sum+Number(x),0)===5190000
  const full=run({...c,docs:{...c.docs,sheet:s}}).gaps.length===0
  return {name,expected,totalOnly,full}
 })
}
