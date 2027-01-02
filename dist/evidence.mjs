import {labels} from './core.mjs'
import {cases} from './cases.mjs'
export const attachments={form:'application.pdf',loss:'claims.pdf',sheet:'values.xlsx',note:'cover.txt'}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function evidenceStudio(c,a){
 const sources=[...a.sources,...(a.values?.rows??[]).flatMap(r=>r.lines.map((line,i)=>({key:i?'sheet':'form',label:r.site+' · '+r.field,value:i?r.y:r.x,line,issue:r.issue})))]
 const options=Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')
 return `<section class="evidence-shell"><div class="row evidence-top"><div><h2>Evidence Studio</h2><p class="sub">Inspect the exact text behind each check, then compare it with the original attachment.</p></div><span class="tag">Revision ${c.revision}</span></div><div class="evidence-grid"><div class="panel pad evidence-fields"><h3>Checks &amp; citations</h3><p class="sub">${a.gaps.length} evidence gaps · ${sources.length} references</p><label for="ev-filter">Filter</label><select id="ev-filter"><option value="all">All references</option><option value="issue">Missing or conflicting</option></select><div id="ev-fields">${sources.map((s,i)=>`<button class="citation" data-citation="${i}" data-issue="${!!(s.issue||s.duplicate||s.value==null||s.value==='')}"><span>${esc(s.label)}</span><strong>${esc(s.value??'Missing')||'Missing'}</strong><small>${labels[s.key]} · ${s.line?'line '+s.line:'not located'}${s.issue?' · '+esc(s.issue):''}</small></button>`).join('')}</div></div><div class="panel pad ev-view"><div class="row"><h3>Normalized evidence</h3><select aria-label="Evidence document" id="ev-doc">${options}</select></div><p id="ev-loc" class="sub" role="status"></p><div id="ev-lines" class="ev-lines"></div><div class="row pdf-top"><h3>Original attachment</h3><a id="ev-download" download hidden>Download</a></div><p class="sub" id="ev-original"></p><div id="ev-preview"></div></div></div></section>`
}
export function wireEvidence(c,a,focus){
 const $=id=>document.getElementById(id),sources=[...a.sources,...(a.values?.rows??[]).flatMap(r=>r.lines.map((line,i)=>({key:i?'sheet':'form',label:r.site+' · '+r.field,value:i?r.y:r.x,line,issue:r.issue})))]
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
 $('ev-doc').onchange=e=>show(e.target.value)
 $('ev-filter').onchange=e=>document.querySelectorAll('.citation').forEach(b=>b.hidden=e.target.value==='issue'&&b.dataset.issue!=='true')
 document.querySelectorAll('.citation').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.citation').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
  const s=sources[Number(b.dataset.citation)];show(s.key,s.line)
 })
 if(focus)show(focus.key,focus.line)
 else document.querySelector('.citation')?.click()
}
