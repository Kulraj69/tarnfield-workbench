async function workbook(f){
 const b=await f.arrayBuffer(),v=new DataView(b),n=i=>v.getUint16(i,true),u=i=>v.getUint32(i,true)
 let end=b.byteLength-22
 while(end>=0&&u(end)!==0x06054b50)end--
 if(end<0||n(end+10)>120)throw Error('Invalid or oversized workbook')
 const xml={}
 let i=u(end+16)
 for(let k=0;k<n(end+10);k++){
  if(u(i)!==0x02014b50)throw Error('Invalid ZIP directory')
  const name=new TextDecoder().decode(b.slice(i+46,i+46+n(i+28)))
  if(/^xl\/worksheets\/sheet(?!1\.)/.test(name))throw Error('Use just one worksheet.')
  if(/^xl\/(worksheets\/sheet1|sharedStrings)\.xml$/.test(name)){
   const off=u(i+42),start=off+30+n(off+26)+n(off+28)
   if(u(i+24)>1e6||![0,8].includes(n(i+10)))throw Error('Unsupported compression or size.')
   let stream=new Blob([new Uint8Array(b,start,u(i+20))]).stream()
   if(n(i+10)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
   const reader=stream.getReader(),parts=[];let len=0
   while(true){const {value,done}=await reader.read();if(done)break
    len+=value.length;if(len>1e6){reader.cancel();throw Error('Worksheet exceeds 1 MB')}
    parts.push(value)}
   const text=await new Blob(parts).text()
   if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Unsupported XML')
   xml[name]=new DOMParser().parseFromString(text,'application/xml')
  }
  i+=46+n(i+28)+n(i+30)+n(i+32)
 }
 const shared=Array.from(xml['xl/sharedStrings.xml']?.querySelectorAll('si')||[],x=>x.textContent)
 const doc=xml['xl/worksheets/sheet1.xml']
 if(!doc||doc.querySelector('parsererror,f'))throw Error('Use plain values in one sheet, without formulas.')
 return Array.from(doc.querySelectorAll('row'),r=>{
  const cells=Array(5).fill('')
  for(const c of r.querySelectorAll('c')){
   const col=c.getAttribute('r').replace(/\d+$/,'')
   if(!/^[A-E]$/.test(col))throw Error('Use the five-column template.')
   const value=c.querySelector('v')?.textContent??c.querySelector('is')?.textContent??''
   const s=c.getAttribute('t')==='s'?shared[Number(value)]:value
   if(typeof s!=='string'||/[,\r\n]/.test(s))throw Error('Unsupported cell.')
   cells[col.charCodeAt(0)-65]=s
  }
  return cells.join(',')
 }).join('\n')
}
export async function readFile(f){
 if(f.size>2500000)throw Error('Maximum file size 2.5 MB.')
 if(/\.xlsx$/i.test(f.name))return workbook(f)
 if(/\.pdf$/i.test(f.name)){
  const pdf=await import('./vendor/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href
  const doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,enableXfa:false}).promise
  try{
   if(doc.numPages>10)throw Error('Maximum ten pages.')
   const lines=[]
   for(let i=1;i<=doc.numPages;i++){
    const content=await (await doc.getPage(i)).getTextContent()
    let y=null
    for(const item of content.items){
     if(!item.str?.trim())continue
     if(y!==null&&Math.abs(y-item.transform[5])<2)lines[lines.length-1]+=' '+item.str.trim()
     else lines.push(item.str.trim())
     y=item.transform[5]
    }
   }
   if(!lines.length)throw Error('Use a searchable PDF with text.')
   return lines.filter(s=>!['Commercial application','Loss history','Synthetic demonstration only / No insurance coverage provided'].includes(s.replace(/\s+/g,' '))).join('\n')
  }finally{await doc.destroy()}
 }
 if(!/\.(txt|csv)$/i.test(f.name))throw Error('Use TXT, CSV, PDF or XLSX.')
 return f.text()
}
