import {labels,cash} from './core.mjs'
import {cases} from './cases.mjs'
export const attachments={form:'application.pdf',loss:'claims.pdf',sheet:'values.xlsx',note:'cover.txt'}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function citations(c,a){
 const refs=a.sources.map(s=>{
  let issue=s.duplicate?'Duplicate':!s.value?'Missing':''
  if(!issue&&s.key==='loss'){
   if(s.label==='Issued'&&(a.age===null||a.age>90||a.age<0))issue='Check date'
   if(s.label==='History years'&&a.gaps.some(x=>x.includes('at least five years')))issue='Check duration'
   if(s.label==='Insured'&&s.value!==a.a.Insured)issue='Name mismatch'
   if(s.label==='Claims'&&a.gaps.includes('Confirm claim count.'))issue='Check count'
  }
  if(!issue&&s.key==='form'&&a.gaps.some(x=>x.toLowerCase().includes(({Insured:'insured name',Effective:'effective date',State:'state code',Sprinklers:'sprinkler protection',Coverage:'requested coverage'})[s.label]||s.label.toLowerCase())))issue='Check value'
  return {...s,issue}
 })
 if(!c.docs.loss.trim())refs.push({key:'loss',label:'Claims history',issue:'Missing'})
 if(!c.docs.note.trim())refs.push({key:'note',label:'Business operations',issue:'Missing'})
 if(!a.values&&(a.property||c.docs.sheet.trim()))refs.push({key:'sheet',label:'Location schedule',value:'Check source layout',issue:'Unverified'})
 for(const r of a.values?.rows||[])r.lines.forEach((line,i)=>{
  const amount=i?r.y:r.x
  refs.push({key:i?'sheet':'form',label:r.site+' · '+r.field,value:amount==null?null:cash(amount),line,issue:r.issue})
 })
 return refs.sort((x,y)=>Number(!!y.issue)-Number(!!x.issue))
}
export function evidenceStudio(c,a){
 const sources=citations(c,a)
 const options=Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')
 return `<section class="evidence-shell"><div class="row evidence-top"><div><h2>Evidence Studio</h2><p class="sub">Inspect the exact text behind each check, then compare it with the original attachment.</p></div><span class="tag">Revision ${c.revision}</span></div><div class="evidence-grid"><div class="panel pad evidence-fields"><h3>Checks &amp; citations</h3><p class="sub">${a.gaps.length} evidence gap${a.gaps.length===1?"":"s"} · ${sources.length} references</p><label for="ev-filter">Filter</label><select id="ev-filter"><option value="all">All references</option><option value="issue">Needs attention</option></select><p hidden id="ev-empty" role="status">No flagged references. Choose All references to inspect the file.</p><div id="ev-fields">${sources.map((s,i)=>`<button class="citation" data-citation="${i}" data-issue="${!!(s.issue||s.duplicate||s.value==null||s.value==='')}"><span>${esc(s.label)}</span><strong>${esc(s.value??'Missing')||'Missing'}</strong><small>${labels[s.key]} · ${s.line?'line '+s.line:'not located'}${s.issue?' · '+esc(s.issue):''}</small></button>`).join('')}</div></div><div class="panel pad ev-view"><div class="row"><h3>Normalized evidence</h3><select aria-label="Evidence document" id="ev-doc">${options}</select></div><p id="ev-loc" class="sub" role="status"></p><div id="ev-lines" class="ev-lines"></div><div class="row pdf-top"><h3>Original attachment</h3><a id="ev-download" download hidden>Download</a></div><p class="sub" id="ev-original"></p><div id="ev-preview"></div></div></div></section>`
}
export function wireEvidence(c,a,focus){
 const $=id=>document.getElementById(id),sources=citations(c,a)
 let seq=0
 async function show(key,line){
  const token=++seq,doc=$('ev-doc'),loc=$('ev-loc'),lines=$('ev-lines'),preview=$('ev-preview'),status=$('ev-original'),download=$('ev-download')
  doc.value=key;loc.textContent=labels[key]+(line?' · cited line '+line:' · no line selected')
  const raw=c.docs[key]||'',text=raw.split('\n')
  lines.innerHTML=raw?text.map((l,i)=>`<div class="ev-line ${i+1===line?'highlight':''}" ${i+1===line?'aria-current="true"':''}><span>${i+1}</span><code>${esc(l)}</code></div>`).join(''):'<p>No current evidence.</p>'
  const selected=lines.querySelector('[aria-current=true]');if(selected)lines.scrollTop=Math.max(0,selected.offsetTop-lines.offsetTop-48)
  preview.replaceChildren();download.hidden=true
  const orig=cases.find(x=>x.id===c.id)
  if(!orig?.docs[key]){status.textContent='No original demo attachment retained for this document.';return}
  const url='./packets/'+c.id+'/'+attachments[key];download.href=url;download.hidden=false
  const unchanged=orig.docs[key]===c.docs[key]
  status.textContent=unchanged?'Original fixture · matches current normalized text.':'Original revision 1 only · does not match current text. Highlights disabled.'
  if(key==='sheet'){
   const rows=orig.docs[key].split('\n').map(x=>x.split(','))
   preview.innerHTML='<div class="scroll"><table><tbody>'+rows.map((r,i)=>'<tr class="'+(unchanged&&i+1===line?'highlight':'')+'">'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><small>Original XLSX fixture cells · download to inspect workbook</small>';return
  }
  if(key==='note'){preview.innerHTML='<pre>'+esc(orig.docs[key])+'</pre>';return}
  try{
   const pdf=await import('./vendor/pdf.min.mjs')
   pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href
   const documentPDF=await pdf.getDocument({url,isEvalSupported:false,enableXfa:false}).promise
   try{
    if(token!==seq||!preview.isConnected)return
    const page=await documentPDF.getPage(1),vp=page.getViewport({scale:1.25}),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    canvas.width=vp.width;canvas.height=vp.height;canvas.setAttribute('aria-label','Original PDF page one');canvas.setAttribute('role','img')
    await page.render({canvasContext:ctx,viewport:vp}).promise
    if(token!==seq||!preview.isConnected)return
    const items=(await page.getTextContent()).items
    const needle=unchanged&&line?text[line-1]?.trim():null
    const match=needle?items.filter(x=>x.str?.trim()===needle):[]
    if(match.length===1){
     const x=match[0],m=pdf.Util.transform(vp.transform,x.transform),height=Math.hypot(m[2],m[3])
     ctx.fillStyle='rgba(255,187,58,.35)';ctx.fillRect(m[4]-3,m[5]-height-4,x.width*vp.scale+7,height+8)
     status.textContent+=' Exact line highlighted.'
    }else if(needle)status.textContent+=' Exact text location unavailable; compare manually.'
    preview.append(canvas)
   }finally{await documentPDF.destroy()}
  }catch{if(token===seq&&preview.isConnected)status.textContent+=' PDF preview unavailable; use download.'}
 }
 const buttons=[...document.querySelectorAll('[data-citation]')]
 const mark=i=>buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 function choose(i){
  const ref=sources[i];if(!ref)return
  mark(i);show(ref.key,ref.line)
  const box=$('ev-fields'),b=buttons[i]
  box.scrollTop+=b.getBoundingClientRect().top-box.getBoundingClientRect().top-8
 }
 $('ev-doc').onchange=e=>{mark(-1);show(e.target.value)}
 $('ev-filter').onchange=e=>{
  buttons.forEach(b=>b.hidden=e.target.value==='issue'&&b.dataset.issue!=='true')
  const first=buttons.findIndex(b=>!b.hidden)
  $('ev-empty').hidden=first>=0
  if(first<0)mark(-1)
  else if(!buttons.some(b=>!b.hidden&&b.getAttribute('aria-pressed')==='true'))choose(first)
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 const match=focus?sources.findIndex(s=>s.key===focus.key&&s.line===focus.line):0
 if(match>=0)choose(match)
 else show(focus.key,focus.line)
}
