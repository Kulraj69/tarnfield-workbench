import {showPage,icon} from './navigation.mjs'
import {route,filters,visible,bucket} from './inbox.mjs'
import {reviewCheck,measurements,retest,summarizeRun,label,examples,score} from './studio.mjs'
let studio=location.hash==='#studio',selected='M12',filterRun='all',page=location.hash.slice(1)||'overview',focusEvidence=null
import {compareChecks} from './evaluation.mjs'
import {cases} from './cases.mjs'
import {run,initial,apply,roles,people,cash,tier,labels,header,asOf} from './core.mjs'
import {readFile} from './files.mjs'
import {evidenceStudio,wireEvidence} from './evidence.mjs'
import {ledger,verifyLedger,events,outcomeTypes} from './ledger.mjs'
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key='tarnfield.v2',app=$('app'),dlg=$('dlg')
let saved=localStorage.getItem(key),list=saved?JSON.parse(saved):cases.map(initial)
let id=list[0].id,tab=page==='evidence'?'Sources':'Review',filter='all',search='',showAll=false,lab=page==='lab',timer
const file=()=>list.find(c=>c.id===id)
const notify=s=>{clearTimeout(timer);$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',3500)}
const badge=(s,cl='')=>'<span class="tag '+cl+'">'+esc(s)+'</span>'
const btn=(s,k,cl='')=>'<button data-act="'+esc(k)+'" class="'+cl+'">'+esc(s)+'</button>'
const bar=(x,m,cl='')=>'<div class="bar '+cl+'"><i style="width:'+Math.min(100,100*(x||0)/(m||1))+'%"></i></div>'
const metric=(name,value)=>'<div class="metric"><span>'+esc(name)+'</span><strong>'+esc(value)+'</strong></div>'
const stage=(c,a)=>c.stage!=='Intake'?c.stage:a.gaps.length?'Needs evidence':a.target>1?'Refer candidate':'Ready to check'
const status=(c,a)=>badge(stage(c,a),c.stage==='Intake'&&a.gaps.length?'warn':c.stage==='Review'?'':'good')
const panel=s=>'<section class="panel"><div class="pad">'+s+'</div></section>'
const tools=s=>'<div class="tools">'+s+'</div>'
const row=(a,b)=>'<div class="row">'+a+b+'</div>'
const guideText='<p>Client limits apply to total insured value. An underwriter can quote through $10M, a senior through $50M. The chief handles larger files. All appetite exceptions require referral regardless of value.</p><p>For this demo we refer cold storage, woodworking, uncertain operations, selected hazard words, states outside OH, OR or WA, nonstandard construction, three or more claims, or GL limits above $2M. Accepted construction is masonry, steel or concrete. These are sample rules. No automatic decline.</p>'
const stars=new Set(JSON.parse(localStorage.getItem('tf-stars')||'[]'))
let order=localStorage.getItem('tf-order')||'old',layout=localStorage.getItem('tf-view')||'list'
const action=(k,i,title,active=false)=>'<button class="square" data-act="'+k+'" aria-label="'+esc(title)+'" title="'+esc(title)+'" '+(active?'aria-pressed="true"':'')+'>'+icon(i)+'</button>'
const starButton=c=>action('star:'+c.id,'star',(stars.has(c.id)?'Unstar ':'Star ')+c.name,stars.has(c.id))
const assessed=()=>list.map(c=>({c,a:run(c)}))
const currentRows=()=>visible(assessed(),page==='starred'?'starred':filter,search,order,stars)
const initials=c=>'<i class="initials hue'+(list.indexOf(c)%7)+'">'+esc(c.name.split(/\s+/).filter(x=>x!=='&').slice(0,2).map(x=>x[0]).join('').toUpperCase())+'</i>'
function stateLabel(c,a){
 const k=bucket(c,a)
 const title=k==='closed'?c.stage:k==='ready'&&a.target>1?'Referral needed':k==='ready'?'Ready to prepare':filters[k]
 return '<span class="state '+(k==='ready'&&a.target>1?'refer':k)+'">'+title+'</span>'
}
function render(){
 showPage(page,['desk','evidence'].includes(page)?file():null)
 if(page==='overview'||page==='starred')return inbox()
 if(page==='ledger')return ledgerView()
 if(studio)return studioView()
 if(lab)return pilot()
 app.innerHTML='<main id="main" class="casefile"></main>'
 detail()
}
function inbox(){
 const data=assessed(),starred=page==='starred'
 const summaries=[['all','inbox','All submissions'],['gap','alert','Needs evidence'],['ready','check','Ready to prepare'],['review','clock','In review']]
 const counts=k=>k==='all'?data.length:data.filter(({c,a})=>bucket(c,a)===k).length
 app.innerHTML=`<main class="inbox-page">
 <div class="headline"><div><h1>${starred?'Starred submissions':'Submission inbox'}</h1><p class="sub">${starred?'Files you saved for follow-up.':'Review incoming broker files and route them to the right underwriter.'}</p></div>
 <div class="tools"><button data-act="sweep" id="sweep">${icon('verify')}<span id="batch-count">Check files</span></button><button class="primary" data-act="new">${icon('plus')}New submission</button></div></div>
 ${starred?'':'<div class="totals">'+summaries.map(([k,i,n])=>`<button class="total ${k}" data-act="show:${k}" aria-pressed="${filter===k}"><span class="tile">${icon(i,20)}</span><span>${n}<strong>${counts(k)}</strong></span></button>`).join('')+'</div>'}
 <section class="records"><div class="toolbar"><div class="searchbox">${icon('search',17)}<input id="search" type="search" aria-label="Search submissions" placeholder="Search insured, ID or broker" value="${esc(search)}"></div>
 ${starred?'':'<select id="filter" aria-label="Filter by status">'+Object.entries(filters).filter(([k])=>k!=='starred').map(([k,t])=>'<option value="'+k+'">'+(k==='all'?'All statuses':t)+' ('+counts(k)+')</option>').join('')+'</select>'}
 <div class="sortbox">${icon('sort',16)}<select id="order" aria-label="Sort submissions"><option value="old">Oldest first</option><option value="new">Newest first</option><option value="name">Insured A–Z</option></select></div>
 <div class="switcher">${action('layout:list','list','List view',layout==='list')}${action('layout:grid','grid','Grid view',layout==='grid')}</div></div>
 <div id="results"></div><div class="footnote"><span id="count" role="status"></span><span>Sample ages at intake</span></div></section></main>`
 if(!starred){$('filter').value=filter;$('filter').onchange=e=>{filter=e.target.value;remember();queue()}}
 $('search').oninput=e=>{search=e.target.value;remember();queue()}
 $('order').value=order;$('order').onchange=e=>{order=e.target.value;localStorage.setItem('tf-order',order);queue()}
 queue()
}
function remember(){
 const args=new URLSearchParams()
 if(filter!=='all'&&page!=='starred')args.set('status',filter)
 if(search)args.set('q',search)
 history.replaceState(null,'','#'+page+(args.size?'?'+args:''))
 sessionStorage.setItem('tf-return',location.hash)
}
function queue(){
 const items=currentRows()
 const n=items.filter(({c})=>c.stage==='Intake').length
 $('batch-count').textContent=n?'Check '+n+' file'+(n===1?'':'s'):'No intake files'
 $('sweep').disabled=!n
 $('sweep').title='Check only visible files still in intake'
 $('count').textContent=items.length+' of '+list.length+' submissions'
 document.querySelectorAll('.total').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act==='show:'+filter))
 const head='<div class="listhead"><span></span><span>Insured</span><span>Broker</span><span>Coverage</span><span>Status</span><span>Age</span><span></span></div>'
 $('results').className=layout
 $('results').innerHTML=items.length?head+items.map(({c,a})=>`<div class="record">${starButton(c)}<a href="#desk/${c.id}" class="record-open"><span class="company">${initials(c)}<span><b>${esc(c.name)}</b><small>${esc(c.id)} · ${esc(a.a.State||'State pending')}</small></span></span><span class="broker">${esc(c.broker)}</span><span class="coverage">${esc(a.a.Coverage||'Unconfirmed')}</span><span>${stateLabel(c,a)}</span><span class="age">${c.wait}h</span>${icon('next',16)}</a></div>`).join(''):'<div class="empty">'+icon('inbox',31)+'<h2>'+(page==='starred'&&!search?'No starred files yet':'No matching submissions')+'</h2><p>'+(page==='starred'&&!search?'Select the star beside any insured to save it here.':'Try a different search or status.')+'</p>'+btn(page==='starred'&&!search?'Go to inbox':'Clear filters','clear')+'</div>'
}
function caseTools(c){
 const back=new URLSearchParams(sessionStorage.getItem('tf-return')?.split('?')[1]||'')
 const rows=visible(assessed(),sessionStorage.getItem('tf-return')?.startsWith('#starred')?'starred':back.get('status')||'all',back.get('q')||'',order,stars)
 const set=rows.some(x=>x.c.id===c.id)?rows:visible(assessed(),'all','',order,stars)
 const index=set.findIndex(x=>x.c.id===id)
 return '<div class="case-nav"><button data-act="back-inbox">'+icon('prev',15)+'Back to inbox</button><div class="tools">'+starButton(c)+'<select aria-label="Switch submission" id="file-select">'+list.map(x=>'<option value="'+x.id+'" '+(x.id===id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>'+[[-1,'prev','Previous'],[1,'next','Next']].map(([n,i,t])=>'<button class="square" aria-label="'+t+' submission" title="'+t+' submission" '+(set[index+n]?'data-act="case:'+set[index+n].c.id+'"':'disabled')+'>'+icon(i)+'</button>').join('')+'</div></div>'
}
function detail(){
 const c=file(),a=run(c),v=a.values,g=a.gaps.length
 const possible=v&&!v.totals.includes(null)&&tier(v.totals[0])!==tier(v.totals[1])
 let headline=possible?'The totals straddle the '+(Math.min(...v.totals)<=10000000?'$10M':'$50M')+' authority limit':v?.net===0&&v.issues.length?'The totals match. The locations don’t.':g?'Evidence needed before review':a.target>1?'A person must refer this file':'Ready for a human review'
 let why=possible?'The value alone points to two different authority levels. Confirm the amount before routing. Any appetite exception still requires referral.':v?.net===0&&v.issues.length?'Equal and opposite differences disappear in the total. Verify each site with the broker before recording a value.':g?a.gaps[0]:[...a.exceptions,a.target>1?'Required authority is '+roles[a.target]+'.':'All required checks passed. Confirm the source documents and the business classification.'].join(' ')
 let actions=btn('Revise file','edit')
 if(c.stage==='Intake')actions+=g?btn('Request evidence','Request','primary'):btn('Verify & prepare','Prepare','primary')
 if(c.stage==='Waiting on broker')actions+=btn('Add broker reply','reply','primary')
 if(c.stage==='Review')actions+=btn('Record decision','decide','primary')
 if(['Quote','Decline'].includes(c.stage))actions+=btn('Record outcome','outcome','primary')+btn('Export record','export')
 const totals=a.property?metric('Application total',cash(v?.totals[0]))+metric('Schedule total',cash(v?.totals[1])):metric('Annual sales',cash(Number(a.a['Annual sales'])||null))+metric('GL limit',cash(Number(a.a['GL limit'])||null))
 const title=row('<div class="case-title"><span class="mono">'+c.id+' / V'+c.revision+' · '+roles[c.owner].toUpperCase()+'</span><h1>'+esc(c.name)+'</h1><p class="sub">'+esc(c.broker)+' · '+esc(a.a.Coverage||'Coverage unknown')+' · '+esc(a.a.State)+' · '+c.wait+'h old</p></div>',tools(actions))
 if(c.stage==='Review'){headline=roles[c.owner]+' review · '+people[c.owner];if(c.owner>=a.target&&a.target>1)why='Referral received. Review the evidence and record your own decision.'}
 if(c.stage==='Waiting on broker'){headline='Waiting on the broker';why='The request is in the simulated outbox. Add a reply to reopen intake and run all checks again.'}
 if(['Quote','Decline'].includes(c.stage)){const decision=c.history.findLast(h=>['Quote','Decline'].includes(h.request.kind));headline=c.stage+' recorded by '+decision.actor;why=decision.request.note}
 const boxes='<section class="panel"><div class="metrics">'+totals+metric('Current stage',stage(c,a))+'</div><div class="call '+(g?'':'clear')+'"><span class="alert">'+(g?'!':'✓')+'</span><div><h2>'+esc(headline)+'</h2><p>'+esc(why)+'</p></div></div></section>'
 const tabs='<div class="tabs">'+['Review','Sources','Agent trace','Audit'].map(t=>'<button aria-pressed="'+(tab===t)+'" data-act="tab:'+t+'">'+(t==='Sources'?'Evidence Studio':t)+(t==='Audit'?' ('+c.history.length+')':'')+'</button>').join('')+'</div>'
 $('main').innerHTML=caseTools(c)+title+(tab==='Review'?boxes:'')+tabs+({'Review':review,'Sources':sources,'Agent trace':trace,'Audit':audit}[tab])(c,a)+'<p class="meta">Sandbox as of '+asOf+' · Local browser storage · Synthetic data only · No emails, quotes or policies are issued.</p>'
 $('file-select').onchange=e=>handle('case:'+e.target.value)
 if(tab==='Sources'){wireEvidence(c,a,focusEvidence);focusEvidence=null}
}
function review(c,a){
 const v=a.values
 let out=''
 if(v){
  const rows=v.issues.length&&!showAll?v.issues:v.rows
  const max=Math.max(...v.rows.flatMap(r=>[r.x,r.y]))
  out+='<section class="panel"><div class="pad">'+row('<div><h2>Value reconciliation</h2><p class="sub">'+v.issues.length+' difference'+(v.issues.length===1?'':'s')+' across '+v.sites.length+' site'+(v.sites.length===1?'':'s')+' · USD</p></div>',v.issues.length?btn(showAll?'Only differences':'All '+v.rows.length+' checks','toggle'):badge('Matched','good'))+'</div><div class="scroll"><table><thead><tr><th>Site</th><th>Exposure</th><th>Application</th><th>Schedule</th><th>Difference</th><th>Source</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r.site+'</td><td>'+r.field+'</td><td>'+cash(r.x)+bar(r.x,max)+'</td><td>'+cash(r.y)+bar(r.y,max,'alt')+'</td><td class="'+(r.issue?'delta':'')+'">'+(r.delta===null?r.issue:r.delta===0?r.issue||'Match':(r.delta>0?'+':'−')+cash(Math.abs(r.delta)))+'</td><td>'+btn('Lines '+r.lines.map(i=>i||'–').join(' / '),'proof:'+v.rows.indexOf(r))+'</td></tr>').join('')+'</tbody></table></div></section>'
 }
 out+=panel(row('<h2>Preparation note</h2>',badge(a.recommendation,a.gaps.length?'warn':''))+'<div class="prompt">'+esc(c.docs.note)+'</div><p>'+esc(a.ml.label)+' · '+(a.property?(a.tiv==null?'Value pending confirmation':'Verified value '+cash(a.tiv)):'GL only')+' · '+(a.age===null?'Claims unverified':esc(a.loss.Claims)+' claims, report '+a.age+' days old')+'</p><p class="sub">'+esc(a.exceptions.join(' ')||'No exception detected in the fields supplied.')+'</p>'+(a.draft?'<details '+(!v?.issues.length?'open':'')+'><summary>Broker draft · '+a.gaps.length+' checks</summary><div class="prompt">'+esc(a.draft)+'</div></details>':'')+'<details><summary>Authority and appetite guide</summary>'+guideText+'</details>')
 const check=reviewCheck(c,a),m=check.recording
 out+=m?panel(row('<h2>Lyzr Studio · saved run</h2>',badge(check.disagreement?'Review disagreement':'Route agrees',check.disagreement?'warn':'good'))+'<p class="sub">Original summary · 1 Jan 2027 · No live call</p><p>Evidence Reader · <b>'+esc(m.flag)+'</b> · “'+esc(m.evidence)+'”</p><p>Referral Reviewer · <b>'+label[m.route]+'</b> · '+esc(m.reason)+'</p><p>Independent check · <b>'+label[check.required]+'</b>. '+(check.disagreement?'Reconcile the conflict before handoff. ':'')+'A person must confirm the evidence.</p><br>'+btn('Inspect Studio run','studio:'+c.id)):panel('<h2>Local checks only</h2><p>No Studio result applies to this revision. Prior results stay with the original file.</p>')
 return out
}
const files={form:'application.pdf',loss:'claims.pdf',sheet:'values.xlsx',note:'cover.txt'}
function sources(c,a){return evidenceStudio(c,a)+(cases.some(x=>x.id===c.id)?'<div class="tools" style="margin-bottom:16px">'+btn('Restore original source text','reload')+'</div>':'')}
function trace(c,a){return panel(row('<h2>How the file was prepared</h2>',btn('Run checks again','run'))+'<p class="sub">Live browser computation · '+esc(a.guide)+'</p><br>'+a.trace.map(t=>'<div class="entry"><small>'+esc(t.agent)+'</small><h3>'+esc(t.tool)+'</h3><p>'+esc(t.result)+'</p></div>').join('')+'<details open><summary>How the classifier works</summary><p>Nearest-centroid text model trained on 15 synthetic phrases. The best match scores '+a.ml.score.toFixed(2)+' by cosine similarity. This is not a probability. Low margins trigger referral. A rule engine checks authority separately. No hosted LLM is called.</p></details>'+guideText)}
function audit(c,a){
 return panel(row('<h2>Decision history</h2>',btn('Export JSON','export'))+'<p class="sub">Role simulation · The policy stand-in creates a new record for each prepared revision. Old evidence remains available.</p><br>'+[...c.history].reverse().map(h=>'<div class="entry"><small>'+esc(h.at)+' · v'+h.request.revision+'</small><h3>'+esc(h.actor)+' · '+h.request.kind+(h.request.outcome?' · '+esc(h.request.outcome):'')+(h.to?' to '+h.to:'')+'</h3><p>'+esc(h.request.note)+'</p><details><summary>Evidence and advice · '+esc(h.assessment.recommendation)+'</summary><pre>'+esc(JSON.stringify({sources:h.sources,assessment:h.assessment},null,2))+'</pre></details>'+(h.record?'<details><summary>Policy record · '+esc(h.record.id)+'</summary><pre>'+esc(JSON.stringify(h.record,null,2))+'</pre></details>':'')+'</div>').join('')+'<div class="entry">Received from '+esc(c.broker)+' · synthetic inbox</div>')
}
function modal(title,html,confirm,ok='Confirm'){
 dlg.innerHTML=row('<h2 id="title">'+esc(title)+'</h2>',btn('Close','close','link'))+html+'<p role="alert" id="error"></p>'+(confirm?'<button id="ok" class="primary">'+ok+'</button>':'')
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 if(confirm)$('ok').onclick=async()=>{const b=$('ok');try{b.disabled=true;await confirm();if($('ok')===b)dlg.close()}catch(e){if($('ok')===b){$('error').textContent=e.message;b.disabled=false}}}
}
async function save(next){
 const persist=()=>{if(localStorage.getItem(key)!==saved)throw Error('Changes in another tab. Refresh before continuing.')
 const raw=JSON.stringify(next);localStorage.setItem(key,raw);saved=raw;list=next}
 if(navigator.locks)await navigator.locks.request(key,persist);else persist()
}
function dispatch(kind,c,role,note,docs,outcome){
 const e={id:c.id,key:crypto.randomUUID(),kind,revision:c.revision,role,note,docs,outcome}
 return save(list.map(x=>x.id===c.id?apply(x,{...e,studio:reviewCheck(c,run(c))}):x)).then(()=>{navigate('desk/'+id+(['Outcome','Quote','Decline'].includes(kind)?'/audit':''));notify(kind+' recorded locally')})
}
const rationale='<label for="reason">Reason for the record</label><textarea id="reason" placeholder="Explain the evidence and your judgment."></textarea>'
const verify='<label><input type="checkbox" id="verified"> I checked the sources, operations and limits.</label>'
function human(kind,c,a){
 const r=c.owner,required=r<a.target
 const dispute=reviewCheck(c,a).disagreement
 const decisions=kind==='decide'?[...(required?[]:['Quote','Decline']),...(r<3?['Refer']:[])]:[]
 const title={Prepare:'Prepare the policy record',decide:'Record a human decision',Request:'Review the broker request'}[kind]
 modal(title,'<p>'+esc(c.name)+' · v'+c.revision+' · '+people[r]+' ('+roles[r]+')</p>'+(kind==='Request'?'<p>Simulated outbox only. No email leaves this browser.</p><textarea rows="10" aria-label="Broker request" id="reason">'+esc(a.draft)+'</textarea>':'<div class="prompt">'+esc(c.docs.note)+'<br><br>'+esc(a.ml.label)+' · '+(a.property?cash(a.tiv):'GL only')+' · '+esc(a.a.Effective)+'\n'+esc(a.exceptions.join(' ')||'No appetite exception flagged.')+'\nMinimum signing authority · '+roles[a.target]+'</div>'+(decisions.length?'<label for="choice">Decision</label><select id="choice"><option value="">Choose a decision</option>'+decisions.map(x=>'<option value="'+x+'">'+(x==='Refer'?'Refer to '+roles[Math.max(r+1,a.target)]:x)+'</option>').join('')+'</select>':'')+rationale+verify+(dispute?'<label><input type="checkbox" id="resolved"> I checked the Studio disagreement and explained my reasoning above.</label>':'')),async()=>{
 if($('resolved')&&!$('resolved').checked)throw Error('Review the disagreement before proceeding.')
 if(kind!=='Request'&&!$('verified').checked)throw Error('Verify the source information first.')
 const k=decisions.length?$('choice').value:kind
 if(!k)throw Error('Select a decision.')
 const button=$('ok'),reason=$('reason').value.trim()
 const {investigate}=await import('./agents.mjs')
 const checked=await investigate(c,readSource)
 if(!dlg.open||button!==$('ok'))return
 if(!checked.rank)throw Error('Source hold. '+checked.reason+' Verify the evidence before continuing.')
 await dispatch(k,c,r,reason)
 },kind==='Request'?'Record request':kind==='Prepare'?'Hand to underwriter':'Record decision')
}
function edit(c,mode,docs=structuredClone(c.docs)){
 const fresh=mode==='new',orig=cases.find(x=>x.id===c.id)
 if(fresh){docs={note:'',form:'Insured: \nCoverage: Property + GL\nState: OH\nEffective: 2027-03-01\nYear built: \nConstruction: \nSprinklers: \nAnnual sales: \nGL limit: \n'+header+'\n'+c.id+',L1,,,',sheet:header+'\n'+c.id+',L1,,,',loss:''}}
 modal(fresh?'New submission · '+c.id:'Update evidence · '+c.id,`<p>Use synthetic data only. Paste text or import a text PDF, XLSX values, CSV or TXT. Check the extracted text before saving.</p>
 ${fresh?'<div class="row"><label>Broker<input id="broker" placeholder="Broker name"></label><button id="example">Use sample packet</button></div>':''}
 ${mode==='reply'&&orig&&c.revision===1?btn('Load sample correction','correct'):''}
 <p id="packet-status" role="status"></p>
 ${['form','sheet','loss','note'].map(k=>`<details class="packet" name="packet" ${k==='form'?'open':''}><summary>${labels[k]} <small id="count-${k}"></small></summary><input type="file" aria-label="Upload ${labels[k]}" data-file="${k}" accept=".pdf,.txt,.csv,.xlsx"><textarea aria-label="${labels[k]} text" rows="${k==='form'?10:4}" id="d${k}">${esc(docs[k])}</textarea></details>`).join('')}`+(fresh?'':rationale),async()=>{
  const input=Object.fromEntries(Object.keys(labels).map(k=>[k,$('d'+k).value.trim()]))
  if(fresh){
   const name=input.form.match(/^Insured:[ \t]*(.+)$/mi)?.[1].trim(),broker=$('broker').value.trim()
   if(!name||!broker){if(!name)$('dform').closest('details').open=true;$(broker?'dform':'broker').focus();throw Error('Set the insured name and broker.')}
   await save([...list,initial({id:c.id,name,broker,docs:input,wait:0})]);id=c.id;filter='all';search='';navigate('desk')
  }else await dispatch('Revise',c,0,$('reason').value.trim(),input)
 },fresh?'Run intake':'Save new revision')
 const counts=()=>{for(const k of Object.keys(labels)){
  const field=$('d'+k),val=field.value.trim()
  $('count-'+k).textContent=val?val.split('\n').length+(val.includes('\n')?' lines':' line'):'Empty'
  field.oninput=counts
 }}
 counts()
 if(fresh)$('example').onclick=()=>{
  const sample=cases.find(x=>x.id==='TC-1062')
  $('broker').value=sample.broker
  for(const [k,v] of Object.entries(sample.docs))$('d'+k).value=v.replaceAll(sample.id,c.id).replaceAll(sample.name,'Oakline Paper')
  counts();$('packet-status').textContent='Sample loaded. Review the four documents, then run intake.'
  $('example').disabled=true
 }
 const correct=dlg.querySelector('[data-act="correct"]')
 if(correct)correct.onclick=e=>{e.stopPropagation();handle('correct').then(()=>{counts();$('packet-status').textContent='Sample correction loaded. Review the changes before saving.'})}
 const submit=$('ok'),error=$('error'),inputs=[...dlg.querySelectorAll('input[type=file]')]
 inputs.forEach(input=>input.onchange=async()=>{if(!input.files.length)return
 const field=$('d'+input.dataset.file)
 submit.disabled=true;field.readOnly=true;inputs.forEach(i=>i.disabled=true)
 try{const raw=await readFile(input.files[0]);if(submit!==$('ok'))return
 field.value=raw;counts();error.textContent='';$('packet-status').textContent='Imported '+input.files[0].name
 }catch(e){error.textContent=e.message}finally{field.readOnly=false;submit.disabled=false;inputs.forEach(i=>i.disabled=false)}})
}
async function handle(k){
 const c=file(),a=run(c)
 if(k.startsWith('studio:')){selected=k.slice(7);filterRun='all';navigate('studio');return}
  if(k.startsWith('star:')){
  const target=k.slice(5)
  if(stars.has(target))stars.delete(target);else stars.add(target)
  localStorage.setItem('tf-stars',JSON.stringify([...stars]))
  const b=document.querySelector('[data-act="star:'+target+'"]')
  if(page==='starred')queue()
  else if(b){b.outerHTML=starButton(list.find(x=>x.id===target));document.querySelector('[data-act="star:'+target+'"]')?.focus({preventScroll:true})}
  return notify(stars.has(target)?'Saved to Starred':'Removed from Starred')
 }
 if(k==='back-inbox'){location.hash=sessionStorage.getItem('tf-return')||'#overview';return}
 if(k==='clear'){filter='all';search='';if(page==='starred')return navigate('overview');remember();return inbox()}
 if(k.startsWith('show:')){filter=k.slice(5);$('filter').value=filter;remember();return queue()}
 if(k.startsWith('layout:')){layout=k.slice(7);localStorage.setItem('tf-view',layout);return inbox()}
 if(k==='close')return dlg.close()
 if(k==='go-ledger')return navigate('ledger')
 if(k==='go-evidence')return navigate('evidence')
 if(k==='go-desk')return navigate('overview')
 if(k.startsWith('open:')){id=k.slice(5);filter='all';search='';return navigate('desk')}
 if(k==='outcome')return modal('Record downstream outcome','<p>Manual observation for this synthetic decision. It does not change or issue coverage.</p><label for="outcomeType">Observed status</label><select id="outcomeType"><option value="">Choose outcome</option>'+outcomeTypes.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>'+rationale,async()=>{await dispatch('Outcome',c,c.owner,$('reason').value.trim(),undefined,$('outcomeType').value)},'Append outcome')
 if(k==='sweep')return sweep()
 if(k.startsWith('case:')){if(dlg.open)dlg.close();id=k.slice(5);showAll=false;return navigate(page==='evidence'?'evidence':'desk')}
 if(k.startsWith('tab:')){
  const t=k.slice(4)
  return navigate(t==='Sources'?'evidence':'desk/'+id+({'Audit':'/audit','Agent trace':'/trace'}[t]||''))
 }
 if(k.startsWith('proof:')){
  const r=a.values.rows[Number(k.split(':')[1])]
  return navigate('evidence/'+id+'?doc='+(r.lines[0]?'form':'sheet')+'&line='+(r.lines[0]||r.lines[1]))
 }
 if(k==='toggle'){showAll=!showAll;return detail()}
 if(k==='run'){detail();return notify('Recomputed '+a.trace.length+' steps from the current evidence.')}
 if(k==='new')return edit({id:'TC-'+(2000+list.length),docs:{}},k)
 if(['edit','reply'].includes(k))return edit(c,k)
 if(k==='reload'){
  const orig=cases.find(x=>x.id===id),docs={}
  for(const x of Object.keys(labels)){
   if(!orig.docs[x]){docs[x]='';continue}
   const res=await fetch('./packets/'+id+'/'+files[x])
   if(!res.ok)throw Error('Original file unavailable.')
   docs[x]=await readFile(new File([await res.blob()],files[x]))
  }
  return edit(c,'edit',docs)
 }
 if(k==='correct'){
  if(a.values?.issues.length)$('dsheet').value=header+'\n'+c.docs.form.split(header+'\n')[1]
  $('dform').value=c.docs.form.replace(/Year built:[ \t]*\n/,'Year built: 2006\n')
  if(!c.docs.loss||a.age>90)$('dloss').value='Insured: '+c.name+'\nIssued: 2026-12-22\nHistory years: 5\nClaims: 0\nLoss detail: None reported'
  $('reason').value='Synthetic broker confirmation. Updated documents supersede the prior version.'
  return
 }
 if(k==='export'){
  const link=document.createElement('a');link.download=c.id+'-audit.json';link.href=URL.createObjectURL(new Blob([JSON.stringify({...c,current:run(c)},null,2)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);return
 }
 if(k==='reset')return modal('Reset local demo?','<p>This removes local edits and added files from this browser. Export any decision records first.</p>',async()=>{await save(cases.map(initial));stars.clear();localStorage.removeItem('tf-stars');id=list[0].id;sessionStorage.removeItem('tf-selected');navigate('overview')},'Reset sample cases')
 human(k,c,a)
}
document.addEventListener('click',e=>{const k=e.target.closest('[data-act]')?.dataset.act;if(k)handle(k).catch(e=>notify(e.message))})
function navigate(next){
 const dest=next==='desk'||next==='evidence'?next+'/'+id:next
 if(location.hash==='#'+dest)loadRoute()
 else location.hash=dest
}
function loadRoute(){
 if(dlg.open)dlg.close()
 const hash=location.hash.split('?')[0],args=new URLSearchParams(location.hash.split('?')[1])
 const r=route(hash,list,sessionStorage.getItem('tf-selected'))
 if(r.id!==id)showAll=false
 id=r.id;tab=r.tab;page=r.page;studio=page==='studio';lab=page==='lab'
 if(page==='overview'||page==='starred'){
  filter=Object.keys(filters).includes(args.get('status'))&&args.get('status')!=='starred'?args.get('status'):'all'
  search=args.get('q')||''
  sessionStorage.setItem('tf-return',location.hash||'#overview')
 }
 if(page==='desk'||page==='evidence'){
  sessionStorage.setItem('tf-selected',id)
  if(hash.split('/').length<2)history.replaceState(null,'','#'+page+'/'+id)
  const line=Number(args.get('line')),key=args.get('doc')
  if(page==='evidence'&&Object.hasOwn(labels,key)&&Number.isInteger(line)&&line>0)focusEvidence={key,line}
 }
 render();window.scrollTo(0,0)
}
window.addEventListener('hashchange',loadRoute)
function pilot(){
 app.innerHTML='<main class="lab"><small>UNDERWRITING OPERATIONS / PILOT DESIGN</small><h1>How much work could we give back?</h1><p class="sub">Dana’s estimates are a planning baseline. The sliders are hypotheses to test in shadow mode.</p><section class="panel"><div class="metrics">'+metric('Submissions / month','1,200')+metric('Assistant time / file','45 min')+metric('First response','3 days')+'</div><div class="pad">About 480 arrive incomplete and 360 fall outside appetite. These groups can overlap. About 400 receive quotes and 100 are won. The nine sample files are not a representative sample.</div></section><div class="two">'+panel('<h2>Try a workload scenario</h2><label>Complete file · <span id="v1"></span> min<input type="range" id="m1" min="5" max="60" value="15"></label><label>Incomplete file · <span id="v2"></span> min<input type="range" id="m2" min="5" max="75" value="30"></label><label>Adoption · <span id="v3"></span>%<input type="range" id="m3" min="0" max="100" value="75"></label>')+panel('<h2>Monthly capacity released</h2><output id="hours" class="big"></output><div id="bars"></div><p class="sub" id="calc"></p>')+'</div>'+panel('<h2>Test the queue before promising speed</h2><p>Measure elapsed working time from the first complete packet to a human response with a decision or a substantive status and named next step. Exclude automated acknowledgments. Track incomplete files separately from original receipt to a specific request. Preserve original age to expose starvation.</p><p>Compare oldest-first with separate complete and follow-up queues. Log assistant touch time, waiting time, underwriter time, rework and same-day response rate. Review files across both lines and referral tiers.</p><h3>Proposed stop rule</h3><p>Pause handoffs after one incorrect verified value, unauthorized decision or missing audit snapshot. Reconcile the source with a second reviewer before restarting. Do not infer sales uplift from hours saved.</p>')+'</main>'
 const tests=compareChecks(),faults=tests.filter(t=>!t.expected)
 const hits=k=>faults.filter(t=>!t[k]).length
 const verdict=x=>x?'Clear':'Hold'
 const score=k=>hits(k)+' of '+faults.length+' faults caught'
 document.querySelector('.lab').insertAdjacentHTML('beforeend',panel('<h2>Can we trust matching totals?</h2><p>Live regression check using Westbay Paper. Change one document while keeping its application fixed. Both methods must also accept two valid controls.</p><br>Totals alone · '+score('totalOnly')+bar(hits('totalOnly'),faults.length)+'Site and field checks · '+score('full')+bar(hits('full'),faults.length,'alt')+'<div class="scroll"><table><tr><th>Test</th><th>Expected</th><th>Total only</th><th>Desk</th></tr>'+tests.map(t=>'<tr><td>'+t.name+'</td><td>'+verdict(t.expected)+'</td><td>'+badge(verdict(t.totalOnly),t.totalOnly===t.expected?'good':'warn')+'</td><td>'+badge(verdict(t.full),t.full===t.expected?'good':'warn')+'</td></tr>').join('')+'</table></div><p class="sub">These deliberately constructed checks cover specific bugs. Field accuracy on real submissions remains unknown.</p>'))
 function calc(){const [a,b,c]=[1,2,3].map(i=>{const n=+$('m'+i).value;$('v'+i).textContent=n;return n})
 const saved=(45-(.6*a+.4*b))*20*c/100
 $('hours').textContent=saved.toFixed(1)+' h'
 const m=Math.max(900,900-saved)
 $('bars').innerHTML='Current · 900 h'+bar(900,m)+'Scenario · '+(900-saved).toFixed(1)+' h'+bar(900-saved,m,'alt')
 $('calc').textContent=(saved/9).toFixed(1)+' hours per assistant per month. Non-adopters stay at 45 minutes. This excludes training costs and downstream review time.'}
 [1,2,3].forEach(i=>$('m'+i).oninput=calc);calc()
}

const readSource=async(c,k)=>{
  if(!cases.some(x=>x.id===c.id)||c.revision>1||!c.docs[k])return c.docs[k]
  const response=await fetch('./packets/'+c.id+'/'+files[k],{cache:'no-store'})
  if(!response.ok)throw Error('Cannot read document.')
  return readFile(new File([await response.blob()],files[k]))
 }
async function sweep(){
 const batch=currentRows().map(x=>x.c)
 const {routeInbox}=await import('./agents.mjs')
 modal('Inbox review','<p id="busy">Reading source documents…</p><progress id="progress"></progress>')
 const busy=$('busy')
 const results=await routeInbox(batch,readSource,(i,n,c)=>{if(busy===$('busy')){$('progress').max=n;$('progress').value=i;$('busy').textContent='Reading '+c.name+' · '+(i+1)+' of '+n}})
 if(!dlg.open||$('busy')!==busy)return
 const holds=results.filter(x=>!x.rank).length
 modal('Local inbox review · '+results.length+(results.length===1?' file':' files'),'<p>Read original attachments for untouched cases and current text for revisions. Source mismatches come first, followed by complete files and broker follow-ups. Oldest first within each group.</p>'+row(badge(holds+(holds===1?' source hold':' source holds'),holds?'warn':'good'),badge(results.filter(x=>x.rank===1).length+' complete'))+results.map(r=>'<section class="panel pad">'+row('<b>'+esc(r.name)+'</b>',btn('Open '+r.id,'case:'+r.id))+'<p>'+esc(r.action)+' · '+esc(r.reason)+'</p><details><summary>See '+r.steps.length+' tool observations</summary>'+r.steps.map(s=>'<p class="sub">'+esc(s.tool)+' · '+esc(s.observation||s.result)+'</p>').join('')+'</details></section>').join('')+'<p class="sub">Read-only run. No broker requests or decisions were sent.</p>')
}

function studioView(){
 const b=summarizeRun(measurements),d=summarizeRun(retest)
 const metrics=(title,s)=>'<div class="study"><div class="row"><b>'+title+'</b><strong>'+s.routeMatches+' / '+s.count+'</strong></div><div class="strip">'+[s.routeMatches,s.extraHolds,s.tooLow,s.tooHigh].map(n=>'<span style="flex:'+n+'"></span>').join('')+'</div><small>'+s.extraHolds+' extra holds · '+s.tooLow+' too low · '+s.tooHigh+' too high</small></div>'
 const filtered=measurements.filter((m,i)=>filterRun==='all'||filterRun==='miss'&&(!m.match||!retest[i].match)||filterRun==='quote'&&!m.exact||filterRun==='desk'&&m.id.startsWith('TC'))
 if(!filtered.some(m=>m.id===selected))selected=filtered[0].id
 const i=measurements.findIndex(r=>r.id===selected),m=measurements[i],r=retest[i]
 const summary=x=>row('<b>'+label[x.route]+'</b>',badge(x.outcome,x.match?'good':'warn'))+'<p>'+esc(x.reason)+'</p>'+(x.flag!=='CLEAR'&&x.route!=='HOLD'?'<p class="delta">Bypassed the first agent’s flag.</p>':'')
 const local=location.origin==='http://127.0.0.1:8787'
 const excerpt=m.exact?m.text.split(m.evidence).map(esc).join('<mark>'+esc(m.evidence)+'</mark>'):esc(m.text)
 app.innerHTML='<main class="lab studio"><div class="row"><small>LYZR STUDIO / 01 JAN 2027</small>'+badge('Recorded responses')+'</div><h1>Where the agents disagreed</h1><p class="sub">35 synthetic inputs · Two Studio agents · GPT-5.4 mini · '+b.flagMatches+' correct evidence flags · '+b.exactSpans+' verbatim excerpts</p><section class="panel"><div class="two pad">'+metrics('Original routes',b)+metrics('Revised instruction',d)+'</div><div class="call"><div><h2>Two more matches, one more missed referral</h2><p>The retest also changed batch size. Both runs sent M12 below the required authority. The desk checks authority separately.</p></div></div></section>'+
 '<div class="runGrid"><section class="panel pad"><label for="scope">Browse results</label><select id="scope"><option value="all">All 35 inputs</option><option value="miss">Route errors in either run</option><option value="quote">Non-verbatim excerpts</option><option value="desk">Nine desk packets</option></select><div id="runs">'+filtered.map(x=>'<button data-run="'+x.id+'" aria-pressed="'+(selected===x.id)+'">'+row('<b>'+x.id+'</b>',badge(label[x.route],x.match?'good':'warn'))+'<small>'+esc(x.text.slice(0,47))+'…</small></button>').join('')+'</div></section>'+
 '<section class="panel pad">'+row('<h2>'+m.id+' · '+(m.id.startsWith('TC')?'Packet summary':'Broker thread')+'</h2>',badge('Expected · '+label[m.expected]))+'<div class="prompt">'+excerpt+'</div><h3>1 / Evidence Reader</h3><p>'+m.flag+' · Expected '+m.expectedFlag+'</p><p>“'+esc(m.evidence)+'”</p><p class="sub">'+(m.exact?'Exact text highlighted above.':'Verbatim check failed. Inspect the source.')+'</p><hr><h3>2 / Referral Reviewer</h3><div class="two compare"><div><small>ORIGINAL</small>'+summary(m)+'</div><div><small>RETEST</small>'+summary(r)+'</div></div>'+
 (m.id==='M12'?'<div class="prompt"><b>Why this matters</b><br>Illinois is outside the sample territory of OH, OR and WA. A $4.2M total cannot waive the senior referral.</div>':'')+
 (m.id.startsWith('TC')?'<button id="toDesk">Open current file</button>':'')+(local?'<button class="primary" id="live">Run both agents live · uses credits</button><div role="status" id="liveResult"></div>':'')+'<details><summary>Inspect recorded data</summary><pre>'+esc(JSON.stringify({original:m,retest:r},null,2))+'</pre></details></section></div>'+
 panel('<h2>What you can verify</h2><p>Studio processed two sets of broker messages (18 and 8) and nine summaries extracted from the demo templates. The evidence flag and original text went to the reviewer. The diagnostic reran only the reviewer on one larger batch. Labels were withheld. A matching route can still have a bad explanation.</p><p>This public page replays captured outputs. The desk reads files locally. No browser data reaches Studio here. The repository includes the prompts, checks and a server-side runner for fresh calls.</p><br><a href="https://github.com/Kulraj69/tarnfield-workbench" target="_blank" rel="noopener">View repository and run instructions</a>')+'</main>'
 $('scope').value=filterRun
 $('scope').onchange=e=>{filterRun=e.target.value;studioView()}
 const listBox=$('runs')
 listBox.scrollTop=Math.max(0,listBox.querySelector('[aria-pressed=true]').offsetTop-75)
 listBox.onclick=e=>{const button=e.target.closest('[data-run]');if(button){selected=button.dataset.run;studioView()}}
 if($('toDesk'))$('toDesk').onclick=()=>{id=m.id;tab='Review';filter='all';search='';showAll=false;navigate('desk')}
 if(local)$('live').onclick=async()=>{
  const el=$('liveResult'),button=$('live');button.disabled=true;el.textContent='Waiting for Studio…'
  try{
   const response=await fetch('/api/studio/'+m.id,{method:'POST',headers:{'X-Synthetic-Run':'1'}})
   if(!response.ok)throw Error()
   const {first,second}=await response.json()
   const [fresh]=score([examples[i]],first,second)
   el.textContent='Fresh API result · '+fresh.flag+' · '+label[fresh.route]+' · '+fresh.outcome+' · '+fresh.reason+' · '+(fresh.exact?'Exact excerpt':'Excerpt mismatch')
  }catch{el.textContent='Live call failed or reached the run limit. No saved data substituted.'}finally{button.disabled=false}
 }
}

async function ledgerView(){
 const all=events(list),closed=all.filter(x=>['Quote','Decline'].includes(x.kind)),outcomes=all.filter(x=>x.kind==='Outcome')
 app.innerHTML='<main class="ledger-page"><div class="welcome"><div><div class="eyebrow">Decision governance</div><h1>Outcome ledger</h1><p class="sub">Review decisions and follow-up outcomes against the evidence available at the time.</p></div><button id="ledger-export" class="primary">Export ledger JSON</button></div><div class="dash-metrics">'+[['Recorded events',all.length],['Human decisions',closed.length],['Outcome observations',outcomes.length],['Cases with history',new Set(all.map(x=>x.caseId)).size]].map(([k,v])=>'<div class="dash-card"><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div><p class="ledger-note">Saved in this browser. Reset clears history. Export hashes help detect edits but provide no trusted signature.</p><div class="ledger-controls"><input id="ledger-search" placeholder="Search case, signer, rationale" aria-label="Search ledger"><select id="ledger-kind" aria-label="Event type"><option value="">All events</option>'+[...new Set(all.map(x=>x.kind))].map(x=>'<option>'+esc(x)+'</option>').join('')+'</select><button id="ledger-verify">Verify snapshot</button></div><p role="status" class="sub" id="ledger-state">Building local snapshot…</p><section class="panel pad" id="ledger-events"></section></main>'
 const snapshot=await ledger(list)
 if(page!=='ledger'||!$('ledger-events'))return
 const renderRows=()=>{
  const q=$('ledger-search').value.toLowerCase(),kind=$('ledger-kind').value
  const filtered=snapshot.rows.filter(x=>(!kind||x.kind===kind)&&[x.name,x.caseId,x.actor,x.reason,x.outcome].join(' ').toLowerCase().includes(q)).reverse()
  $('ledger-events').innerHTML=filtered.length?filtered.map(x=>'<article class="ledger-entry">'+row('<div><small>'+esc(x.at)+' · '+esc(x.caseId)+' / v'+x.revision+'</small><h3>'+esc(x.name)+' · '+esc(x.kind)+'</h3></div>',btn('Open file','open:'+x.caseId))+'<p>'+esc(x.actor)+' · '+esc(x.reason)+'</p>'+(x.outcome?'<p class="tag good">'+esc(x.outcome)+'</p>':'')+'<p class="sub">Assessment: '+esc(x.assessment)+' · Authority: '+esc(roles[x.authority])+'</p><p class="ledger-hash">Source SHA-256: '+esc(x.sourceHash)+'</p><details><summary>Evidence snapshot &amp; event hash</summary><pre>'+esc(JSON.stringify(x,null,2))+'</pre></details></article>').join(''):'<h2>No matching events</h2><p class="sub">Prepare a complete submission, then record a human decision or broker outcome. The ledger will update automatically.</p>'+btn('Go to submissions','go-desk','primary')
 }
 $('ledger-search').oninput=renderRows;$('ledger-kind').onchange=renderRows;renderRows()
 $('ledger-state').textContent=snapshot.rows.length+' events · '+(snapshot.head?'head '+snapshot.head.slice(0,16)+'…':'empty snapshot')
 $('ledger-verify').onclick=async()=>{$('ledger-state').textContent=(await verifyLedger(snapshot)?'Snapshot verified':'Verification failed')+' · '+snapshot.rows.length+' events'}
 $('ledger-export').onclick=()=>{const link=document.createElement('a');link.download='tarnfield-outcome-ledger.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
}

loadRoute()
