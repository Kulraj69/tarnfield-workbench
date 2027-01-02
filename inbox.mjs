export const filters={all:'All submissions',gap:'Needs evidence',ready:'Ready to prepare',review:'In review',waiting:'Waiting on broker',closed:'Closed',starred:'Starred'}
export function bucket(c,a){
 if(c.stage==='Intake')return a.gaps.length?'gap':'ready'
 if(c.stage==='Review')return 'review'
 if(c.stage==='Waiting on broker')return 'waiting'
 return 'closed'
}
export function visible(rows,filter,q,order,stars){
 const term=q.trim().toLowerCase()
 return rows.filter(({c,a})=>(filter==='all'||filter==='starred'&&stars.has(c.id)||filter===bucket(c,a))&&[c.name,c.id,c.broker,a.a.Coverage,a.a.State].join(' ').toLowerCase().includes(term)).sort(({c:a},{c:b})=>order==='name'?a.name.localeCompare(b.name):order==='new'?a.wait-b.wait:b.wait-a.wait)
}
export function route(hash,list,last){
 const [k,key,t]=hash.slice(1).split('/')
 const page=['desk','starred','overview','ledger','studio','lab','evidence'].includes(k)?k:'overview'
 const id=list.find(c=>c.id===key)?.id||list.find(c=>c.id===last)?.id||list[0].id
 return {page,id,tab:page==='evidence'?'Sources':page==='desk'&&['trace','audit'].includes(t)?(t==='trace'?'Agent trace':'Audit'):'Review'}
}
