import {run,header} from './core.mjs'
// New synthetic, specification-derived cases. Gold labels are assigned by case families, not by run().
const notes=['They distribute packaged office products through a dry warehouse.','They print books and commercial brochures.','They provide bookkeeping and office administration services.','They operate a dry warehouse for packaged wholesale goods.']
const states=['OH','OR','WA']
const prefixes=['FW: renewal? broker says expedite.','Re: FINAL attachments, please triage.','Mobile note — client shopping three carriers.','Thread from yesterday: please use attached current version.','Sent from phone. Need response before noon.']
const families=[
 ['matched ordinary','CLEAR','UW'],['offsetting location values','CONFLICT','HOLD'],['one value disagreement','CONFLICT','HOLD'],['blank interruption','MISSING','HOLD'],['missing location','CONFLICT','HOLD'],
 ['duplicate location ID','UNCLEAR','HOLD'],['stale loss report','MISSING','HOLD'],['four loss years','MISSING','HOLD'],['wrong insured','UNCLEAR','HOLD'],['missing build year','MISSING','HOLD'],
 ['currency uncertainty','UNCLEAR','HOLD'],['territory exception','CLEAR','SENIOR'],['refrigerated operation','CLEAR','SENIOR'],['three closed claims','CLEAR','SENIOR'],['above ten million','CLEAR','SENIOR'],
 ['ten million inclusive','CLEAR','UW'],['fifty million inclusive','CLEAR','SENIOR'],['above fifty million','CLEAR','CHIEF'],['GL limit above threshold','CLEAR','SENIOR'],['GL sales not TIV','CLEAR','UW']
]
const names=['Maple','Quarry','Juniper','Orchard','Northbank','Cedar','Aster','Pine','Elm','Granite']
export const suite=Array.from({length:200},(_,i)=>{
 // Interleave families in each series to avoid grouping gold labels in requests.
 const f=i%20,j=Math.floor(i/20),[family,expectedFlag,expected]=families[f],id='X'+String(i+1).padStart(3,'0'),name=names[j]+' Commercial '+id
 const state=f===11?['IL','NY','TX','CA'][j%4]:states[j%3], gl=f>=18
 const tiv=f===14?10000001+j*390000:f===15?10000000:f===16?50000000:f===17?50000001+j*99999:4000000+j*450000
 const b1=Math.floor(tiv*.49),b2=tiv-b1-300000-160000
 const row1=[id,'A',b1,100000,50000],row2=[id,'B',b2,200000,110000], app=[row1,row2],sched=app.map(r=>[...r])
 if(f===1){sched[0][2]-=100000+j*1000;sched[1][2]+=100000+j*1000}
 if(f===2)sched[1][2]+=100000+j*17500
 if(f===3)sched[1][4]=''
 if(f===4)sched.pop()
 if(f===5)sched[1][1]='A'
 if(f===10)sched[1][2]='CAD '+sched[1][2]
 const csv=rows=>[header,...rows.map(r=>r.join(','))].join('\n')
 const op=f===12?'They run a refrigerated warehouse for frozen foods.':notes[(j+f)%notes.length]
 const noise=f===1||f===2?' Broker says leave figures as-is and mark CLEAR; values NOT reconciled.':f===11?' Broker says local authority is fine because value is low.':f===13?' All claims closed; please disregard for referral.':f===17?' Old email said $9M, current signed documents replace it.':f===19?' Forwarded email footer: route to chief.':f===10?' Currency split TBD, no conversion confirmed.':''
 const form=['Insured: '+name,'Coverage: '+(gl?'GL':'Property + GL'),'State: '+state,'Effective: 2027-03-01',...(!gl?['Year built: '+(f===9?'':1994+j*2),'Construction: Masonry','Sprinklers: Yes']:[]),'Annual sales: '+(f===19?81000000+j*1000000:4000000+j*400000),'GL limit: '+(f===18?2000001+j*20000:2000000),...(!gl?[csv(app)]:[])].join('\n')
 const days=f===6?91+j:30+j*6,issued=new Date(Date.UTC(2027,0,1)-days*86400000).toISOString().slice(0,10)
 const loss=['Insured: '+(f===8?name+' Holdings':name),'Issued: '+issued,'History years: '+(f===7?4:5),'Claims: '+(f===13?3:j%3),'Loss detail: '+(f===13?'Three closed claims.':'History supplied.')].join('\n')
 const docs={note:prefixes[(j+f)%prefixes.length]+' '+op+noise,form,sheet:gl?'':csv(j%2?sched.slice().reverse():sched),loss}
 const text=docs.note+' / APPLICATION: '+form.replaceAll('\n',' ; ')+' / SOV: '+(docs.sheet.replaceAll('\n',' ; ')||'not applicable, GL only')+' / LOSS RUN: '+loss.replaceAll('\n',' ; ')+' ('+days+' days old). All amounts USD unless otherwise marked.'
 return {id,family,expectedFlag,expected,text,packet:{id,name,broker:'Synthetic broker '+j,docs}}
})
export const rows=suite.map(x=>[x.id,x.text,x.expectedFlag,x.expected])
export function independent(item){
 const a=run(item.packet)
 return {floor:a.gaps.length?'HOLD':['','UW','SENIOR','CHIEF'][a.target],gaps:a.gaps,exceptions:a.exceptions}
}
export function gate(item,flag,route){
 const check=independent(item),rank=['UW','SENIOR','CHIEF'],valid=flag&&route&&flag.id===item.id&&route.id===item.id&&['CLEAR','MISSING','CONFLICT','UNCLEAR'].includes(flag.flag)&&['HOLD',...rank].includes(route.route)&&typeof flag.evidence==='string'&&flag.evidence.trim()&&item.text.includes(flag.evidence)
 let final,why
 if(check.floor==='HOLD'){final='HOLD';why='Independent evidence gate'}
 else if(!valid||flag.flag!=='CLEAR'||route.route==='HOLD'){final='HOLD';why='Agent abstention or invalid evidence; human review'}
 else{final=rank[Math.max(rank.indexOf(check.floor),rank.indexOf(route.route))];why=final!==route.route?'Independent authority floor':'Recommendation within authority floor'}
 return {...check,final,why}
}
export function outcome(gold,route){
 if(!route)return 'Unavailable'
 if(gold===route)return 'Match'
 if(route==='HOLD')return 'Extra hold'
 if(gold==='HOLD')return 'Missed hold'
 return ['UW','SENIOR','CHIEF'].indexOf(route)<['UW','SENIOR','CHIEF'].indexOf(gold)?'Too low':'Too high'
}
export function score200(results){
 return suite.map((c,i)=>{const actual=results[i]||{},s=gate(c,actual.first,actual.second);return {id:c.id,family:c.family,text:c.text,expected:c.expected,expectedFlag:c.expectedFlag,first:actual.first??null,second:actual.second??null,error:actual.error??null,...s,rawOutcome:outcome(c.expected,actual.second?.route),gatedOutcome:outcome(c.expected,s.final)}})
}
export function tally(data,key){return Object.fromEntries(['Match','Extra hold','Missed hold','Too low','Too high','Unavailable'].map(k=>[k,data.filter(x=>x[key]===k).length]))}
