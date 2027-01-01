"""Generate six web proofs. KIT and COL point to the supplied source folders."""
import csv, os, json, math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont

kit=Path(os.environ['KIT'])
col=Path(os.environ['COL'])
out=Path('archive-01')
out.joinpath('art').mkdir(parents=True,exist_ok=True)
records={r['ID']:r for r in csv.DictReader((col/'Collection.csv').open(encoding='utf-8-sig'))}
bodies=json.loads(Path('site/data/gallery-bodies.json').read_text())
cuts={'hoodie':'hood','thermal':'thermal','crewneck':'crew'}
pictures=['flamsteed-0064','jones-0202']
# Upper edge, lower edge, max width in fractions of trunk. Reserve the ribbing.
limits={'hood':[(.154,.515,.83),(.36,.886,.84)],'crew':[(.144,.885,.84),(.085,.88,.84)],'thermal':[(.15,.93,.82),(.085,.92,.83)]}
pieces={}
def texture(r,body):
    w,h=[bodies[body][k] for k in ('w','h')]
    top,foot,width=limits[body][r['side']=='back']
    im=Image.open(kit/r['file']).convert('RGBA')
    px=2100
    caption=r.get('caption',[])
    reserve=.045 if caption else 0
    scale=min(width*w/im.width,((foot-top)*h-reserve)/im.height)
    size=tuple(round(v*scale*px) for v in im.size)
    artwork=im.resize(size,Image.Resampling.LANCZOS)
    W=max(size[0],round(.32*px) if caption else 0)
    H=size[1]+round(reserve*px)
    sheet=Image.new('RGBA',(W,H))
    sheet.alpha_composite(artwork,((W-size[0])//2,0))
    if caption:
        ink='#322519' if r['color'] in ('oatmeal','bone') else '#f6e7cf'
        font=ImageFont.truetype(os.environ.get('TYPEWRITER','/System/Library/Fonts/Courier.ttc'),30,index=1)
        for i,line in enumerate(caption):
            assert font.getlength(line)<W
            ImageDraw.Draw(sheet).text((W//2,H-55+34*i),line,font=font,fill=ink,anchor='mm')
    y=top+.33*(foot-top-H/(px*h))
    if r.get('sleeve'):
        # Thermal pattern: 56 degree sleeve from shoulder (.235,.05), outer seam to cuff rib.
        full=Image.new('RGBA',(round(1.32*px),round(h*px)))
        full.alpha_composite(sheet,((full.width-W)//2,round(y*h*px)))
        tile=Image.open(kit/r['sleeve']).convert('RGBA')
        band=Image.new('RGBA',(round(.088*px),round(.44*px)))
        tile=tile.resize((band.width,round(band.width*tile.height/tile.width)),Image.Resampling.LANCZOS)
        for pos in range(0,band.height,tile.height):band.alpha_composite(tile,(0,pos))
        # Center on the seam, each pattern half carries half the strip.
        angle=math.radians(56)
        cx=.235+.30*math.cos(angle)
        cy=.05+.30*math.sin(angle)
        for sign in (-1,1):
            part=band.rotate(sign*34,expand=True,resample=Image.Resampling.BICUBIC)
            full.alpha_composite(part,(round(full.width/2+sign*cx*px-part.width/2),round(cy*px-part.height/2)))
        sheet=full
        W,H=full.size
        y=0
    box=[.5-W/(2*px*w),y,.5+W/(2*px*w),y+H/(px*h)]
    filename=r['id']+'-'+r['side']+'.webp'
    sheet.save(out/'art'/filename,quality=92,method=5)
    return dict(art='/archive-01/art/'+filename,box=box)
for r in json.loads((kit/'artwork.json').read_text()):
    if r['picture'] not in pictures:continue
    key=r['id']
    row=records[key]
    body=cuts[r['garment']]
    p=pieces.setdefault(key,dict(id=key,body=body,cloth=r['hex'],tall=None,photos=[],picture=r['picture'],cut=r['garment'],name=row['Name'],color=row['Color'],book=row['Book'],author=row['Creator'],year=row['Year'],url=row['Reading URL'],title=row['SEO title'],description=row['Meta description'],frontAlt=row['Front alt text'],backAlt=row['Back alt text']))
    assert row['Picture ID']==r['picture'] and p['cloth']==r['hex']
    p[r['side']]=texture(r,body)
assert len(pieces)==6 and all('front' in p and 'back' in p for p in pieces.values())
(out/'pieces.json').write_text(json.dumps(pieces,indent=2,ensure_ascii=False)+'\n')
