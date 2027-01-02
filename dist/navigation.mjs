import {cases} from './cases.mjs'
const art={
 inbox:'M4 5h16l2 11v4H2v-4z M2 14h6l2 3h4l2-3h6',
 file:'M5 3h10l4 4v6M5 3v18h6M14 3v5h5M8 11h4M8 15h2M19 19l3 3M20 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 book:'M5 3h15v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v18M11 8h5m-5 4h4',
 bot:'M12 3v4M4 8h16v12H4zM2 12v4m20-4v4M9 12v2m6-2v2M10 17h4',
 chart:'M3 3v18h18M7 16l4-6 4 3 6-8',
 lab:'M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 star:'M12 2.8l2.9 5.9 6.5 1-4.7 4.5 1.1 6.5-5.8-3-5.8 3 1.1-6.5-4.7-4.5 6.5-1z',
 plus:'M5 12h14M12 5v14',next:'M9 6l6 6-6 6',prev:'M15 6l-6 6 6 6',close:'M6 6l12 12M6 18L18 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .3-1 2M12 17h.01',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l5 5',
 panel:'M3 4h18v16H3zM9 4v16',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 verify:'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M7 12l3 3 7-7',
 check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
 alert:'M12 3L2 20h20L12 3zM12 9v4m0 3h.01',sort:'M8 4v16M4 8l4-4 4 4m4 12V4m-4 12 4 4 4-4',
 shield:'M12 2L4 5v6q0 7 8 11 8-4 8-11V5zM8 12l3 3 5-6',
 up:'M5 19 19 5M6 5h13v13',folder:'M3 5h6l2 3h10v12H3z',reset:'M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7',
 down:'M6 9l6 6 6-6',menu:'M3 6h18M3 12h18M3 18h18'
}
export const icon=(name,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+art[name]+'"/></svg>'
export const escapeText=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pages=[['overview','Inbox','inbox'],['starred','Starred','star'],['evidence','Evidence Studio','file'],['ledger','Outcome ledger','book'],['studio','Agent runs','bot'],['reliability','Reliability lab','chart'],['lab','Pilot planner','lab']]
const reports=[['thousand','1,000 cases'],['ocr','600 cases'],['paired','400 cases'],['normalized','200 rerun'],['benchmark200','200 cases']]
const root=document.querySelector('#chrome')
const getList=()=>JSON.parse(localStorage.getItem('tarnfield.v2')||'null')||cases
const local=document.body.classList.contains('workbench')
const dest=k=>k==='reliability'?'./reliability.html':(local?'':'./')+'#'+k
const nav=([k,title,i])=>'<a href="'+dest(k)+'" data-nav="'+k+'" title="'+title+'">'+icon(i)+'<span>'+title+'</span>'+(k==='overview'?'<b id="inbox-count">'+getList().length+'</b>':'')+'</a>'
const file=location.pathname.split('/').pop().split('.')[0]
root.innerHTML=`<a href="#content" class="skip">Skip navigation</a>
<div class="rail" id="rail"><a class="wordmark" href="${dest('overview')}" aria-label="Tarnfield inbox"><i class="t-logo"><i></i><i></i><i></i></i><strong>Tarnfield</strong></a>
<div class="rail-label">Workspace</div>${pages.slice(0,4).map(nav).join('')}
<div class="rail-label">Insights</div>${pages.slice(4).map(nav).join('')}
<div class="rail-foot"><button id="help" title="Workspace guide">${icon('help')}<span>Workspace guide</span></button>
<a href="https://github.com/Kulraj69/tarnfield-workbench" target="_blank" rel="noopener" title="Project source">${icon('folder')}<span>Project source</span>${icon('up',14)}</a>
<div class="env"><i>TF</i><div><b>Commercial lines</b><small>Demo workspace</small></div></div></div></div>
<button id="shade" aria-label="Close navigation"></button>
<div class="top"><button class="square" id="sidebar-toggle" aria-controls="rail" aria-label="Toggle navigation">${icon('panel')}</button><div id="crumb"></div>
<button id="finder" aria-label="Quick search">${icon('search',16)}<span>Quick search</span><kbd>${/Mac/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button><span class="sandbox">${icon('shield',16)} Synthetic data</span></div>
<dialog id="palette" aria-label="Search and help"></dialog>`
const $=id=>document.getElementById(id),pal=$('palette'),mobile=matchMedia('(max-width: 850px)')
function toggle(open){
 const narrow=mobile.matches
 document.body.classList.toggle('drawer',narrow&&open)
 document.body.classList.toggle('fold',!narrow&&!open)
 $('sidebar-toggle').setAttribute('aria-expanded',String(open))
 $('rail').inert=narrow&&!open
 if(!narrow)localStorage.setItem('tf-fold',open?'0':'1')
}
function sync(){toggle(!mobile.matches&&localStorage.getItem('tf-fold')!=='1')}
mobile.onchange=sync;sync()
$('sidebar-toggle').onclick=()=>{toggle($('sidebar-toggle').getAttribute('aria-expanded')!=='true');if(mobile.matches&&document.body.classList.contains('drawer'))$('rail').querySelector('a').focus()}
$('shade').onclick=()=>{toggle(false);$('sidebar-toggle').focus()}
root.addEventListener('click',e=>{if(e.target.closest('a, #help')){if(mobile.matches)toggle(false);if(e.target.closest('a'))pal.close()}})
$('rail').addEventListener('keydown',e=>{if(mobile.matches&&e.key==='Tab'){const nodes=$('rail').querySelectorAll('a,button');if(e.shiftKey&&e.target===nodes[0]){nodes[nodes.length-1].focus();e.preventDefault()}else if(!e.shiftKey&&e.target===nodes[nodes.length-1]){nodes[0].focus();e.preventDefault()}}})
export function showPage(key,c){
 const active=key==='desk'?'overview':key
 const title=pages.find(p=>p[0]===active)?.[1]||'Inbox'
 document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 $('inbox-count').textContent=getList().length
 $('crumb').innerHTML=c?'<a href="'+dest('overview')+'">Inbox</a>'+icon('next',14)+'<b>'+escapeText(c.name)+'</b>':'<span>Underwriting</span>'+icon('next',14)+'<b>'+title+'</b>'
 document.title=(c?c.name+' · ':'')+title+' · Tarnfield'
}
const close='<button class="square" aria-label="Close dialog" id="dismiss">'+icon('close')+'</button>'
function dialog(html){pal.innerHTML=html;$('dismiss').onclick=()=>pal.close();pal.showModal()}
$('help').onclick=()=>dialog(`<div class="row"><h2>Try a submission review</h2>${close}</div><p>Use synthetic documents only. Changes stay in this browser. No messages or policies are sent.</p>
<a href="${dest('desk/TC-1048')}">Inspect a value conflict · Alder &amp; Finch</a><p>The application and schedule have the same total. Check both building amounts, request a correction, then load the sample broker reply.</p>
<a href="${dest('desk/TC-1062')}">Prepare a complete file · Westbay Paper</a><p>Check the evidence, prepare the file and record the decision as the assigned reviewer. The outcome ledger keeps each step.</p>
<a href="${dest('reliability')}">Compare recorded and offline results</a><p>Press Ctrl or ⌘ + K to find a case or workspace. Use Escape to close this window.</p>${local?'<button data-act="reset" id="reset-local">Reset demo data</button>':''}`)
pal.addEventListener('click',e=>{if(e.target.id==='reset-local')pal.close()})
function find(){
 if(document.querySelector('dialog[open]'))return
 dialog('<div class="row">'+icon('search')+'<input id="jump" type="search" placeholder="Find a submission, broker or workspace" aria-label="Quick search">'+close+'</div><div id="hits"></div>')
 const items=[...getList().map(c=>[c.name,c.id+' · '+c.broker,'desk/'+c.id]),...pages.map(([k,t])=>[t,'Workspace',k])]
 const input=$('jump'),hits=$('hits');let index=0
 const move=n=>{const links=[...hits.querySelectorAll('a')];if(!links.length)return;index=(n+links.length)%links.length;links.forEach((a,i)=>a.classList.toggle('chosen',i===index));links[index].scrollIntoView({block:'nearest'})}
 input.oninput=()=>{hits.innerHTML=items.filter(([n,b])=>(n+' '+b).toLowerCase().includes(input.value.trim().toLowerCase())).map(([n,b,k])=>'<a href="'+dest(k)+'"><b>'+escapeText(n)+'</b><small>'+escapeText(b)+'</small></a>').join('')||'<p>No results. Try a broker name or case ID.</p>';move(0)}
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();hits.querySelector('.chosen')?.click();return}if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();move(index+(e.key==='ArrowDown'?1:-1))}}
 input.oninput();input.focus()
}
$('finder').onclick=find
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('drawer'))$('shade').click()
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(document.body.classList.contains('drawer'))toggle(false);find()}
})
root.querySelector('.skip').onclick=e=>{e.preventDefault();const main=document.querySelector('main');main.tabIndex=-1;main.focus()}
if(!local){
 showPage('reliability')
 document.querySelector('main').insertAdjacentHTML('beforebegin','<div class="studies">'+[['reliability','Summary'],...reports].map(([k,t])=>'<a href="./'+k+'.html" '+(k===file?'aria-current="page"':'')+'>'+t+'</a>').join('')+'</div>')
}
