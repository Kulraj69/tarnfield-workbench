"""Read one image-only submission per file. No ground truth is used for extraction."""
import os,subprocess,fitz,re,zipfile,json,io,sys,hashlib,concurrent.futures
from PIL import Image
from datetime import date,timedelta
fields='Account State Trade Built Limit Sales Claims History Age Building Schedule'.split()
def read_pdf(data,ident):
    pdf=fitz.open(stream=data,filetype='pdf')
    assert len(pdf)==1 and not pdf[0].get_text().strip() and pdf[0].get_images()
    pix=pdf[0].get_pixmap(matrix=fitz.Matrix(2,2),colorspace=fitz.csGRAY)
    buf=pix.tobytes('png')
    ocr=subprocess.run(['tesseract','stdin','stdout','--psm','6','-l','eng'],input=buf,capture_output=True,check=True,env=dict(os.environ,OMP_THREAD_LIMIT='1')).stdout.decode()
    vals={};errors=[]
    for k in fields:
        matches=re.findall(r'^\s*'+k+r'\b[ :|.-]*([^\n]*)$',ocr,re.M|re.I)
        if len(matches)!=1:errors.append(k)
        v=matches[0].strip() if len(matches)==1 else ''
        if k not in ('Trade','State','Account'):
            v=v.replace(',','').replace('$','').strip()
            if not re.fullmatch(r'\d{1,10}',v): errors.append(k);v=''
        vals[k]=v
    if not re.fullmatch('[A-Z]{2}',vals['State']):errors.append('State')
    if not re.fullmatch('[0-9]{6}',vals['Account']):errors.append('Account')
    if vals['Trade'].lower() not in ['printing','bookkeeping','woodworking','cold storage']:errors.append('Trade')
    if not vals['Age'] or int(vals['Age'])>999:errors.append('Age')
    d='' if 'Age' in errors else str(date(2027,1,1)-timedelta(days=int(vals['Age'])))
    name='Account '+vals['Account']
    # Template terms printed on all forms. No invented amount for a missing field.
    header='case,location,building,contents,interruption'
    def row(k):return ','.join([ident,'MAIN',vals[k],'0','0'])
    form='\n'.join(['Insured: '+name,'Coverage: Property + GL','State: '+vals['State'],'Year built: '+vals['Built'],'Construction: Steel','Sprinklers: Yes','Effective: 2027-03-01','Annual sales: '+vals['Sales'],'GL limit: '+vals['Limit'],header,row('Building')])
    loss='\n'.join(['Insured: '+name,'Issued: '+d,'History years: '+vals['History'],'Claims: '+vals['Claims'],'Loss detail: '+('' if errors else 'Summary supplied.')])
    docs=dict(note=vals['Trade'],form=form,sheet=header+'\n'+row('Schedule'),loss=loss)
    return dict(id=ident,ocr=ocr,fields=vals,uncertain=sorted(set(errors)),text=' ; '.join(docs.values()).replace('\n',' ; '),packet=dict(id=ident,name=name,broker='Synthetic',docs=docs))
def one(pair):
    name,data=pair
    return read_pdf(data,name[:-4])
if __name__=='__main__':
    with zipfile.ZipFile('scans.zip') as z,concurrent.futures.ProcessPoolExecutor(5) as pool:
        rows=list(pool.map(one,[(n,z.read(n)) for n in sorted(z.namelist())]))
    # Join labels and score OCR only after parsing finishes.
    gold=json.load(open('scan-key.json'))
    for r in rows:
        g=gold[r['id']]
        r.update(expected=g['expected'],family=g['family'],layout=g['layout'],differences=[k for k in fields if r['fields'][k]!=g['values'][k]])
    json.dump(rows,open('dist/scans.json','w'),separators=(',',':'))
    print(len(rows),'pages',sum(bool(x['differences']) for x in rows),'with transcription differences',sum(bool(x['uncertain']) for x in rows),'flagged')
