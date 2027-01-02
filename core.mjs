import {classify} from './model.mjs'
import {outcomeTypes} from './ledger.mjs'
export const asOf='2027-01-01',guide='TF-SAMPLE 1.0'
export const roles=['Assistant','Underwriter','Senior underwriter','Chief underwriting officer']
export const people=['Alex Chen','Sam Ortiz','Jordan Reed','Casey Morgan']
export const cash=n=>n==null?'Unverified':'$'+n.toLocaleString('en-US')
export const tier=n=>n>50000000?3:n>10000000?2:1
export const header='case,location,building,contents,interruption'
export const labels={note:'Broker note',form:'Application',sheet:'Schedule',loss:'Claims history'}
const validDate=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
export function parse(id,raw){
 const lines=raw.trim().split(/\r?\n/),out=new Map()
 if(lines.shift().trim().toLowerCase()!==header||!lines.length||lines.length>500)throw Error('Use the five-column schedule template with 1–500 locations.')
 lines.forEach((line,i)=>{
  const [caseId,loc,...values]=line.split(',').map(s=>s.trim())
  if(id!==caseId||!loc||!/^[A-Z0-9-]{1,24}$/.test(loc)||out.has(loc)||values.length!==3)throw Error('Check case ID, duplicate site or column count at schedule row '+(i+2)+'.')
  if(values.some(s=>s!==''&&!/^(0|[1-9]\d{0,11})$/.test(s)))throw Error('Provide whole USD values at schedule row '+(i+2)+'.')
  out.set(loc,{line:i+2,values:values.map(s=>s===''?null:Number(s))})
 })
 return out
}
export function reconcile(id,form,sheet){
 const lines=form.split('\n'),off=lines.findIndex(x=>x.trim().toLowerCase()===header)
 if(off<0)throw Error('Provide an application value breakdown by site.')
 if(!sheet.trim())throw Error('Supply the schedule of values.')
 const a=parse(id,lines.slice(off).join('\n')),b=parse(id,sheet)
 const sites=[...new Set([...a.keys(),...b.keys()])]
 const rows=sites.flatMap(site=>['Building','Contents','Interruption'].map((field,i)=>{
  const l=a.get(site),r=b.get(site),x=l?.values[i]??null,y=r?.values[i]??null
  return {site,field,x,y,lines:[l?l.line+off:null,r?.line??null],delta:x==null||y==null?null:y-x,
   issue:!l||!r?'Absent site':x==null||y==null?'Missing':x!==y?'Conflict':i===0&&!x?'Check zero':''}
 }))
 const totals=['x','y'].map(k=>rows.some(r=>r[k]==null)?null:rows.reduce((a,r)=>a+r[k],0))
 const issues=rows.filter(r=>r.issue)
 const net=totals.includes(null)?null:totals[1]-totals[0]
 return {rows,sites,totals,net,issues,tiv:issues.length?null:totals[0]}
}
export function run(c){
 const d=c.docs,gaps=[],exceptions=[],sources=[],trace=[]
 const log=(agent,tool,result)=>trace.push({agent,tool,result})
 const gap=m=>gaps.push(m)
 function read(key,required){
  const data={}
  for(const label of required){
   const rows=d[key].split('\n').map((v,i)=>[v,i+1]).filter(([v])=>v.trim().toLowerCase().startsWith(label.toLowerCase()+':'))
   const value=rows[0]?.[0].split(':').slice(1).join(':').trim()||''
   if(rows.length!==1||!value)gap('Provide one '+label.toLowerCase()+' entry in '+labels[key].toLowerCase()+'.')
   else data[label]=value
   sources.push({key,label,value,line:rows[0]?.[1],duplicate:rows.length>1})
  }
  return data
 }
 const a=read('form',['Insured','Coverage','State','Effective'])
 if(a.Insured&&a.Insured!==c.name)gap('Confirm the insured name against '+c.name+'.')
 if(!['Property','Property + GL','GL'].includes(a.Coverage))gap('Confirm the requested coverage.')
 if(!validDate(a.Effective)||a.Effective<asOf)gap('Confirm an effective date on or after '+asOf+'.')
 if(!/^[A-Z]{2}$/.test(a.State))gap('Confirm a two-letter state code.')
 const property=!!a.Coverage?.includes('Property'),gl=!!a.Coverage?.includes('GL')
 log('Intake','Select checklist',a.Coverage||'Unknown coverage')
 let values=null
 if(property){
  Object.assign(a,read('form',['Year built','Construction','Sprinklers']))
  if(a['Year built']&&(!/^\d{4}$/.test(a['Year built'])||+a['Year built']<1600||+a['Year built']>2027))gap('Check year built.')
  if(!['Yes','No'].includes(a.Sprinklers))gap('Confirm sprinkler protection as Yes or No.')
  try{
   values=reconcile(c.id,d.form,d.sheet)
   const missing=new Set()
   for(const r of values.issues){
    if(r.issue==='Absent site'){missing.add(r.site);continue}
    gap('Confirm '+r.site+' '+r.field.toLowerCase()+' value. Application '+cash(r.x)+', schedule '+cash(r.y)+'.')
   }
   for(const loc of missing)gap('Confirm location '+loc+' in both sources.')
   log('Intake','Match sites and amounts',values.issues.length+' discrepancies in '+values.rows.length+' comparisons')
  }catch(e){gap(e.message);log('Intake','Read values',e.message)}
 }else if(d.sheet.trim())gap('Confirm why a location schedule accompanies a file without property coverage.')
 if(gl){
  Object.assign(a,read('form',['Annual sales','GL limit']))
  for(const key of ['Annual sales','GL limit'])if(!/^[1-9]\d{0,11}$/.test(a[key]))gap('Provide '+key+' in positive whole dollars.')
  log('Intake','Verify liability fields',a['GL limit']?'Requested limit '+a['GL limit']:'No limit')
 }
 let loss={},age=null
 if(!d.loss.trim())gap('Send five years of claims history issued within the last 90 days.')
 else{
  loss=read('loss',['Insured','Issued','History years','Claims','Loss detail'])
  if(loss.Insured!==a.Insured)gap('Match the loss history to the named insured.')
  if(validDate(loss.Issued))age=(Date.parse(asOf)-Date.parse(loss.Issued))/86400000
  if(age===null||age>90||age<0)gap('Send claims history dated within the last 90 days.')
  if(!/^[1-9]\d?$/.test(loss['History years'])||+loss['History years']<5)gap('Provide at least five years of loss history.')
  if(!/^\d{1,6}$/.test(loss.Claims))gap('Confirm claim count.')
 }
 log('Intake','Validate claims',age===null?'No usable issue date':loss['History years']+' years, issued '+age+' days ago')
 const ml=classify(d.note)
 if(!d.note.trim())gap('Describe business operations.')
 log('Guide','Classify operations',ml.label+' · matching words '+(ml.terms.join(', ')||'none'))
 if(ml.label==='Unknown')exceptions.push('Operations need manual classification.')
 if(ml.hazard||['Woodworking','Cold storage'].includes(ml.label))exceptions.push('Specialty operations flagged by “'+(ml.hazard||ml.label)+'”.')
 if(!['OH','OR','WA'].includes(a.State))exceptions.push('State outside the sample territory.')
 if(property&&!['Masonry','Steel','Concrete'].includes(a.Construction))exceptions.push('Construction outside the sample guide.')
 if(gl&&+a['GL limit']>2000000)exceptions.push('Liability limit exceeds the sample $2M threshold.')
 if(+loss.Claims>=3)exceptions.push('Three or more claims require review.')
 const tiv=values?.tiv??null,target=Math.max(tier(tiv||0),exceptions.length?2:1)
 const recommendation=gaps.length?'Ask broker':target>1?'Refer':'Consider quote'
 log('Guide',guide,exceptions.join(' ')||'No exception detected on available fields')
 log('Guide','Authority check',gaps.length?'Hold pending evidence':roles[target])
 const draft=gaps.length?'Hello '+c.broker+',\n\nTo continue the '+c.name+' review, please help with the following.\n\n'+gaps.map(g=>'• '+g).join('\n')+'\n\nPlease reply with the corrected documents in this thread. Thank you.':''
 if(draft)log('Intake','Prepare follow-up',gaps.length+' checks in one draft')
 return {a,gaps,exceptions,values,ml,tiv,target,property,gl,age,loss,sources,trace,draft,recommendation,guide,asOf}
}
export function initial(p){return {...p,revision:1,stage:'Intake',owner:0,history:[]}}
export function apply(c,e){
 const {id,key,kind,role,note,revision}=e
 if(id!==c.id||!key||!note?.trim()||!Number.isInteger(role)||!people[role])throw Error('Provide case, actor, operation ID and reason.')
 const old=c.history.find(h=>h.request.key===key)
 if(old){if(JSON.stringify(old.request)===JSON.stringify(e))return c;throw Error('Operation key collision')}
 if(revision!==c.revision)throw Error('Stale case. Review the latest documents.')
 const a=run(c),n={...c},snap={request:structuredClone(e),actor:people[role],at:new Date().toISOString(),sources:c.docs,assessment:a}
 if(kind==='Revise'){
  if(role!==0||!e.docs||Object.keys(labels).some(k=>typeof e.docs[k]!=='string'||e.docs[k].length>80000)||Object.keys(labels).every(k=>c.docs[k]===e.docs[k]))throw Error('Attach changed documents as an assistant.')
  n.docs=structuredClone(e.docs);n.revision++;n.owner=0;n.stage='Intake'
 }else if(kind==='Request'){
  if(role||!a.gaps.length||c.stage!=='Intake')throw Error('Only one request per incomplete revision.')
  n.stage='Waiting on broker'
 }else if(kind==='Outcome'){
  if(!['Quote','Decline'].includes(c.stage)||role!==c.owner||role<a.target||!outcomeTypes.includes(e.outcome))throw Error('A recorded decision, assigned signer and valid outcome are required.')
 }else if(kind==='Prepare'){
  if(role||a.gaps.length||c.stage!=='Intake')throw Error('Assistant and complete verified evidence required.')
  n.stage='Review';n.owner=1
  snap.record={id:id+'-v'+revision,form:a.a,locations:a.values?.rows??[],tiv:a.tiv,loss:a.loss,note,status:'For review'}
 }else{
  if(!role||role!==c.owner||c.stage!=='Review'||a.gaps.length)throw Error('Assigned underwriter and complete file required.')
  if(kind==='Refer'){
   if(role===3)throw Error('Already with chief.')
   n.owner=Math.max(role+1,a.target);snap.to=roles[n.owner]
  }else if(['Quote','Decline'].includes(kind)){
   if(role<a.target)throw Error('Refer for higher authority.')
   n.stage=kind
  }else throw Error('Unsupported action')
 }
 n.history=[...c.history,snap];return n
}
