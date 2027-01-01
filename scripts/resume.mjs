import fs from 'node:fs'
import {suite} from '../dist/bench200.mjs'
import {evaluate} from './thousand.mjs'
import {credentials} from './lyzr.mjs'
const read=x=>JSON.parse(fs.readFileSync('dist/'+x+'.json'))
const record=read('thousand-result')
for(const [src,k] of [['','original'],['fresh','documents'],['rescan','scans'],['east','east'],['west','west']]){
 const todo=(src?read(src):suite).filter((x,i)=>{
  if(record[k][i].id!==x.id)throw Error('Case order changed')
  return !record[k][i].second
 })
 console.log(k,todo.length)
 if(process.argv.includes('--live')){
  const result=await evaluate(todo,credentials(),x=>{
   console.log('LIVE_ROW '+JSON.stringify(x))
   if(x.error?.includes('402'))throw Error('Studio payment required')
  })
  if(result.valid!==todo.length)process.exitCode=1
 }
}
