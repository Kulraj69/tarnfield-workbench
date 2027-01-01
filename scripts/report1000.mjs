import fs from 'node:fs'
import {suite} from '../dist/bench200.mjs'
import {replay,summary} from '../dist/replay.mjs'
const read=p=>JSON.parse(fs.readFileSync('dist/'+p+'.json')),data=read('thousand-result'),prior=read('ocr-result')
const cases=[suite,...['fresh','rescan','east','west'].map(read)]
const groups=['original','documents','scans','east','west'].map((k,i)=>replay(cases[i],data[k]))
const old=[...replay(suite,prior.original),...replay(cases[1],prior.documents),...replay(read('scans'),prior.scans)]
const familiar=groups.slice(0,3).flat(),fresh=groups.slice(3).flat(),ok=x=>!!x.second
for(const a of [old.filter((x,i)=>ok(familiar[i])),familiar.filter(ok),fresh.filter(ok),groups.flat().filter(ok)])console.log(summary(a))
console.log('prior holds',old.filter(x=>x.result==='Extra hold').map(x=>[x.id,familiar.find(y=>x.id===y.id).raw]))
console.log('unflagged OCR differences',fresh.filter(x=>x.differences.length&&!x.uncertain.length).map(x=>[x.id,x.raw,x.result]))
