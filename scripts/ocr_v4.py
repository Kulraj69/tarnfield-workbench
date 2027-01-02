"""Retrospective multi-pass OCR. Extract first; evaluation labels are joined only after.
Two independent page views plus archived parser output; disagreements stay unresolved.
No expected routes, fixture families, or reference digits are used for inference."""
import concurrent.futures, csv, io, json, os, re, subprocess, sys, zipfile
import fitz
import numpy as np
from PIL import Image, ImageFilter
from datetime import date, timedelta
from collections import Counter
from ocr_v3 import fields

def deskew(im):
    small=im.resize((im.width//3,im.height//3))
    def score(angle):
        arr=np.asarray(small.rotate(angle,fillcolor=255))
        p=(arr<170).sum(axis=1).astype(float)
        return np.square(np.diff(p)).sum()
    angle=max((i/5 for i in range(-8,9)),key=score)
    return im.rotate(angle,resample=Image.Resampling.BICUBIC,fillcolor=255)

def OCR(im,psm,format=None):
    b=io.BytesIO();im.save(b,'PNG')
    return subprocess.run(['tesseract','stdin','stdout','--psm',str(psm),'-l','eng']+([format] if format else []),input=b.getvalue(),capture_output=True,check=True,env=dict(os.environ,OMP_THREAD_LIMIT='1')).stdout.decode()

def view(im):
    if im.width>im.height:
        w,h=im.size
        p=Image.new('L',(w//2,h*2+30),255)
        p.paste(im.crop((0,0,w//2,h)));p.paste(im.crop((w//2,0,w,h)),(0,h+30))
        return p
    return im

def parse(t):
    # Accept surrounding scanner punctuation, but not a guessed digit or a neighboring value.
    d={}
    for k in fields:
        m=re.findall(r"^\s*[^A-Za-z0-9\n]*"+k+r"\s*[:;|]\s*([^\n]+)$",t,re.M|re.I)
        if len(m)!=1:continue
        v=m[0].strip()
        if k in ('Trade','State'):
            pat=r"^\W*(Printing|Bookkeeping|Woodworking|Cold storage)\b" if k=='Trade' else r"^\W*([A-Z]{2})\b"
            hit=re.match(pat,v)
            if not hit:continue
            v=hit[1]
        else:
            hit=re.match(r"^[^A-Za-z0-9]*((?:NA)|[0-9][0-9, ]*)\b",v)
            if not hit:continue
            v=hit[1].replace(',','').replace(' ','')
            if v=='NA':d[k]='';continue
            if not re.fullmatch(r'\d{1,10}',v):continue
            if k=='Account' and not re.fullmatch(r'\d{6}',v):continue
        d[k]=v
    return d

def reconcile_reads(old,a,b,extra=None,crop=None):
    pa,pb=parse(a),parse(b)
    pe=parse(extra) if extra else {}
    pc=parse(crop) if crop else {}
    values={};uncertain=[];votes={}
    for k in fields:
        prior=old['fields'].get(k)
        readings=[prior if prior else None,pa.get(k),pb.get(k),pe.get(k),pc.get(k)]
        options=Counter(x for x in readings if x is not None)
        v,n=options.most_common(1)[0] if options else ('',0)
        if n<2 or len(options)>1 and n<=sum(options.values())-n:
            uncertain.append(k);v=''
        values[k]=v
        votes[k]=readings
    return values,uncertain,votes

def third(data):
    with fitz.open(stream=data,filetype='pdf') as pdf:
        pix=pdf[0].get_pixmap(matrix=fitz.Matrix(3,3),colorspace=fitz.csGRAY)
        im=Image.frombytes('L',(pix.width,pix.height),pix.samples)
    return OCR(view(deskew(im).filter(ImageFilter.MedianFilter(3))),4)

def crop_fields(data,keys):
    with fitz.open(stream=data,filetype='pdf') as pdf:
        pix=pdf[0].get_pixmap(matrix=fitz.Matrix(4,4),colorspace=fitz.csGRAY)
        im=Image.frombytes('L',(pix.width,pix.height),pix.samples)
    im=view(deskew(im))
    words=list(csv.DictReader(io.StringIO(OCR(im,6,'tsv')),delimiter='\t'))
    results=[]
    for k in keys:
        hits=[w for w in words if re.fullmatch(k+r'[:;|]',w.get('text',''),re.I)]
        if len(hits)!=1:continue
        w=hits[0];y=int(w['top']);h=int(w['height'])
        part=im.crop((0,max(0,y-h//2),im.width,min(im.height,y+2*h)))
        results.append(OCR(part,7))
    return '\n'.join(results)

def process(pair):
    old,data=pair
    with fitz.open(stream=data,filetype='pdf') as pdf:
        pix=pdf[0].get_pixmap(matrix=fitz.Matrix(2,2),colorspace=fitz.csGRAY)
        im=Image.frombytes('L',(pix.width,pix.height),pix.samples)
    im=deskew(im)
    a=OCR(view(im),6)
    b=OCR(view(im.resize((int(im.width*1.4),int(im.height*1.4)),Image.Resampling.LANCZOS).filter(ImageFilter.MedianFilter(3))),11)
    return assemble(old,data,a,b)

def assemble(old,data,a,b):
    values,uncertain,votes=reconcile_reads(old,a,b)
    extra=''
    if uncertain or any(len(set(x for x in v if x is not None))>1 for v in votes.values()):
        extra=third(data)
        values,uncertain,votes=reconcile_reads(old,a,b,extra)
    crop=''
    if uncertain:
        crop=crop_fields(data,uncertain)
        values,uncertain,votes=reconcile_reads(old,a,b,extra,crop)
    name='Account '+values['Account']; ident=old['id']
    age=values['Age'];d=str(date(2027,1,1)-timedelta(days=int(age))) if age and int(age)<1000 else ''
    header='case,location,building,contents,interruption'
    row=lambda k:','.join([ident,'MAIN',values[k],'0','0'])
    form='\n'.join(['Insured: '+name,'Coverage: Property + GL','State: '+values['State'],'Year built: '+values['Built'],'Construction: Steel','Sprinklers: Yes','Effective: 2027-03-01','Annual sales: '+values['Sales'],'GL limit: '+values['Limit'],header,row('Building')])
    loss='\n'.join(['Insured: '+name,'Issued: '+d,'History years: '+values['History'],'Claims: '+values['Claims'],'Loss detail: '+('' if uncertain else 'Summary supplied.')])
    docs=dict(note=values['Trade'],form=form,sheet=header+'\n'+row('Schedule'),loss=loss)
    return dict(id=ident,ocr=a,alternate=b,third=extra,crop=crop,fields=values,uncertain=uncertain,votes=votes,text=' ; '.join(docs.values()).replace('\n',' ; '),packet=dict(id=ident,name=name,broker='Synthetic',docs=docs))

def refine(pair):
    old,captured,data=pair
    return assemble(old,data,captured["ocr"],captured["alternate"])

def region(n):
    old=json.load(open('dist/'+n+'-clean.json'))
    with zipfile.ZipFile('dist/'+n+'.zip') as z, concurrent.futures.ProcessPoolExecutor(8) as pool:
        path='dist/'+n+'-consensus.json'
        if '--refine' in sys.argv:
            captured=json.load(open(path));pairs=[(x,y,z.read(x['id']+'.pdf')) for x,y in zip(old,captured)];fn=refine
        else:
            pairs=[(x,z.read(x['id']+'.pdf')) for x in old];fn=process
        rows=[]
        for x in pool.map(fn,pairs):
            rows.append(x)
            if len(rows)%25==0: print(n,len(rows),flush=True)
    key=json.load(open(n+'-key.json'))
    for r in rows:
        g=key[r['id']]
        r.update(expected=g['expected'],family=g['family'],layout=g['layout'],differences=[k for k in fields if r['fields'][k]!=g['values'][k]])
    json.dump(rows,open('dist/'+n+'-consensus.json','w'),separators=(',',':'))
    print(n,len(rows),'exact',sum(not x['differences'] for x in rows),'flagged',sum(bool(x['uncertain']) for x in rows),'silent',sum(bool(x['differences']) and not x['uncertain'] for x in rows),flush=True)
if __name__=='__main__':
    for n in [x for x in sys.argv[1:] if not x.startswith('--')] or ['east','west']:region(n)
