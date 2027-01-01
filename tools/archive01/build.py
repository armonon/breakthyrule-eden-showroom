"""Generate 150 web proofs. KIT and COL point to the supplied source folders."""
import csv, os, json, math, sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont

sys.path.insert(0,str(Path('tools/site/garment-bodies').resolve()))
from pattern import BODIES

def require(ok,reason):
    if not ok: raise ValueError(reason)

require(os.getenv('KIT') and os.getenv('COL'),'Set KIT and COL to the handoff and approved collection folders')
kit=Path(os.environ['KIT'])
col=Path(os.environ['COL'])
out=Path('archive-01')
out.joinpath('art').mkdir(parents=True,exist_ok=True)
for source in (kit/'artwork.json',col/'Collection.csv'):
    require(source.is_file(),f'Missing source {source}')
records={r['ID']:r for r in csv.DictReader((col/'Collection.csv').open(encoding='utf-8-sig'))}
bodies=json.loads(Path('site/data/gallery-bodies.json').read_text())
cuts={'hoodie':'hood-up','thermal':'thermal','crewneck':'crew','tee':'tee','long':'long-open'}
sys.path.insert(0,str(kit/'tools'))
from engine import art
from specs import BEAR,BELL
from caps import C
import numpy as np
from concurrent.futures import ThreadPoolExecutor

# Four exceptions, deliberately rebuilt from original plate pixels, not the photos.
def restore(r):
    i=r['picture']
    if i.startswith('olcott-'):
        data=art(i,(.17,.11,.868,.785),'L',lo=.44,hi=.93,shape='wide')
    elif i=='haeckel-0046':
        # Isolate the pair at the top, leaving the long trailing tentacles.
        data=art(i,(.026,.045,.947,.902),'C',lo=.095,hi=.27,fill=.002,sat=1.1,base=BELL,
            drop=[(.026,.045,.062,.415),(.51,.045,.95,.068),(.84,.045,.95,.089)],
            poly=[(.04,.04),(.95,.045),(.96,.37),(.82,.42),(.53,.45),(.39,.57),(.28,.63),(.23,.78),(.42,.89),(.04,.9)])
    elif i=='flamsteed-0096':
        data=art(i,(.03,.05,.97,.955),'P',poly=BEAR,out=.57,lo=.3,hi=1.,gamma=1.25,shape='wide')
    elif i=='jones-0136':
        data=art(i,(.283,.482,.622,.818),'K',sat=.95)
    else: raise ValueError(i)
    im=Image.fromarray((np.clip(data,0,1)*255+.5).astype(np.uint8))
    if i=='flamsteed-0096':
        # Seven decorative gold highlights in the approved interpretation.
        pen=ImageDraw.Draw(im)
        for x,y in ((.22,.29),(.40,.54),(.49,.67),(.59,.41),(.64,.19),(.76,.72),(.86,.29)):
            cx,cy=x*im.width,y*im.height
            pen.polygon([(cx+math.cos(j*math.pi/8)*(17 if j%4==0 else 9 if j%2==0 else 3),
                          cy+math.sin(j*math.pi/8)*(17 if j%4==0 else 9 if j%2==0 else 3)) for j in range(16)],fill='#d7ad60')
    return im.crop(im.getbbox())

