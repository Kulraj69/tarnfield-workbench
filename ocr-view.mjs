import {suite} from "./bench200.mjs"
const app=document.querySelector('#app'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
import {replay,summary} from './replay.mjs'
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json()}
const $=s=>app.querySelector(s)

let archive
async function files(id,el){
 try{
  archive??=fetch('scans.zip').then(r=>r.arrayBuffer())
  const buffer=await archive
  const v=new DataView(buffer),word=n=>v.getUint16(n,true),num=n=>v.getUint32(n,true)

  for(let pos=0;num(pos)===0x04034b50;){
   const end=pos+30+word(pos+26),start=end+word(pos+28),size=num(pos+18)
   const name=new TextDecoder().decode(buffer.slice(pos+30,end))
   if(name===id+'.pdf'){
    const stream=new Blob([buffer.slice(start,start+size)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    const bytes=await new Response(stream).arrayBuffer()
    if(bytes.byteLength!==num(pos+22))throw Error()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
    a.download=id+'.pdf';a.textContent='Download scanned PDF';el.append(a)
   }
   pos=start+size
   if(el.children.length===1)return
  }
  throw Error()
 }catch{el.innerHTML='<a href="scans.zip">Download packet archive</a>'}
}
const risk=x=>['Missed hold','Too low'].includes(x.raw)
const count=(a,f)=>a.filter(f).length
const bad=t=>t['Too low']+t['Missed hold']
const score=(name,data)=>{
 const s=summary(data)
 return ['raw','final'].map(k=>`<tr><td>${name} · ${k==='raw'?'Reviewer':'Final'}</td><td>${s[k].Match}</td><td>${s[k]['Extra hold']}</td><td>${s[k]['Missed hold']}</td><td>${s[k]['Too low']}</td><td>${s[k]['Too high']}</td><td>${s[k].Unavailable}</td></tr>`).join('')
}
async function main(){
 const [docs,scans,prior,live,trial]=await Promise.all(['fresh','scans','paired-result','ocr-result','ocr-first'].map(n=>get(n+'.json')))
 const before=[...replay(suite,prior.rows.slice(0,200)),...replay(docs,prior.rows.slice(200))]
 const known=[...replay(suite,live.original),...replay(docs,live.documents)],blind=replay(scans,trial.scans),retest=replay(scans,live.scans),initial=[...replay(suite,trial.original),...replay(docs,trial.documents)]
 initial.forEach((x,i)=>x.previous=before[i]);known.forEach((x,i)=>x.previous=before[i])
 const fixed=count(known,x=>risk(x.previous)&&x.raw==='Match'),added=count(known,x=>!risk(x.previous)&&risk(x))
 const diff=count(blind,x=>x.differences.length),flags=count(blind,x=>x.uncertain.length)
 const bar=(name,a)=>`<div class="panel"><b>${name}</b><p><strong>${summary(a).raw.Match}/${a.length}</strong> exact reviewer routes</p><div class="meter">${['Match','Extra hold','Missed hold','Too low','Too high','Unavailable'].map((k,i)=>`<div class="${i===0?'ok':i===1?'hold':'bad'}" style="width:${summary(a).raw[k]*100/a.length}%"></div>`).join('')}</div><p>${count(a,risk)} missed holds or low referrals · ${summary(a).raw['Extra hold']} extra holds</p></div>`
 app.innerHTML=`<small>TARNFIELD &nbsp; / &nbsp; LYZR STUDIO &nbsp; / &nbsp; RECORDED EVALUATION</small>
 <h1>Can the reviewer catch the risk?</h1>
 <p>400 familiar cases and 200 new image-only PDFs. Each set is half mandatory holds. Compare the Studio reviewer’s first valid route with the final decision after safeguards.</p>
 <div class="bars">${bar('Previous · same 400',before)}${bar('Revised · same 400',known)}</div>
 <section class="panel" id="scores"><h2>Where the decisions changed</h2>
 <p>${fixed} of 29 previous missed holds and under-referrals now have the exact reviewer route. ${added} new errors of these two types appeared on the familiar set.</p>
 <table><thead><tr><th>Set · decision</th><th>Exact</th><th>Extra hold</th><th>Missed hold</th><th>Too low</th><th>Too high</th><th>Unavailable</th></tr></thead><tbody>${score('Previous 400',before)}${score('First 400',initial)}${score('Revised 400',known)}${score('Unseen 200',blind)}${score('Retest 200',retest)}</tbody></table>
 <p>Green shows exact reviewer routes, gold shows unnecessary holds and rust covers all other outcomes. ${summary(known).valid+summary(retest).valid}/600 valid pairs on retest. Only the first scan run was unseen. D141–D145 required a <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176791377">batch retry</a> and <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176892073">individual calls</a> after invalid responses. The second pass used the same files with explicit threshold comparisons and a revised quote format. Missing calls default to a final hold.</p></section>
 <section class="panel"><h2>From scan to decision</h2><p>${200-diff}/200 pages matched all 11 normalized reference fields. The parser flagged ${flags} pages, including intentional blanks. ${count(blind,x=>x.expected!=='HOLD'&&x.uncertain.length)} complete submissions failed extraction checks. Missing or uncertain fields stay in the score.</p>
 <p>These synthetic scans use one commercial property form with shuffled fields, skew, stamps, fax noise or indentation. Tesseract ran before Studio. The reference answers were joined after extraction for measurement only.</p></section>
 <div class="switch"><button id="blind">Unseen scans</button><button id="retest">Scan retest</button><button id="known">Revised 400</button><button id="initial">First 400</button></div>
 <div class="filters" id="filters"></div><div class="grid2 section"><section><p id="count" aria-live="polite"></p><div class="list"></div></section><section class="panel detail"></section></div>
 <section class="panel"><h2>What this measures</h2><p>Code reconciles evidence and gives the reader a checklist and proposed source fragment. The reviewer receives the reader flag, unresolved defects, referral reasons, threshold comparisons on retest and verified value when available. These are assisted agents. The final gate uses the same structured source logic. A matching quote can be unrelated to the decisive fact. Human sign-off remains required.</p>
 <p><a href="scans.zip">200 PDFs</a> · <a href="scans.json">OCR and parsed fields</a> · <a href="ocr-result.json">Retest responses</a> · <a href="ocr-first.json">First responses</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176473643">Retest log</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176166751">First log</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench">Method and code</a></p></section>`
 function select(a){
  const scan=a===blind||a===retest
  for(const [id,d] of Object.entries({known,initial,blind,retest}))$('#'+id).setAttribute('aria-pressed',String(d===a))
  const filters={'All cases':()=>true,'Reviewer missed or too low':risk,'Reviewer extra hold':x=>x.raw==='Extra hold','Final extra hold':x=>x.result==='Extra hold','Final mismatch':x=>x.result!=='Match','Gate intervened':x=>x.final!==x.second?.route,...(scan?{'OCR difference':x=>x.differences.length,'Parser flagged':x=>x.uncertain.length}:{'Previous 29':x=>risk(x.previous),'New missed or too low':x=>risk(x)&&!risk(x.previous),'Original 200':x=>x.id.startsWith('X'),'PDF and Excel 200':x=>x.id.startsWith('D')})}
  $('#filters').innerHTML=`<select aria-label="Outcome" id="out">${Object.entries(filters).map(([k,f])=>`<option value="${k}">${k} (${count(a,f)})</option>`).join('')}</select><select id="family" aria-label="Scenario"><option value="">All scenarios</option>${[...new Set(a.map(x=>x.family))].sort().map(k=>'<option>'+esc(k)+'</option>').join('')}</select><input type="search" aria-label="Search case" placeholder="ID or text">`
  function render(){
   const list=a.filter(filters[$('#out').value]).filter(x=>(!$('#family').value||x.family===$('#family').value)&&(x.id+' '+x.text+' '+(x.ocr||'')).toLowerCase().includes($('input').value.toLowerCase()))
   $('#count').textContent=list.length+' of '+a.length+' cases'
   $('.list').innerHTML=list.map(x=>`<button>${x.id} · ${esc(x.family)}<br>Reviewer ${x.raw} · Final ${x.result}</button>`).join('')
   $('.list').scrollTop=0
   const buttons=[...$('.list').querySelectorAll('button')]
   $('.detail').textContent='No cases match these filters.'
   buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)))
    for(const a of app.querySelectorAll('.files a'))URL.revokeObjectURL(a.href)
    const x=list[i]
    $('.detail').innerHTML=`<h2>${x.id} · ${esc(x.family)}</h2><p class="pill">Expected ${x.expected} · Final ${x.final}</p>
    ${scan?`<div class="files"></div><p>${esc(x.layout)} · OCR differences: ${esc(x.differences.join(', ')||'none')} · Flagged: ${esc(x.uncertain.join(', ')||'none')}</p>`:`<p>Previous reviewer · ${esc(x.previous.second?.route)}</p>`}
    <article>Reader · ${esc(x.first?.flag)}<p>“${esc(x.first?.evidence)}”</p></article>
    <article><b>Reviewer · ${esc(x.second?.route)}</b><p>${esc(x.second?.reason||x.error)}</p></article>
    <article>Final · ${esc(x.why)}<p>${esc([...x.gaps,...x.exceptions].join(' '))}</p></article>
    ${scan?`<details open><summary>Raw OCR</summary><pre>${esc(x.ocr)}</pre></details>`:''}
    <details><summary>Normalized source</summary><pre>${esc(x.text.replaceAll(' ; ','\n'))}</pre></details>`
    if(scan)files(x.id,$('.files'))
   })
   buttons[0]?.click()
  }
  app.querySelectorAll('select,input').forEach(el=>el.oninput=render);render()
 }
 $('#initial').onclick=()=>select(initial);$('#retest').onclick=()=>select(retest);$('#blind').onclick=()=>select(blind);$('#known').onclick=()=>select(known);select(blind)
}
main().catch(()=>app.textContent='Unable to verify all cohorts. Please reload.')
