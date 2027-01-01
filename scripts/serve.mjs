// Loopback only. No client-supplied text reaches the model.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pair,credentials} from './lyzr.mjs'
import {examples} from '../dist/studio.mjs'
const root=new URL('../dist/',import.meta.url),origin='http://127.0.0.1:8787'
const mime={html:'text/html',mjs:'text/javascript',css:'text/css',txt:'text/plain',pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
const cfg=credentials()
let busy=false,remaining=10
createServer(async(req,res)=>{
 const respond=(code,body,type='application/json')=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"});res.end(body)}
 if(req.headers.host!=='127.0.0.1:8787')return respond(403,'{}')
 if(req.method==='POST'&&req.url.startsWith('/api/studio/')){
  if(req.headers.origin!==origin||req.headers['x-synthetic-run']!=='1')return respond(403,'{}')
  const row=examples.find(x=>'/api/studio/'+x[0]===req.url)
  if(!row)return respond(404,'{}')
  if(busy||!remaining)return respond(429,'{}')
  busy=true;remaining--
  try{const result=await pair([row],cfg);return respond(200,JSON.stringify({first:result.first,second:result.second}))}
  catch{return respond(502,'{}')}finally{busy=false}
 }
 if(req.method!=='GET')return respond(405,'{}')
 const p=req.url.split('?')[0].slice(1)||'index.html',type=mime[p.split('.').at(-1)]
 if(!/^[a-zA-Z0-9._/-]+$/.test(p)||p.includes('..')||p.startsWith('/')||typeof type!=='string')return respond(404,'{}')
 try{respond(200,await readFile(new URL(p,root)),type)}catch{respond(404,'{}')}
}).listen(8787,'127.0.0.1',()=>console.log(origin+' · 10 live case runs per start'))
