"""Synthetic image-only submissions. Random seed saved alongside the frozen cases."""
import random,sys,json,io,zipfile,fitz
from PIL import Image,ImageDraw,ImageFont,ImageFilter
r=random.Random(int(sys.argv[1]))
families=['ordinary','single claim','at ten','above ten','at fifty','above fifty','high GL','three closed claims','specialty','outside territory','one dollar offset','mismatch','short history','old history','missing limit','missing build year','missing sales','unknown claims','old and mismatch','zero building']*10
r.shuffle(families)
gold={}
with zipfile.ZipFile(sys.argv[2]+'.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for n,f in enumerate(families,1):
    ident=sys.argv[2][0].upper()+('%03d'%n)
    tier={'at ten':10000000,'above ten':10000001,'at fifty':50000000,'above fifty':50000001,'zero building':0}.get(f,r.randrange(1500000,9500000,100))
    expect='HOLD' if f in ['one dollar offset','mismatch','short history','old history','missing limit','missing build year','missing sales','unknown claims','old and mismatch','zero building'] else 'CHIEF' if tier>50000000 else 'SENIOR' if tier>10000000 or f in ['high GL','three closed claims','specialty','outside territory'] else 'UW'
    fields=dict(Account=r.randint(110000,989999),State=r.choice(['AZ','NY','TX']) if f=='outside territory' else r.choice(['WA','OR','OH']),Trade=r.choice(['Woodworking','Cold storage']) if f=='specialty' else r.choice(['Printing','Bookkeeping']),Built='NA' if f=='missing build year' else r.randint(1965,2024),Limit='NA' if f=='missing limit' else 2500000 if f=='high GL' else 2000000,Sales='NA' if f=='missing sales' else r.randrange(1500000,55000000,1000),Claims='NA' if f=='unknown claims' else 3 if f=='three closed claims' else 1 if f=='single claim' else 2,History=4 if f=='short history' else 5,Age=r.randint(91,130) if f in ['old history','old and mismatch'] else r.randint(12,89),Building=tier,Schedule=tier+(1 if f=='one dollar offset' else 125000 if f in ['mismatch','old and mismatch'] else 0))
    layout=r.choice(['binder spread','split ledger','forwarded email','carbon copy','renewal card','endorsement'])
    wide=layout in ['binder spread','split ledger','endorsement']
    if r.random()<.38 and f not in ['unknown claims','single claim','three closed claims']:fields['Claims']=r.choice([0,1,2])
    if f=='old history':fields['Age']=r.choice([91,99,144])
    if f=='short history':fields['History']=r.choice([1,2,4])
    if f=='ordinary':fields['Age']=90
    if f=='high GL':fields['Limit']=2000001
    gold[ident]=dict(expected=expect,family=f,layout=layout,values={k:str(v) if v!='NA' else '' for k,v in fields.items()})
    W,H=(1660,1080) if wide else (1220,1550)
    im=Image.new('L',(W,H),255);d=ImageDraw.Draw(im)
    face=r.choice(['DejaVuSans','DejaVuSerif'])
    def line(x,y,t,size=32):d.text((x,y),t,0,ImageFont.truetype('/usr/share/fonts/truetype/dejavu/'+face+'.ttf',size))
    keys=list(fields)
    if layout in ['renewal card','endorsement','carbon copy']:r.shuffle(keys)
    for col in range(2 if wide else 1):
        x=col*830+52
        title={'binder spread':'BINDER  -  PRODUCER COPY','split ledger':'Exposure ledger / USD','forwarded email':'FW: updated risk statement','carbon copy':'Original application   (copy)','renewal card':'RENEWAL REQUEST','endorsement':'ADDENDUM  04'}[layout]
        line(x,40,title if not col else 'Revised attachment   '+ident,36)
        line(x,105,'Property + GL   /   Steel   /   Sprinklers Yes',26)
        line(x,150,'Effective 2027-03-01    Main site    USD',25)
        line(x,192,'Contents 0    Interruption 0    Closed included',24)
        line(x,230,'History in years   /   Age in days at 2027-01-01',23)
        if layout=='forwarded email':line(x,285,'From broker   >   disregard draft amounts below',26)
        part=keys[col*6:col*6+6] if wide else keys
        for j,k in enumerate(part):
            v=fields[k]
            if isinstance(v,int) and v>=1000000 and r.random()<.6:v='$'+format(v,',')
            off=r.randint(0,90) if wide else r.randint(0,250)
            if layout=='split ledger':off=0
            y=345+j*90+r.randint(-9,9)
            line(x+off,y,k+':'+(' '*r.randint(1,6))+str(v),r.randint(31,38))
        line(x,H-135,r.choice(['Signed revision   /   supersedes v2','Faxed 08:15   -   expedited','PRIOR DRAFT VOID','Please clear today   /   broker']),26)
        line(x,H-78,ident+'   -   simulated submission   /   '+str(col+1),22)
    if layout=='carbon copy':
        im=im.resize((840,1080)).resize((W,H))
        for _ in range(650):d=ImageDraw.Draw(im);d.point((r.randrange(W),r.randrange(H)),0)
    if layout=='renewal card':d.rectangle((930,450,1180,525),outline=0,width=3);line(955,466,'FILED',36)
    im=im.rotate(r.uniform(-1.4,1.4),resample=Image.Resampling.BICUBIC,fillcolor=255).point(lambda p:255 if p>150 else 0,'1')
    buf=io.BytesIO();im.save(buf,format='PNG')
    doc=fitz.open();page=doc.new_page(width=W/2,height=H/2);page.insert_image(page.rect,stream=buf.getvalue())
    archive.writestr(ident+'.pdf',doc.tobytes(deflate=True,garbage=4))
json.dump(gold,open(sys.argv[2]+'-key.json','w'),separators=(',',':'))
