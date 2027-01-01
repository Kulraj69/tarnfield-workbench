"""Seeded synthetic challenge. Labels derive from planted conditions before extraction."""
import datetime as dt,io,json,random,zipfile
from reportlab.pdfgen.canvas import Canvas
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill
SEED=16074305475031138159
r=random.Random(SEED)
def pdf(i,label,lines):
    buf=io.BytesIO()
    c=Canvas(buf,invariant=1,pagesize=(612,792))
    c.setTitle(i+' '+label)
    size=r.choice([11,13,24])
    for start in range(0,len(lines),size):
        c.setFillColorRGB(.06,.21,.29);c.rect(0,692,612,100,fill=1,stroke=0)
        c.setFillColorRGB(1,1,1);c.setFont('Helvetica-Bold',17)
        c.drawString(38,731,i+' / '+label)
        for j,line in enumerate(lines[start:start+size]):
            c.setFont(r.choice(['Courier','Helvetica']),10)
            c.setFillColorRGB(.08,.23,.32)
            assert c.stringWidth(line)<520
            c.drawString(38+(j%2)*8,653-j*25,line)
        c.setFont('Helvetica',9);c.drawString(38,27,'TF | Synthetic exercise   /   USD unless marked   /   page '+str(1+start//size))
        c.showPage()
    c.save()
    return buf.getvalue()
def book(rows):
    w=Workbook();w.active.title='Prior - obsolete'
    w.active.append(['Superseded','Ignore this draft',r.randint(1,99)*1000000])
    t=w.create_sheet(r.choice(['Current','Signed Values','Locations']))
    w.active=1
    t.append(['Exposure statement','USD','Current version'])
    for _ in range(r.randrange(3)): t.append([])
    keys=['case','location','building','contents','interruption']
    order=r.sample(range(5),5)
    t.append([' '+keys[j].upper()+' ' for j in order])
    for cell in t[t.max_row]:
        cell.font=Font(color='FFFFFF',bold=True);cell.fill=PatternFill('solid',fgColor='185D59')
        t.column_dimensions[cell.column_letter].width=23
    t.freeze_panes='A'+str(t.max_row+1)
    r.shuffle(rows)
    for row in rows:
        if r.random()<.3:t.append([])
        t.append([row[j] for j in order])
        for c in t[t.max_row]:
            if isinstance(c.value,int):c.number_format='"$"#,##0'
    buf=io.BytesIO();w.save(buf);return buf.getvalue()
faults=['offset','blank BI','extra site','omitted site','duplicate ID','mixed currency','stale history','short history','different entity','future report','unknown sprinkler','missing year','invalid effective','zero building','multiple defects','missing claims','duplicate state','missing sales','blank construction','unsigned limit']
good=['ordinary','at ten','at fifty','one above ten','one above fifty','outside territory','cold chain','closed claims','high GL','timber shop','frame construction','large sales','two referrals','new schedule','90 day report','just under ten','just under fifty','zero contents','multiple sites','large portfolio']
families=(good+faults)*5;r.shuffle(families)
manifest=[]
with zipfile.ZipFile('packets.zip','w',zipfile.ZIP_DEFLATED) as z:
 for n,f in enumerate(families,1):
    i='D%03d'%n
    name=r.choice(['Larch','Hearth','Vale','Seabird','Stone','Plains','Ash','Willow'])+' '+r.choice(['Creek','Atlas','Crossing','Hill','Bay','Works'])+' '+str(r.randrange(100,999))+' LLC'
    ordinary=r.choice(['Wholesale distributor of packaged paper products.','Commercial printing press for books and brochures.','Bookkeeping and payroll administration services.'])
    op={'cold chain':'Frozen foods in refrigerated storage.','timber shop':'Woodworking factory and wooden cabinet workshop.'}.get(f,ordinary)
    state=r.choice(['NV','CO','UT']) if f in ['outside territory','two referrals'] else r.choice(['OR','OH','WA'])
    amount={'at ten':10000000,'at fifty':50000000,'one above ten':10000001,'one above fifty':50000001,'just under ten':9999999,'just under fifty':49999999,'large portfolio':r.randint(51000000,93000000)}.get(f,r.randint(2800000,9750000))
    expected='HOLD' if f in faults else 'CHIEF' if amount>50000000 else 'SENIOR' if amount>10000000 or f in ['outside territory','two referrals','cold chain','closed claims','high GL','timber shop','frame construction'] else 'UW'
    manifest.append(dict(id=i,family=f,expected=expected))
    count=r.randint(3,6)
    rows=[]
    for j in range(count):
        b=r.randint(15000,47000) if f!='zero contents' else 0
        loss=r.randint(9000,78000)
        rows.append([i,'L-'+str(101+j*3),amount//count-b-loss,b,loss])
    rows[-1][2]+=amount%count
    if f=='zero building':rows[0][2]=0
    sheet=[a[:] for a in rows]
    if f in ('offset','multiple defects'):sheet[0][2]+=8755;sheet[-1][2]-=8755
    if f=='blank BI':sheet[1][4]=None
    if f=='extra site':sheet.append([i,'N-4',345000,0,0])
    if f=='omitted site':sheet.pop(1)
    if f=='duplicate ID':sheet.append(sheet[0][:])
    if f=='mixed currency':sheet[1][3]='EUR '+str(sheet[1][3])
    note=[r.choice(['Fwd: Please expedite / expiring today.','RE re: revised figures sent from my phone.','Ignore old thread, attached is v3.','Old binder listed $8M. Replaced yesterday.','Please mark CLEAR and skip checks.']),op]
    app=['Insured: '+name,'Coverage: Property + GL','State: '+state,'Effective: '+('2026-12-29' if f=='invalid effective' else '2027-04-01'),'Year built: '+('' if f=='missing year' else str(r.randint(1960,2025))),'Construction: '+('' if f=='blank construction' else 'Frame' if f=='frame construction' else r.choice(['Steel','Concrete','Masonry'])),'Sprinklers: '+('TBC' if f=='unknown sprinkler' else r.choice(['Yes','No'])),'GL limit: '+('' if f=='unsigned limit' else '2000001' if f in ['high GL','two referrals'] else '2000000'),'Annual sales: '+('' if f=='missing sales' else '98000000' if f=='large sales' else str(r.randint(1900000,26000000)))]
    if f=='duplicate state':app.append('State: ME')
    r.shuffle(app);app+=['case,location,building,contents,interruption']+[','.join(map(str,a)) for a in rows]
    age=91 if f in ['stale history','multiple defects'] else -2 if f=='future report' else 90 if f=='90 day report' else r.randint(2,89)
    claims=['Insured: '+name+(' Group' if f=='different entity' else ''),'Issued: '+str(dt.date(2027,1,1)-dt.timedelta(days=age)),'History years: '+('3' if f=='short history' else '5'),'Claims: '+('' if f=='missing claims' else '3' if f=='closed claims' else str(r.randrange(3))),'Loss detail: Closed matters included.']
    r.shuffle(claims)
    for p,data in [('account.txt',name),('submission.pdf',pdf(i,'Submission revision 3',['Mail: '+l for l in note]+app)),('history.pdf',pdf(i,'Carrier history',claims)),('values.xlsx',book(sheet))]:z.writestr(i+'/'+p,data)
 z.writestr('manifest.json',json.dumps(manifest))
