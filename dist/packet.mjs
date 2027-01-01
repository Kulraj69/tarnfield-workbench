import {run} from './core.mjs'
const million=n=>'$'+(n/1e6)+'M'
export function summarize(c){
 const a=run(c),v=a.values
 const values=v?'App TIV '+million(v.totals[0])+', schedule TIV '+million(v.totals[1])+'. '+v.issues.map(r=>r.site+' '+r.field+' app '+million(r.x)+' vs schedule '+million(r.y)+'. ').join('')+(a.a['Year built']?'':'Year built missing. '):''
 const claims=a.age===null?'Claims history missing.':a.loss['History years']+' years of claims issued '+a.age+' days ago, '+a.loss.Claims+' claims.'
 return a.a.State+' '+(a.property?a.a.Coverage:'GL only')+'. '+c.docs.note.split('They ')[1]+' '+values+(a.gl?'GL limit '+million(+a.a['GL limit'])+'. ':'')+claims
}