# Upper edge, lower edge, max width in fractions of trunk. Reserve the ribbing.
limits={'hood-up':[(.165,.518,.83),(.086,.88,.84)],'tee':[(.15,.92,.74),(.077,.91,.74)],'long-open':[(.17,.92,.81),(.08,.91,.81)],'crew':[(.144,.885,.84),(.085,.88,.84)],'thermal':[(.15,.93,.82),(.085,.92,.83)]}
pieces={}
def texture(r,body):
    w,h=[bodies[body][k] for k in ('w','h')]
    top,foot,width=limits[body][r['side']=='back']
    for key in ('file','sleeve'):
        if not r.get(key):continue
        require(r.get(key) and (kit/r[key]).is_file(),f"Missing {key} for {r['id']} {r['side']}")
    im=Image.open(kit/r['file']).convert('RGBA') if r['file'] else restore(r)
    px=2100  # pixels per metre on both axes, independent of trunk size
    caption=r.get('caption',C[r['picture']]) if r['main'] else []
    reserve=.045 if caption else 0
    scale=min(width*w/im.width,((foot-top)*h-reserve)/im.height)
    size=tuple(round(v*scale*px) for v in im.size)
    artwork=im.resize(size,Image.Resampling.LANCZOS)
    # For narrow prints leave 32 cm of transparent width for source credits.
    W=max(size[0],round(.32*px) if caption else 0)
    H=size[1]+round(reserve*px)
    sheet=Image.new('RGBA',(W,H))
    sheet.alpha_composite(artwork,((W-size[0])//2,0))
    if caption:
        ink='#322519' if r['color'] in ('oatmeal','bone') else '#f6e7cf'
        font=ImageFont.truetype(os.environ.get('TYPEWRITER','/System/Library/Fonts/Courier.ttc'),30,index=1)
        require(len(caption)<=2,'Caption exceeds the two-line credit area')
        for i,line in enumerate(caption):
            require(font.getlength(line)<W,f"Credit too long: {line}")
            ImageDraw.Draw(sheet).text((W//2,H-55+34*i),line,font=font,fill=ink,anchor='mm')
    y=top+(.5 if r['side']=='back' else .33)*(foot-top-H/(px*h))
    if r.get('sleeve'):
        # Thermal pattern: 56 degree sleeve from shoulder (.235,.05), outer seam to cuff rib.
        full=Image.new('RGBA',(round(1.32*px),round(h*px)))
        full.alpha_composite(sheet,((full.width-W)//2,round(y*h*px)))
        tile=Image.open(kit/r['sleeve']).convert('RGBA')
        band=Image.new('RGBA',(round(.088*px),round(.44*px)))
        tile=tile.resize((band.width,round(band.width*tile.height/tile.width)),Image.Resampling.LANCZOS)
        for pos in range(0,band.height,tile.height):band.alpha_composite(tile,(0,pos))
        # Center on the seam, each pattern half carries half the strip.
        pattern=BODIES[body]
        angle=math.radians(pattern['angle'])
        require(.30+.44/2 < pattern['sleeve']-pattern['cuffrib'],'Band overlaps cuff')
        cx=pattern['sh']+.30*math.cos(angle)
        cy=pattern['slope']+.30*math.sin(angle)
        for sign in (-1,1):
            part=band.rotate(sign*(90-pattern["angle"]),expand=True,resample=Image.Resampling.BICUBIC)
            full.alpha_composite(part,(round(full.width/2+sign*cx*px-part.width/2),round(cy*px-part.height/2)))
        sheet=full
        W,H=full.size
        y=0
    box=[.5-W/(2*px*w),y,.5+W/(2*px*w),y+H/(px*h)]
    filename=r['id']+'-'+r['side']+'.webp'
    sheet.save(out/'art'/filename,quality=89,method=3)
    return dict(art='/archive-01/art/'+filename,box=box)
def adapt(printside,body,back):
    # Additional cuts share crew inks but fit the true pattern, preserving aspect.
    l,t,r,b=printside['box']
    w,h=(r-l)*bodies['crew']['w'],(b-t)*bodies['crew']['h']
    top,foot,wide=limits[body][back]
    bw,bh=bodies[body]['w'],bodies[body]['h']
    scale=min(wide*bw/w,(foot-top)*bh/h)
    x,y=scale*w/bw,scale*h/bh
    start=top+(.5 if back else .33)*(foot-top-y)
    return dict(art=printside['art'],box=[.5-x/2,start,.5+x/2,start+y])
def build(pair):
    key,sides=pair
    row=records[key]
    r=sides['front']
    body=cuts[r['garment']]
    p=dict(id=key,body=body,cloth=r['hex'],tall=None,photos=[],picture=r['picture'],cut=r['garment'],name=row['Name'],color=row['Color'],book=row['Book'],author=row['Creator'],year=row['Year'],url=row['Reading URL'],original=row['Original scan URL'],title=row['SEO title'],description=row['Meta description'],frontAlt=row['Front alt text'],backAlt=row['Back alt text'])
    # The rebuilt Moresque front lacks the sleeve key. Both sheet halves
    # must use the same band across the sewn edge.
    bands={v['sleeve'] for v in sides.values() if v.get('sleeve')}
    require(len(bands)<=1,'Inconsistent bands on '+key)
    for side,item in sides.items():
        if bands:item=dict(item,sleeve=next(iter(bands)))
        require(row['Picture ID']==item['picture'] and p['cloth']==item['hex'],key)
        p[side]=texture(item,body)
    return p
pairs={}
for item in json.loads((kit/'artwork.json').read_text()):
    sides=pairs.setdefault(item['id'],{})
    require(item['side'] not in sides,item['id'])
    sides[item['side']]=item
require(len(pairs)==90 and all(set(s)=={'front','back'} for s in pairs.values()),'Incomplete kit')
with ThreadPoolExecutor(5) as pool:
    for p in pool.map(build,pairs.items()):
        pieces[p['id']]=p
        if p['cut']!='crewneck':continue
        for cut,name in [('tee','T-Shirt'),('long','Long Sleeve')]:
            key=p['picture']+'-'+cut
            q=dict(p,id=key,cut=cut,body=cuts[cut])
            for field in ['name','title','description','frontAlt','backAlt']:
                q[field]=q[field].replace('Crewneck Sweatshirt',name).replace('crewneck sweatshirt',name.lower()).replace('crewneck',name.lower())
            for side in ['front','back']:q[side]=adapt(p[side],q['body'],side=='back')
            pieces[key]=q
require(len(pieces)==150,'Incomplete collection')
(out/'pieces.json').write_text(json.dumps(pieces,indent=2,ensure_ascii=False)+'\n')
