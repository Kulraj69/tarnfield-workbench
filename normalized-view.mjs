import{suite,score200,tally}from'./bench200.mjs'
const app=document.querySelector('#app'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
async function capture(file){
 const response=await fetch(file)
 if(!response.ok)throw Error(file)
 const r=await response.json()
 if(r.results.length!==200||r.results.some((x,i)=>x.id!==suite[i].id||[x.first,x.second].some(v=>v&&v.id!==x.id)))throw Error('Invalid case order')
 return score200(r.results)
}
let old,now
try{[old,now]=await Promise.all(['bench200-result.json','normalized-result.json'].map(capture))}
catch(e){app.textContent='Could not verify both records. Reload to retry.';throw e}
const pairs=now.map((x,i)=>({...x,prior:old[i]}))
const totals=[old,now].flatMap(data=>['rawOutcome','gatedOutcome'].map(k=>tally(data,k)))
const keys=Object.keys(totals[0])
const extra=x=>x.gatedOutcome==='Extra hold',fixed=x=>extra(x.prior)&&x.gatedOutcome==='Match'
const filters={'All files':()=>true,'Hold corrected':fixed,'Still held unnecessarily':x=>extra(x)&&extra(x.prior),'New extra hold':x=>extra(x)&&!extra(x.prior),'Any current mismatch':x=>x.gatedOutcome!=='Match','Lost a match':x=>x.prior.gatedOutcome==='Match'&&x.gatedOutcome!=='Match','Gate changed route':x=>x.final!==x.second?.route,'Missed hold or too low':x=>['Missed hold','Too low'].includes(x.gatedOutcome),'Reader flag mismatch':x=>x.first?.flag!==x.expectedFlag}
const bar=(label,n,color)=>`<div class="pair"><span>${esc(label)}</span><div class="meter"><div class="${color}" style="width:${n}%"></div></div><b>${n}/100</b></div>`
const families=[...new Set(now.map(x=>x.family))]
app.innerHTML=`<small>LYZR STUDIO &nbsp; / &nbsp; PAIRED REPLAY &nbsp; / &nbsp; 200 SYNTHETIC FILES</small>
<h1>Which files can move forward?</h1>
<p>100 files need a hold. The other 100 need a human signer. Compare the same files before and after giving the reviewer computed source checks and separating missing evidence from signing authority.</p>
<div class="matrix section">${['Extra hold','Missed hold','Too low','Match'].map((k,i)=>`<div class="panel">${['Unnecessary holds','Missed holds','Under-referrals','Exact routes'][i]}<div class="score">${totals[1][k]} → ${totals[3][k]}</div>After safeguards</div>`).join('')}</div>
<div class="grid2"><section class="panel"><h2>Holds on complete files</h2>${bar('Original',totals[1]['Extra hold'],'hold')}${bar('Rerun',totals[3]['Extra hold'],'ok')}
<p>${pairs.filter(fixed).length} previous holds now reach the correct signer. ${pairs.filter(filters['New extra hold']).length} new unnecessary holds appeared.</p>
<p>Reader returned ${now.filter(x=>x.first).length}/200. Reviewer returned ${now.filter(x=>x.second).length}/200. Exact source quotes appeared in ${now.filter(x=>x.first?.evidence&&x.text.includes(x.first.evidence)).length}/200. A matching quote alone cannot prove the reasoning.</p></section>
<section class="panel"><h2>Agent vs final route</h2><table><thead><tr><th>Outcome</th><th colspan="2">Original</th><th colspan="2">Rerun</th></tr><tr><th></th><th>Agent</th><th>Final</th><th>Agent</th><th>Final</th></tr></thead><tbody>${keys.map(k=>`<tr><td>${esc(k)}</td>${totals.map(t=>'<td>'+t[k]+'</td>').join('')}</tr>`).join('')}</tbody></table><p>Final routes retain the same evidence checks and minimum signer level. A hold takes precedence over routing.</p></section></div>
<h2 class="section">Inspect a decision</h2>
<div class="filters"><select aria-label="Outcome" id="outcome">${Object.entries(filters).map(([k,f])=>`<option value="${k}">${k} (${pairs.filter(f).length})</option>`).join('')}</select><select aria-label="Scenario" id="family"><option value="">All scenarios</option>${families.map(k=>'<option>'+esc(k)+'</option>').join('')}</select><input type="search" aria-label="Find case" placeholder="Case ID or source text"></div>
<div class="grid2 section"><section><p id="count" aria-live="polite"></p><div class="list"></div></section><section class="detail panel"></section></div>
<section class="panel"><h2>How to read this result</h2><p>Two Studio agents in 20 batches of ten. The reader sees the original text only. The reviewer gets a compact summary with threshold comparisons and the reader flag. The preprocessing and safeguards share structured source logic. This measures the combined workflow on known fixtures, with no independent holdout or PDF extraction. Neither run authorizes binding or sending a response.</p>
<p>Intermediate trial · Giving the reader computed notes led to just 30/200 verbatim quotes and 86 unnecessary holds. <a href="summary-trial.json">Trial JSON</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53142089194">Trial log</a></p><p>A second trial returned only 150 valid pairs. The final run restores the original reader prompt and retries malformed batches up to twice. <a href="first-attempt.json">Incomplete trial JSON</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53142336509">Incomplete run</a></p><p><a href="benchmark200.html">Original study</a> · <a href="normalized-result.json">Rerun JSON</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53142533777">Run log</a> · <a href="https://github.com/Kulraj69/tarnfield-workbench/blob/main/scripts/normalized.mjs">Inputs and prompts</a></p></section>`
const $=s=>app.querySelector(s)
function render(){
 const rows=pairs.filter(filters[$('#outcome').value]).filter(x=>(!$('#family').value||x.family===$('#family').value)&&(x.id+' '+x.text).toLowerCase().includes($('input').value.toLowerCase()))
 $('#count').textContent=rows.length+' of 200 files'
 $('.list').innerHTML=rows.map(x=>`<button><b>${x.id}</b> · ${esc(x.family)}<br>${x.prior.final} → ${x.final} · ${x.gatedOutcome}</button>`).join('')
 const buttons=[...$('.list').querySelectorAll('button')]
 $('.detail').textContent='No cases match these filters.'
 buttons.forEach((b,i)=>b.onclick=()=>{
 const x=rows[i]
 buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)))
 $('.detail').innerHTML=`<h2>${x.id} · ${esc(x.family)}</h2><p>Expected ${x.expectedFlag} / ${x.expected} · Minimum route ${x.floor}</p>${[x.prior,x].map((v,j)=>`<article><b>${j?'Rerun':'Original'} · ${v.gatedOutcome}</b><p>Reader ${esc(v.first?.flag)} · “${esc(v.first?.evidence)}”</p><p>Reviewer ${esc(v.second?.route)} · ${esc(v.second?.reason||v.error)}</p><strong>Final ${v.final}</strong> · ${esc(v.why)}</article>`).join('')}<details><summary>Original source text</summary><pre>${esc(x.text)}</pre></details>`
 })
 buttons[0]?.click()
}
app.querySelectorAll('select,input').forEach(el=>el.oninput=render)
render()
