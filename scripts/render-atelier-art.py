"""Original vector backgrounds for 18 wedding styles. No external source assets.
Convert locally-generated SVGs to JPEG share cards via ImageMagick.
"""
from pathlib import Path
import re, math, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[1]
text=(ROOT/'app/lib/atelier-templates.ts').read_text()
rows=re.findall(r'id:"([^"]+)",name:"([^"]+)",description:"[^"]+",group:"[^"]+",layout:"([^"]+)",motif:"([^"]+)",tones:\["(#[A-Fa-f0-9]+)","(#[A-Fa-f0-9]+)","(#[A-Fa-f0-9]+)"\],stage:"(#[A-Fa-f0-9]+)",mark:"[^"]+",sample:"([^"]*)"',text)
assert len(rows)==18, len(rows)
out=ROOT/'public/art/atelier';out.mkdir(exist_ok=True)
def path(d,stroke,fill="none",w=2,opacity=1):
 return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{opacity}"/>'
def circle(x,y,r,fill,stroke='none',w=1,opacity=1):
 return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" opacity="{opacity}"/>'
def rect(x,y,w,h,stroke,fill='none',sw=2,rx=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def flower(x,y,r,col,accent,n=6):
 p=''
 for k in range(n):
  angle=k*360/n
  p+=f'<ellipse cx="{x}" cy="{y-r*.62}" rx="{r*.42}" ry="{r*.66}" fill="{col}" fill-opacity=".44" stroke="{accent}" stroke-width="1.3" transform="rotate({angle} {x} {y})"/>'
 return p+circle(x,y,r*.19,accent,opacity=.8)
def branch(x,y,angle,scale,ink,ac,mode):
 p=path('M 0 0 Q 85 -74 230 -52',ink,w=2.5,opacity=.6)
 for k in range(7):
  a=20+k*29; z=-1 if k%2==0 else 1; b=-30-k*3
  if mode in ('blossom','hydrangea','lavender','sunflower','porcelain'):
   if mode=='lavender':
    for j in range(4): p+=circle(a+j*5,b+z*(15-j*4),5,ac,opacity=.6)
    p+=path(f'M {a} {b} q 12 {z*16} 22 {z*26}',ink,w=1.5)
   elif mode=='hydrangea':
    for j in range(5): p+=flower(a+12*math.cos(j*1.26),b+z*16+12*math.sin(j*1.26),7,ac,ink,4)
   else:p+=flower(a,b+z*20,17 if mode!='sunflower' else 22,ac,ink,7 if mode!='sunflower' else 12)
  else:
   p+=path(f'M {a} {b} q -12 {z*36} 25 {z*25} q 4 {-z*26} -25 {-z*25}',ac,ac,1,.55)
 return f'<g transform="translate({x} {y}) rotate({angle}) scale({scale})">{p}</g>'
def decoration(m,ink,ac,pa,stage):
 p=''
 if m in ('fret','bird','roof'):
  p+=rect(30,30,840,1140,ac,sw=4,rx=19)+rect(45,45,810,1110,ac,sw=1,rx=12)
  if m=='fret':
   for y in (65,1120):
    for x in range(70,830,50):p+=path(f'M {x} {y} h 38 v 35 h -25 v -24 h 13 v 12',ac,w=3,opacity=.7)
   for x in (65,835):
    for y in range(150,1090,60):p+=path(f'M {x} {y} l 13 20 -13 20 -13 -20 Z',ac,w=1.5,opacity=.5)
  elif m=='roof':
   for x,y in [(0,50),(580,1030)]:
    p+=f'<g transform="translate({x} {y})">'+path('M 0 130 Q 85 125 160 35 Q 235 125 320 130 L 285 150 H35 Z',ac,ac,2,.55)+path('M 50 150 V 230 H270 V150 M70 170 H250 M160 35 V15',ink,w=2,opacity=.4)+'</g>'
  else:
   for x,y,flip in [(100,170,1),(800,1030,-1)]:
    p+=f'<g transform="translate({x} {y}) scale({flip} 1)">'+path('M 0 0 C80 -85 170 -45 130 0 C100 20 70 5 80 -24 C150 -20 205 25 230 85 C145 54 75 64 0 0Z',ac,ac,1,.36)+path('M 40 0 Q145 15 210 88 M 120 0 Q 185 0 220 45',ink,w=2,opacity=.6)+'</g>'
 elif m=='lotus':
  for x,y,a in [(150,140,1),(730,1060,-1)]:
   for k in range(-3,4):p+=f'<g transform="translate({x} {y}) rotate({a*k*17})">'+path('M0 0 Q -48 -75 0 -138 Q48 -75 0 0Z',ac,ac,1,.36)+'</g>'
   p+=path(f'M {x-95} {y+16} Q {x} {y+50} {x+95} {y+16}',ink,w=2,opacity=.35)
  for y in (200,1000):p+=path(f'M0 {y} Q 225 {y-45} 450 {y} T900 {y}',ac,w=2,opacity=.44)
 elif m in ('blossom','hydrangea','lavender','sunflower','porcelain','fern'):
  p+=branch(33,193,-24,1.28,ink,ac,m)+branch(869,1016,155,1.28,ink,ac,m)+branch(28,1080,-75,.82,ink,ac,m)
  if m=='porcelain':
   p+=rect(34,34,832,1132,ac,sw=3,rx=22)+rect(49,49,802,1102,ink,sw=1,rx=18)
   for x in range(100,820,140):p+=flower(x,62,10,ac,ink,5)+flower(x,1138,10,ac,ink,5)
  elif m=='fern':
   p+=branch(870,180,102,1,ink,ac,'fern')+rect(43,43,814,1114,ac,sw=1,rx=160)
  else:p+=rect(48,48,804,1104,ac,sw=1,rx=60)
 elif m in ('deco','moon'):
  for i in range(3):p+=rect(22+i*18,22+i*18,856-i*36,1156-i*36,ac,sw=2 if i!=1 else 1,rx=0)
  for x,y,a in [(62,62,0),(838,62,90),(838,1138,180),(62,1138,270)]:
   p+=f'<g transform="translate({x} {y}) rotate({a})">'+''.join(path(f'M 0 {j*13} H{130-j*17} V0',ac,w=3,opacity=.75) for j in range(5))+'</g>'
  if m=='moon':
   p+=circle(450,114,51,ac,opacity=.7)+circle(470,98,51,pa)
   for x,y in [(160,160),(760,190),(220,1000),(680,1040)]:p+=path(f'M{x-12} {y}h24 M{x} {y-12}v24',ac,w=2,opacity=.8)
 elif m=='ribbon':
  p+=path('M -50 150 C 200 20 270 230 430 80 S790 20 980 125 M-40 1100 C250 950 320 1210 560 1100 S800 960 980 1080',ac,w=38,opacity=.32)
  p+=path('M 450 80 C350 -10 280 30 350 100 Q395 135 450 80 C550 -10 620 30 550 100 Q505 135 450 80',ink,w=4,opacity=.6)
 elif m=='grid':
  for x in (45,100,800,855):p+=path(f'M{x} 30 V1170',ac,w=1.5,opacity=.55)
  for y in (50,105,1095,1150):p+=path(f'M25 {y}H875',ac,w=1.5,opacity=.55)
  p+=rect(65,65,770,1070,ink,sw=2)
 elif m=='ticket':
  p+=rect(38,50,824,1100,ac,sw=2,rx=25)
  for y in (170,1030):
   for x in range(60,850,25):p+=circle(x,y,4,ac,opacity=.52)
  for x in (35,865):
   for y in range(220,1000,32):p+=circle(x,y,8,pa,ac,1,.7)
 elif m=='letter':
  p+=rect(35,38,830,1124,ac,sw=1,rx=15)
  for x in range(45,850,45):
   p+=path(f'M{x} 40l25 12 M{x} 1148l25 12',ac,w=5,opacity=.6)
  p+=rect(710,80,95,110,ac,sw=2,rx=2)+flower(758,135,25,ac,ink,6)
 elif m=='waves':
  for y in range(80,190,20):p+=path(f'M-20 {y} Q 90 {y-50} 200 {y} T420 {y} T640 {y} T860 {y} T1080 {y}',ac,w=3,opacity=.4)
  for y in range(1015,1180,18):p+=path(f'M-20 {y} Q 90 {y-50} 200 {y} T420 {y} T640 {y} T860 {y} T1080 {y}',ink,w=2,opacity=.22)
  p+=circle(730,190,44,ac,opacity=.3)
 elif m=='cloud':
  for x,y in [(100,100),(650,180),(170,1030),(730,1090)]:
   for k in range(4):p+=circle(x+k*26,y+10*math.sin(k),32,ac,opacity=.14)
  for x,y in [(80,310),(820,280),(80,900)]:
   p+=f'<ellipse cx="{x}" cy="{y}" rx="19" ry="27" fill="{ac}" opacity=".45"/>'+path(f'M{x} {y+27}q-15 15 5 51',ink,w=1,opacity=.3)
 return p
for ident,name,layout,m,ink,ac,pa,stage,sample in rows:
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200" preserveAspectRatio="none"><defs><radialGradient id="paper"><stop stop-color="{pa}"/><stop offset="1" stop-color="{ac}" stop-opacity=".15"/></radialGradient><pattern id="grain" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r=".5" fill="{ink}" opacity=".09"/><path d="M0 10l5 -2" stroke="{ac}" stroke-width=".4" opacity=".13"/></pattern></defs><rect width="900" height="1200" fill="{pa}"/><rect width="900" height="1200" fill="url(#paper)"/><rect width="900" height="1200" fill="url(#grain)"/>{decoration(m,ink,ac,pa,stage)}</svg>'
 f=out/f'{ident}.svg';f.write_text(svg)
 # Rasterize our vector design for common social crawlers; no personal data or external image.
 tmp=Path('/tmp')/f'hy-atelier-{ident}.png'
 if '--art-only' in sys.argv: continue
 if not tmp.exists(): raise SystemExit('Render vectors with scripts/render-atelier-raster.mjs first.')
 with Image.open(tmp) as artwork:
  bg=Image.new('RGB',(1200,630),pa);art=artwork.convert('RGB').resize((473,630),Image.Resampling.LANCZOS)
  bg.paste(art,(0,0));d=ImageDraw.Draw(bg)
  d.rectangle((468,25,1172,605),outline=ac,width=3)
  if sample:
   src=Image.open(ROOT/'public'/sample.lstrip('/')).convert('RGB');src.thumbnail((280,520));bg.paste(src,(478+(290-src.width)//2,(630-src.height)//2));tx=790
  else:tx=540
  font_path='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
  font=ImageFont.truetype(font_path,36 if sample else 48)
  small=ImageFont.truetype(font_path,22)
  for i,line in enumerate(['HỶ STUDIO',name,'Thiệp cưới minh hoạ']):
   d.text((tx,245+i*55),line,fill=ink,font=font if i==1 else small)
  bg.save(ROOT/'public/art/share'/f'{ident}.jpg',quality=88,optimize=True)
 tmp.unlink()
