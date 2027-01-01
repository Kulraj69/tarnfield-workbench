from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from openpyxl import Workbook
from datetime import date,timedelta
import json
base=Path(__file__).resolve().parents[1]/'dist'
cases=[]
def pdf(path,title,content):
 c=Canvas(str(path),pagesize=(612,792),invariant=True)
 c.setTitle(title);c.setFillColorRGB(.06,.18,.23);c.rect(0,690,612,102,fill=True,stroke=False)
 c.setFillColorRGB(1,1,1);c.setFont('Helvetica-Bold',20);c.drawString(36,730,title)
 c.setFillColorRGB(.1,.2,.25);c.setFont('Helvetica',11)
 for i,line in enumerate(content.splitlines()):c.drawString(36,650-i*26,line)
 c.drawString(36,40,'Synthetic demonstration only   /   No insurance coverage provided')
 c.save()
def case(n,name,broker,ops,wait,values,edits=[],year='2004',age=38,years=5,line='Property + GL',state='OH',claims=0):
 id=f'TC-{n}'
 path=base/'packets'/id;path.mkdir(parents=True,exist_ok=True)
 a={'Insured':name,'Coverage':line,'State':state,'Effective':'2027-03-01'}
 if line!='GL':a.update({'Year built':year,'Construction':'Masonry','Sprinklers':'Yes'})
 if 'GL' in line:a.update({'Annual sales':5000000,'GL limit':2000000})
 left=[['case','location','building','contents','interruption']]+[[id,'L'+str(i+1),*r] for i,r in enumerate(values)]
 right=[r[:] for r in left]
 for i,j,v in edits:right[i][j]=v
 csv=lambda rows:'\n'.join(','.join(map(str,r)) for r in rows)
 docs={'note':f'Please review {name} for March 1. They {ops}.','form':'\n'.join(f'{k}: {v}' for k,v in a.items())+('\n'+csv(left) if values else ''),'sheet':csv(right) if values else '','loss':f"Insured: {name}\nIssued: {(date(2027,1,1)-timedelta(days=age)).isoformat()}\nHistory years: {years}\nClaims: {claims}\nLoss detail: "+('Water damage, closed' if claims else 'None reported') if age>=0 else ''}
 pdf(path/'application.pdf','Commercial application',docs['form'])
 if docs['loss']:pdf(path/'claims.pdf','Loss history',docs['loss'])
 if values:
  wb=Workbook();ws=wb.active;ws.title='Values'
  for r in right:ws.append(r)
  for col in 'ABCDE':ws.column_dimensions[col].width=20
  wb.save(path/'values.xlsx')
 (path/'cover.txt').write_text(docs['note'])
 cases.append(dict(id=id,name=name,broker=broker,wait=wait,docs=docs))
case(1048,'Alder & Finch','Halden Brokerage','store and distribute packaged office supplies',5,[(3100000,950000,210000),(2600000,400000,300000),(1350000,320000,180000)],[(1,2,2550000),(2,2,3150000)])
case(1051,'Delmar Print Works','Halden Brokerage','print books and commercial brochures',6,[(6200000,800000,200000),(5200000,700000,200000),(4200000,800000,100000)],year='',claims=1)
case(1055,'Pine Works','Westmere Insurance','distribute packaged office products through a dry warehouse',7,[(8650000,1200000,100000)],[(1,2,8850000)],state='OR')
case(1062,'Westbay Paper','Pike and Lowe','distribute packaged paper and office products',3,[(2450000,890000,150000),(1150000,440000,110000)],state='WA')
case(1064,'Orrin Cold Storage','Orchard Risk','run a refrigerated warehouse for frozen foods',4,[(3300000,400000,130000),(2700000,500000,123000)],age=104,years=3)
case(1068,'Lakefront Distribution','Carrow Partners','operate a dry warehouse for packaged wholesale goods',6,[(29100000,5000000,600000),(18000000,1300000,200000)],line='Property')
case(1070,'Harbor Print','Carrow Partners','print catalogues and bind books for publishers',2,[],line='GL',age=-1)
case(1071,'Meadow Office Services','Hearth Brokerage','provide bookkeeping and office administration services',1,[],line='GL')
case(1072,'Northwind Foods','Orchard Risk','handle refrigerated food storage and chilled distribution',2,[(4300000,700000,100000)],state='IL')
(base/'cases.mjs').write_text('export const cases='+json.dumps(cases,indent=2)+'\n')
