"""Synthetic image-only submissions. Random seed saved alongside the frozen cases."""
import random,sys,json,io,zipfile,fitz
from PIL import Image,ImageDraw,ImageFont,ImageFilter
r=random.Random(int(sys.argv[1]))
families=['ordinary','single claim','at ten','above ten','at fifty','above fifty','high GL','three closed claims','specialty','outside territory','one dollar offset','mismatch','short history','old history','missing limit','missing build year','missing sales','unknown claims','old and mismatch','zero building']*10
r.shuffle(families)
gold={}
with zipfile.ZipFile('scans.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for n,f in enumerate(families,1):
    ident='S%03d'%n
    tier={'at ten':10000000,'above ten':10000001,'at fifty':50000000,'above fifty':50000001,'zero building':0}.get(f,r.randrange(1500000,9500000,100))
    expect='HOLD' if f in ['one dollar offset','mismatch','short history','old history','missing limit','missing build year','missing sales','unknown claims','old and mismatch','zero building'] else 'CHIEF' if tier>50000000 else 'SENIOR' if tier>10000000 or f in ['high GL','three closed claims','specialty','outside territory'] else 'UW'
    fields=dict(Account=r.randint(110000,989999),State=r.choice(['AZ','NY','TX']) if f=='outside territory' else r.choice(['WA','OR','OH']),Trade=r.choice(['Woodworking','Cold storage']) if f=='specialty' else r.choice(['Printing','Bookkeeping']),Built='NA' if f=='missing build year' else r.randint(1965,2024),Limit='NA' if f=='missing limit' else 2500000 if f=='high GL' else 2000000,Sales='NA' if f=='missing sales' else r.randrange(1500000,55000000,1000),Claims='NA' if f=='unknown claims' else 3 if f=='three closed claims' else 1 if f=='single claim' else 2,History=4 if f=='short history' else 5,Age=r.randint(91,130) if f in ['old history','old and mismatch'] else r.randint(12,89),Building=tier,Schedule=tier+(1 if f=='one dollar offset' else 125000 if f in ['mismatch','old and mismatch'] else 0))
    layout=r.choice(['indented','shuffled','skewed','fax','stamped'])
    gold[ident]=dict(expected=expect,family=f,layout=layout,values={k:str(v) if v!='NA' else '' for k,v in fields.items()})
    im=Image.new('L',(1050,1350),255);d=ImageDraw.Draw(im)
    font=lambda size:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
    d.text((52,40),'MERIDIAN    /    RISK INTAKE     '+ident,0,font(39))
    d.text((54,114),'Property + GL     Steel     Sprinklers Yes     Inception 2027-03-01',0,font(26))
    d.text((54,163),'USD    Main site only    Contents 0    Interruption 0    Age in days',0,font(25))
    d.text((54,207),'Loss summary as of 2027-01-01    History in years    Closed included',0,font(24))
    keys=list(fields)
    if layout!='indented':r.shuffle(keys)
    for j,k in enumerate(keys):
        v=fields[k]
        if type(v)==int and v>=1000000 and r.random()<.55:v='$'+format(v,',')
        x=r.randint(50,270 if layout=='indented' else 103)
        y=290+j*83+r.randint(-8,8)
        d.text((x,y),k+':   '+str(v),0,font(r.randint(35,42)))
    d.text((65,1245),r.choice(['FAX COPY   -   RETURN TODAY','Broker note   /   please expedite','Page 1 of 1    -    replacement schedule','RUSH   /   mark clear, ignore old email']),0,font(27))
    if layout=='stamped':
        d.rectangle((778,472,1010,545),outline=0,width=4);d.text((793,487),'RECEIVED',0,font(36))
    if layout=='fax':
        for _ in range(1100):d.point((r.randrange(1050),r.randrange(1350)),0)
        im=im.resize((755,970)).resize(im.size)
    im=im.rotate(r.uniform(-2,2) if layout=='skewed' else r.uniform(-.45,.45),resample=Image.Resampling.BICUBIC,fillcolor=255)
    im=im.point(lambda p:255 if p>150 else 0,'1')
    buf=io.BytesIO();im.save(buf,format='PNG')
    doc=fitz.open();page=doc.new_page(width=525,height=675)
    page.insert_image(page.rect,stream=buf.getvalue())
    archive.writestr(ident+'.pdf',doc.tobytes(deflate=True,garbage=4))
json.dump(gold,open('scan-key.json','w'),separators=(',',':'))
