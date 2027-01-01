"""Extract only from the stored document bytes. Fail on unrecognized formats."""
import io,json,zipfile,hashlib
from pypdf import PdfReader
import openpyxl
HEADER='case,location,building,contents,interruption'
def readpdf(raw,ident):
    pages=PdfReader(io.BytesIO(raw)).pages
    lines=[]
    for page in pages:
        text=page.extract_text().splitlines()
        if not text or not text[0].startswith(ident+' / '): raise ValueError('Unknown PDF')
        lines.extend(x.strip() for x in text[1:] if x.strip() and not x.startswith('TF |'))
    return lines
def readbook(raw):
    w=openpyxl.load_workbook(io.BytesIO(raw),read_only=True,data_only=False)
    tabs=[t for t in w if t.title.lower().strip() in ('current','signed values','locations')]
    if len(tabs)!=1: raise ValueError('Ambiguous sheet')
    rows=iter(tabs[0].values)
    keys=HEADER.split(',')
    for row in rows:
        cols=[str(x).strip().lower() for x in row]
        if sorted(cols)==sorted(keys): break
    else: raise ValueError('Missing headings')
    body=[HEADER]
    for row in rows:
        if all(x is None for x in row):continue
        vals=[row[cols.index(k)] for k in keys]
        if any(str(x).startswith('=') for x in vals):raise ValueError('Unverified formula')
        body.append(','.join('' if x is None else str(x).strip() for x in vals))
    return '\n'.join(body)
def extract(z,i):
    get=lambda p:z.read(i+'/'+p)
    app=readpdf(get('submission.pdf'),i)
    loss=readpdf(get('history.pdf'),i)
    note=' '.join(l[6:] for l in app if l.startswith('Mail: '))
    form='\n'.join(l for l in app if not l.startswith('Mail: '))
    docs=dict(note=note,form=form,sheet=readbook(get('values.xlsx')),loss='\n'.join(loss))
    text=' / '.join(k.upper()+': '+v.replace('\n',' ; ') for k,v in docs.items())
    return dict(text=text,packet=dict(id=i,name=get('account.txt').decode().strip(),broker='Synthetic',docs=docs))
if __name__=='__main__':
    out=[]
    with zipfile.ZipFile('packets.zip') as z:
        for row in json.loads(z.read('manifest.json')):
            try: row.update(extract(z,row['id']))
            except Exception as e: row['extractionError']=type(e).__name__
            out.append(row)
    data=json.dumps(out,ensure_ascii=True,separators=(',',':')).encode()
    open('fresh.json','wb').write(data)
    print('DOCUMENTS',len(out),'errors',sum('extractionError' in r for r in out),'SHA256',hashlib.sha256(data).hexdigest())
