import {suite} from "./bench200.mjs"
const app=document.querySelector('#app'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
import {replay,summary} from './replay.mjs'
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json()}
const $=s=>app.querySelector(s)
const names=['Submission PDF','History PDF','Values XLSX']
let archive
async function files(id,el){
 try{
  archive??=fetch('packets.zip').then(r=>r.arrayBuffer())
  const buffer=await archive
  const v=new DataView(buffer),word=n=>v.getUint16(n,true),num=n=>v.getUint32(n,true)
  const paths=['submission.pdf','history.pdf','values.xlsx']
  for(let pos=0;num(pos)===0x04034b50;){
   const end=pos+30+word(pos+26),start=end+word(pos+28),size=num(pos+18)
   const name=new TextDecoder().decode(buffer.slice(pos+30,end))
   const index=paths.findIndex(p=>name===id+'/'+p)
   if(index>=0){
    const stream=new Blob([buffer.slice(start,start+size)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    const bytes=await new Response(stream).arrayBuffer()
    if(bytes.byteLength!==num(pos+22))throw Error()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([bytes],{type:index===2?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/pdf'}))
    a.download=id+'-'+paths[index];a.textContent=names[index];el.append(a)
   }
   pos=start+size
   if(el.children.length===3)return
  }
  throw Error()
 }catch{el.innerHTML='<a href="packets.zip">Download packet archive</a>'}
}
async function main(){
 const [fresh,run,old,trial]=await Promise.all(['fresh.json','paired-result.json','normalized-result.json','paired-trial.json'].map(get))
 const original=replay(suite,run.rows.slice(0,200)),docs=replay(fresh,run.rows.slice(200)),prior=replay(suite,old.results)
 original.forEach((c,i)=>c.prev=prior[i])
 const blind=replay(fresh,trial.rows.slice(200)),first=replay(suite,trial.rows.slice(0,200))
 first.forEach((c,i)=>c.prev=prior[i])
 const groups=[prior,first,original,blind,docs],stats=groups.map(summary)
 const names=['Original baseline','Original first attempt','Original retest','Documents · unseen','Documents · retest']
 const table=stats.map((s,i)=>`<tr><td>${names[i]}</td><td>${s.valid}</td><td>${s.final.Match}</td><td>${s.final['Extra hold']}</td><td>${s.final['Missed hold']}</td><td>${s.final['Too low']}</td><td>${s.final['Too high']}</td></tr>`).join('')
 const released=original.filter(c=>c.prev.result==='Extra hold'&&c.result==='Match').length
 const added=original.filter(c=>c.prev.result!=='Extra hold'&&c.result==='Extra hold').length
 app.innerHTML=`<small>LYZR STUDIO  /  RECORDED RUN  /  SYNTHETIC FILES</small>
 <h1>What happens when the paperwork changes?</h1>
 <p>Two agents, two sets of 200. Each set contains 100 submissions requiring a hold and 100 ready for a human signer.</p>
 <section class="panel"><h2>Final decisions after safeguards</h2><p>Only the first document run was unseen. The retest uses revised prompts and stronger assistance from rules on those same documents. Ten original cases lacked valid responses on the first attempt and defaulted to a hold. On retest X131–X135 received an HTTP 502. The retest includes a <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53175348862">five-case retry</a>. The JSON retains the failed batch.</p><table><thead><tr><th>200 per set</th><th>Valid pairs</th><th>Exact</th><th>Extra holds</th><th>Missed holds</th><th>Too low</th><th>Too high</th></tr></thead><tbody>${table}</tbody></table>
 <p>${released} of the 21 previously held complete files reached the correct signer. ${added} additional files entered an unnecessary hold in the original retest.</p>
 ${stats.map((s,i)=>`<div class="pair"><span>${names[i]}</span><div class="meter"><div class="ok" style="width:${s.final.Match/2}%"></div><div class="hold" style="width:${s.final['Extra hold']/2}%"></div><div class="bad" style="width:${(200-s.final.Match-s.final['Extra hold'])/2}%"></div></div><b>${s.final.Match/2}%</b></div>`).join('')}
 <small>Green · exact &nbsp; Gold · extra hold &nbsp; Rust · other errors</small></section>
 <div class="switch"><button id="blind">Documents · unseen</button><button id="new">Documents · retest</button><button id="known">Original retest</button><button id="first">Original first attempt</button></div>
 <div id="stats"></div><div id="controls" class="filters"></div>
 <div class="grid2 section"><section><p id="count" aria-live="polite"></p><div class="list"></div></section><section class="panel detail"></section></div>
 <section class="panel"><h2>Where the evidence comes from</h2>
 <p>200 new packets · 400 text PDFs · 200 Excel workbooks · 0 extraction exceptions. The runner validated the archive and extracted output against local hashes. Agreement between two runs does not measure extraction accuracy.</p>
 <p>The first prompts and extractor were frozen before generation. These are seeded synthetic variants across 40 scenario families with known layouts. No scanned pages or OCR. The original 200 are structured fixtures. The document set is now public and no longer unseen for future tuning.</p>
 <p>Python reads the files. The first reader got extracted text and site comparisons. On retest, code determines evidence completeness before Studio. For complete files the reader sees selected fields and a reconciliation result instead of the raw schedules. The reviewer gets facts, referral indicators and the reader flag. Rules verify evidence and minimum authority. The structured checks and gate share logic. Batch size fell from ten to five on retest. Failed calls count as unavailable before safeguards and default to a hold. No automated binding or sending.</p>
 <p><a href="packets.zip">All source files (ZIP)</a> · <a href="fresh.json">Extracted cases</a> · <a href="paired-result.json">Retest responses</a> · <a href="paired-trial.json">First responses</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53143824089">Retest log</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53143454108">First log</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench">Code</a></p></section>`
 function select(data){
  const fresh=data===docs||data===blind,s=summary(data)
  for(const [key,d] of Object.entries({new:docs,known:original,blind,first}))$('#'+key).setAttribute('aria-pressed',String(data===d))
  $('#stats').innerHTML=`<div class="matrix section">${['Match','Extra hold','Missed hold','Too low'].map(k=>`<section class="panel">${k}<div class="score">${s.raw[k]} → ${s.final[k]}</div>Reviewer → final</section>`).join('')}</div><p>Over-referrals ${s.raw['Too high']} → ${s.final['Too high']} · Unavailable pairs ${200-s.valid} · Verbatim quotes ${data.filter(x=>x.first&&x.text.includes(x.first.evidence)).length}/200</p>`
  const filters={'All cases':()=>true,'Final mismatch':x=>x.result!=='Match','Extra hold':x=>x.result==='Extra hold','Missed hold or too low':x=>['Too low','Missed hold'].includes(x.result),'Gate intervened':x=>x.second?.route!==x.final,'Reviewer error':x=>x.raw!=='Match',...fresh?{}:{'Prior 21 holds':x=>x.prev.result==='Extra hold','New extra hold':x=>x.prev.result!=='Extra hold'&&x.result==='Extra hold'}}
  $('#controls').innerHTML=`<select aria-label="Outcome" id="filter">${Object.entries(filters).map(([k,p])=>`<option value="${k}">${k} (${data.filter(p).length})</option>`).join('')}</select><select aria-label="Scenario" id="family"><option value="">All scenarios</option>${[...new Set(data.map(x=>x.family))].sort().map(k=>'<option>'+esc(k)+'</option>').join('')}</select><input type="search" placeholder="ID or document text" aria-label="Search">`
  function render(){
   const list=data.filter(filters[$('#filter').value]).filter(x=>(!$('#family').value||x.family===$('#family').value)&&(x.id+' '+x.text).toLowerCase().includes($('input').value.toLowerCase()))
   $('#count').textContent=list.length+' of 200 cases'
   $('.list').innerHTML=list.map(x=>`<button>${x.id} · ${esc(x.family)}<br>${x.final} · ${x.result}</button>`).join('')
   $('.list').scrollTop=0
   const buttons=[...$('.list').querySelectorAll('button')]
   $('.detail').textContent='No cases match these filters.'
   buttons.forEach((b,i)=>b.onclick=()=>{
    const x=list[i]
    buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)))
    for(const a of app.querySelectorAll('.files a'))URL.revokeObjectURL(a.href)
    $('.detail').innerHTML=`<h2>${x.id} · ${esc(x.family)}</h2><p>Expected ${x.expected} · Final ${x.final}${fresh?'':' · Previous '+x.prev.final}</p><div class="files"></div><p><b>Reader · ${esc(x.first?.flag)}</b><br>“${esc(x.first?.evidence)}”</p><p><b>Reviewer · ${esc(x.second?.route)}</b><br>${esc(x.second?.reason||x.error)}</p><p><b>Safeguard · ${x.floor}</b><br>${esc(x.why)}<br>${esc([...x.gaps,...x.exceptions].join(' '))}</p><details><summary>Inspect source text</summary><pre>${esc(x.text.replaceAll(' ; ','\n'))}</pre></details>`
    if(fresh)files(x.id,$('.files'))
   })
   buttons[0]?.click()
  }
  app.querySelectorAll('input,select').forEach(el=>el.oninput=render);render()
 }
 $('#new').onclick=()=>select(docs);$('#known').onclick=()=>select(original);$('#blind').onclick=()=>select(blind);$('#first').onclick=()=>select(first);select(blind)
}
main().catch(()=>app.textContent='Could not verify the saved cohorts. Please reload.')
