import {suite} from "./bench200.mjs"
const app=document.querySelector('#app'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
import {replay,summary} from './replay.mjs'
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json()}
const $=s=>app.querySelector(s)

const archives={}
async function files(id,el){
 try{
  const path=({S:'scans',W:'west',E:'east'})[id[0]]+'.zip';archives[path]??=fetch(path).then(r=>r.arrayBuffer())
  const buffer=await archives[path]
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
 }catch{el.textContent='Use the complete archive below.'}
}
const risk=x=>['Missed hold','Too low'].includes(x.raw)
const count=(a,f)=>a.filter(f).length
const bad=t=>t['Too low']+t['Missed hold']
const score=(name,data)=>{
 const s=summary(data)
 return ['raw','final'].map(k=>`<tr><td>${name} · ${k==='raw'?'Reviewer':'Final'}</td><td>${s[k].Match}</td><td>${s[k]['Extra hold']}</td><td>${s[k]['Missed hold']}</td><td>${s[k]['Too low']}</td><td>${s[k]['Too high']}</td><td>${s[k].Unavailable}</td></tr>`).join('')
}
async function main(){
 const [docs,scans,prior,live,revised,east,west,ec,wc]=await Promise.all(['fresh','scans','ocr-result','thousand-result','rescan','east','west','east-clean','west-clean'].map(n=>get(n+'.json')))
 const before=[...replay(suite,prior.original),...replay(docs,prior.documents),...replay(scans,prior.scans)]
 const initial=[...replay(suite,live.original),...replay(docs,live.documents)],retest=replay(revised,live.scans),known=[...initial,...retest],blind=[...replay(east,live.east),...replay(west,live.west)]
 const clean=[...ec,...wc].map(x=>({...x,raw:'Not run',result:'Not run',why:'OCR cleanup only',gaps:[],exceptions:[]})),ok=x=>!!x.second,paired=known.filter(ok),newRows=blind.filter(ok),baseline=before.filter((x,i)=>ok(known[i]))
 initial.forEach((x,i)=>x.previous=before[i]);known.forEach((x,i)=>x.previous=before[i])
 const fixed=count(paired,x=>x.previous.result==='Extra hold'&&x.result==='Match'),added=count(paired,x=>x.previous.result!=='Extra hold'&&x.result==='Extra hold')
 const diff=count(blind,x=>x.differences.length),flags=count(blind,x=>x.uncertain.length)
 const bar=(name,a)=>`<div class="panel"><b>${name}</b><p><strong>${summary(a).raw.Match}/${a.length}</strong> exact reviewer routes</p><div class="meter">${['Match','Extra hold','Missed hold','Too low','Too high','Unavailable'].map((k,i)=>`<div class="${i===0?'ok':i===1?'hold':'bad'}" style="width:${summary(a).raw[k]*100/a.length}%"></div>`).join('')}</div><p>${count(a,risk)} missed holds or low referrals · ${summary(a).raw['Extra hold']} extra holds</p></div>`
 app.innerHTML=`<small>TARNFIELD &nbsp; / &nbsp; LYZR STUDIO &nbsp; / &nbsp; RECORDED EVALUATION</small>
 <h1>1,000 cases · partial Studio run</h1>
 <p><strong>Studio returned HTTP 402. ${paired.length+newRows.length} of 1,000 cases have valid answers from both agents.</strong> Scores exclude missing pairs. The completed subset may be biased. Cleanup is offline only.</p><p>600 familiar files and 400 new simulated scans. Half of each group requires a hold. The reviewer receives computed evidence and authority checks. Final routes also enforce minimum authority and evidence safeguards.</p>
 <div class="bars">${bar('Previous · matched files',baseline)}${bar('Revised · matched files',paired)}</div>
 <section class="panel" id="scores"><h2>Where the decisions changed</h2>
 <p>${fixed} of ${count(baseline,x=>x.result==="Extra hold")} comparable prior unnecessary holds reached the correct signer. ${added} new extra holds appeared on the familiar files.</p>
 <table><thead><tr><th>Set · decision</th><th>Exact</th><th>Extra hold</th><th>Missed hold</th><th>Too low</th><th>Too high</th><th>Unavailable</th></tr></thead><tbody>${score("Previous "+baseline.length,baseline)}${score("Revised "+paired.length,paired)}${score("New "+newRows.length,newRows)}</tbody></table>
 <p>Green · exact reviewer routes / gold · extra holds / rust · other outcomes. ${summary(known).valid+summary(blind).valid} valid pairs across 1,000 cases. Unanswered requests default to manual review and are excluded above.</p></section>
 <section class="panel"><h2>What changed after OCR?</h2><p>Original scans matched all 11 normalized reference fields on 185/200 pages before and ${200-count(retest,x=>x.differences.length)}/200 after margin cleanup. On the new set, ${400-diff}/400 pages matched all fields on first pass. After punctuation cleanup, ${400-count(clean,x=>x.differences.length)}/400 matched. Cleanup is a separate retest on the same pages. ${flags} pages triggered parser checks, including intentional omissions.</p>
 <p>New cases use fresh seeds after a failed preflight on related layouts. The parser learned to ignore a history instruction. These are unseen instances of known field types and layout families, with simulated fax, email and two-column paperwork. No real client records.</p></section>
 <div class="switch"><button id="blind">New 400</button><button id="clean">Offline OCR cleanup</button><button id="known">Revised 600</button><button id="retest">Original scans</button><button id="initial">First 400</button></div>
 <div class="filters" id="filters"></div><div class="grid2 section"><section><p id="count" aria-live="polite"></p><div class="list"></div></section><section class="panel detail"></section></div>
 <section class="panel"><h2>What this measures</h2><p>Code reconciles evidence and gives the reader a checklist and proposed source fragment. The reviewer receives the reader flag, unresolved defects, referral reasons, threshold comparisons and verified value when available. These are assisted agents. The final gate uses the same structured source logic. A matching quote can be unrelated to the decisive fact. Human sign-off remains required.</p>
 <p><a href="east.zip">East PDFs</a> · <a href="west.zip">West PDFs</a> · <a href="thousand-result.json">Responses</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53205103104">Live run</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench">Code and method</a></p></section>`
 function select(a){
  const scan=a===blind||a===retest||a===clean
  for(const [id,d] of Object.entries({known,initial,blind,retest,clean}))$('#'+id).setAttribute('aria-pressed',String(d===a))
  const filters=a===clean?{'All cases':()=>true,'OCR difference':x=>x.differences.length,'Parser flagged':x=>x.uncertain.length}:{'All cases':()=>true,'Unavailable':x=>!ok(x),'Reviewer missed or too low':risk,'Reviewer extra hold':x=>x.raw==='Extra hold','Final extra hold':x=>ok(x)&&x.result==='Extra hold','Final mismatch':x=>ok(x)&&x.result!=='Match','Gate intervened':x=>ok(x)&&x.final!==x.second?.route,...(scan?{'OCR difference':x=>x.differences.length,'Parser flagged':x=>x.uncertain.length}:{'Prior unnecessary holds':x=>x.previous.result==='Extra hold','New missed or too low':x=>risk(x)&&!risk(x.previous),'Original 200':x=>x.id.startsWith('X'),'PDF and Excel 200':x=>x.id.startsWith('D')})}
  $('#filters').innerHTML=`<select aria-label="Outcome" id="out">${Object.entries(filters).map(([k,f])=>`<option value="${k}">${k} (${count(a,f)})</option>`).join('')}</select><select id="family" aria-label="Scenario"><option value="">All scenarios</option>${[...new Set(a.map(x=>x.family))].sort().map(k=>'<option>'+esc(k)+'</option>').join('')}</select><input type="search" aria-label="Search case" placeholder="ID or text">`
  function render(){
   const list=a.filter(filters[$('#out').value]).filter(x=>(!$('#family').value||x.family===$('#family').value)&&(x.id+' '+x.text+' '+(x.ocr||'')).toLowerCase().includes($('input').value.toLowerCase()))
   $('#count').textContent=list.length+' of '+a.length+' cases'
   $('.list').innerHTML=list.map(x=>`<button>${x.id} · ${esc(x.family)}<br>Reviewer ${x.raw} · Final ${x.second?x.result:'Unscored'}</button>`).join('')
   $('.list').scrollTop=0
   const buttons=[...$('.list').querySelectorAll('button')]
   $('.detail').textContent='No cases match these filters.'
   buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)))
    for(const a of app.querySelectorAll('.files a'))URL.revokeObjectURL(a.href)
    const x=list[i]
    $('.detail').innerHTML=`<h2>${x.id} · ${esc(x.family)}</h2><p class="pill">Expected ${x.expected} · Final ${x.second?x.final:'Unscored'}</p>
    ${x.ocr?`<div class="files"></div><p>${esc(x.layout)} · OCR differences: ${esc(x.differences.join(', ')||'none')} · Flagged: ${esc(x.uncertain.join(', ')||'none')}</p>`:`<p>Previous reviewer · ${esc(x.previous.second?.route)}</p>`}
    <article>Reader · ${esc(x.first?.flag)}<p>“${esc(x.first?.evidence)}”</p></article>
    <article><b>Reviewer · ${esc(x.second?.route)}</b><p>${esc(x.second?.reason||x.error||"Offline only")}</p></article>
    <article>Final · ${esc(x.why)}<p>${esc([...x.gaps,...x.exceptions].join(' '))}</p></article>
    ${x.ocr?`<details open><summary>OCR after normalization</summary><pre>${esc(x.ocr)}</pre></details>`:''}
    <details><summary>Normalized source</summary><pre>${esc(x.text.replaceAll(' ; ','\n'))}</pre></details>`
    if(x.ocr)files(x.id,$('.files'))
   })
   buttons[0]?.click()
  }
  app.querySelectorAll('select,input').forEach(el=>el.oninput=render);render()
 }
 $('#clean').onclick=()=>select(clean);$('#initial').onclick=()=>select(initial);$('#retest').onclick=()=>select(retest);$('#blind').onclick=()=>select(blind);$('#known').onclick=()=>select(known);select(blind)
}
main().catch(()=>app.textContent='Unable to verify all sets. Please reload.')
