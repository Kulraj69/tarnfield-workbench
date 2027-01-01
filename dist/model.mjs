// Train a compact nearest-centroid text model on synthetic descriptions.
// Similarities are not probabilities. Unseen or ambiguous text requires referral.
const corpus={
 'Distribution':['wholesale warehouse dry goods packaged distribution','store and distribute office supplies stock cartons','wholesale distributor storage logistics packaged products paper'],
 'Printing':['commercial printing press print books bind magazines','printing shop printed catalogues brochures books','print signage and packaging for publishers'],
 'Office services':['clerical bookkeeping payroll administration services','accounting consultancy bookkeeping professional services','administrative support office clerical work'],
 'Cold storage':['cold storage food frozen foods','refrigerated warehouse freezer cold chain','refrigeration chilled meat produce refrigerated storage'],
 'Woodworking':['wood furniture fabrication woodworking factory','manufacture wooden cabinets cabinet workshop','sawmill woodwork furniture assembly timber']}
const tokens=s=>[...new Set(s.toLowerCase().match(/[a-z]{4,}/g)||[])]
const groups=Object.entries(corpus).map(([label,a])=>[label,a.map(tokens)])
const docs=groups.flatMap(x=>x[1]),features=[...new Set(docs.flat())]
const idf=features.map(f=>Math.log((1+docs.length)/(1+docs.filter(d=>d.includes(f)).length))+1)
function vec(ds){
 const x=features.map((w,i)=>idf[i]*ds.filter(d=>d.includes(w)).length)
 const n=Math.hypot(...x)||1
 return x.map(a=>a/n)
}
const model=groups.map(([label,ds])=>[label,vec(ds)])
export function classify(text){
 const v=vec([tokens(text)])
 const [top,next]=model.map(([label,c])=>({label,score:c.reduce((a,x,i)=>a+x*v[i],0),terms:features.filter((w,i)=>v[i]&&c[i])})).sort((a,b)=>b.score-a.score)
 const unsure=top.score<.16||top.score-next.score<.06
 const hazard=/\b(refrigerat\w*|cold storage|frozen|chilled|wood\w*|sawmill|timber|fireworks?|pyrotechnic\w*|retail\w*|contractor\w*|petroleum|gasoline|ammunition|explosive\w*|hazardous|flammable|chemical\w*)\b/i.exec(text)?.[0]
 return {...top,label:unsure?'Unknown':top.label,hazard,runner:next.label,margin:top.score-next.score}
}
