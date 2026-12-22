import argparse
from sound import Song
# Chord symbol : bass, upper open voicing. D major with a B minor shadow.
ch={
 'D':(38,[50,57,62,66,69,76]),'Df':(42,[54,57,62,66,69,74]),'Da':(33,[50,57,62,66,69,74]),
 'G':(31,[50,55,59,62,67,69]),'G9':(31,[50,55,59,62,66,69]),'B':(35,[47,54,59,62,66,73]),
 'A':(33,[52,57,61,64,69,73]),'As':(33,[52,57,62,64,69,74]),'Ac':(37,[52,57,61,64,69,73]),
 'E':(40,[52,55,59,64,67,74]),'F':(42,[49,54,57,61,66,69]),'Fx':(42,[49,54,58,61,66,70]),
 'C':(36,[48,55,60,64,67,74]),'Bb':(34,[46,53,58,62,65,70]),'Fs':(30,[49,54,59,61,66,71]),
 'Ed':(40,[52,56,59,64,68,71]),'Bg':(35,[47,55,59,62,67,74])
}
# Hero call, A - D - E - F#; echo turns back a third, then stretches upward.
hero=[
 [(0,69,.67),(.75,74,1.1),(2,76,.42),(2.5,78,1.46)],
 [(0,76,.9),(1,74,.42),(1.5,71,1.8),(3.5,69,.4)],
 [(0,66,1.4),(1.5,69,.44),(2,74,1.3),(3.5,76,.42)],
 [(0,73,2.45),(3,69,.45),(3.5,73,.4)],
 [(0,74,1.4),(1.5,78,1.36),(3,81,.82)],
 [(0,83,1.4),(1.5,81,.43),(2,78,1.9)],
 [(0,76,.75),(.75,79,.73),(1.5,78,.43),(2,76,.91),(3,74,.82)],
 [(0,73,2.55),(3,71,.4),(3.5,73,.43)]
]
soar=[
 [(0,74,.65),(.75,78,1.06),(2,81,1.8)],
 [(0,83,.92),(1,81,.41),(1.5,78,1.35),(3,74,.88)],
 [(0,76,.66),(.75,79,1.1),(2,83,.46),(2.5,81,1.4)],
 [(0,78,2.2),(2.5,76,.45),(3,74,.9)],
 [(0,71,.94),(1,74,.45),(1.5,76,.44),(2,79,1.75)],
 [(0,78,.75),(.75,76,.47),(1.5,74,1.28),(3,69,.93)],
 [(0,71,1.28),(1.5,74,.45),(2,76,1.64)],
 [(0,73,2.7),(3,69,.45),(3.5,73,.42)]
]
def phrase(s,t,line,kind,level,transpose=0,side=0):
 for j,(beat,n,length) in enumerate(line):
  s.note(kind,t+beat,n+transpose,length,level*(1 if j==0 else .93 if length>.5 else .82),side)
def bed(s,i,key,amp):
 t=i*4;root,hs=ch[key]
 for j,n in enumerate(hs[:5]):
  s.note('air',t+j*.021,n,3.85,amp*[.73,.82,.84,.76,.46][j],[-.58,.6,-.25,.36,-.48][j])
def piano(s,i,key,amp,dense=False):
 t=i*4;root,hs=ch[key]
 s.note('piano',t,root+12,2.35,amp,-.28)
 seq=[1,2,3,5,4,2,3] if i%2==0 else [1,3,4,3,5,4,2]
 for j,k in enumerate(seq):
  if dense or j in (0,1,2,4,5):
   s.note('harp',t+.5+j*.5,hs[k],.87,amp*(.75 if j%2 else .55),-.24+.083*j)
def lobby():
 s=Song('hangar',96,16)
 chords='D G9 B A Df G E A D B G Df E B G As'.split()
 for i,key in enumerate(chords):
  t=i*4;r,h=ch[key];bed(s,i,key,.063)
  s.note('sub',t,r,3.15,.061)
  piano(s,i,key,.106,i>=8)
  m=(hero if i<8 else soar)[i%8]
  if i==15:m=[(0,74,.94),(1,73,1.7)]
  phrase(s,t,m,'piano',.204,0,.08)
  if i in (0,4,8,10,14):
   s.note('star',t+.016,m[0][1]+12,1.1,.039,.35)
  if i>=8:
   phrase(s,t,m,'reed',.091,-12,-.11)
   s.note('bow',t+.15,h[2],3.65,.048,.28)
  if i in (3,7,11,15):
   s.hit('wing',t+2.43,.036,-.4)
   s.note('harp',t+3.75,h[3]+12,.63,.049,.44)
  if i==8:s.hit('boom',t,.093)
 s.master()
def ending(won):
 s=Song('gold' if won else 'silver',120,1,2.1 if won else 2.2)
 s.hit('wing',0,.083);s.hit('boom',.025,.33)
 if won:
  s.hit('crash',1.19,.093)
  melody=[(.01,69,.31),(.39,74,.34),(.78,76,.34),(1.17,78,1.72)]
  for typ,vol,tr in [('horn',.165,-12),('bow',.135,0),('star',.083,12)]:phrase(s,0,melody,typ,vol,tr)
  for i,n in enumerate([38,45,50,57,62,66,69,74]):
   s.note('piano',1.17+.038*i,n,1.07,.119 if i<5 else .092,-.6+.16*i)
   if i<6:s.note('air',1.17,n,1.49,.087,.5-.18*i)
  s.note('star',1.84,93,.93,.047,.27)
 else:
  for i,n in enumerate([35,47,54,59,62]):
   s.note('air',0,n,2.87,.09,-.48+.22*i)
  for i,n in enumerate([74,69,66,59]):
   s.note('piano',[.06,.64,1.2,2.1][i],n,1.65,.15-i*.015,.04)
  s.note('star',.09,78,.7,.046,.43)
  s.note('bow',.57,54,2.3,.106,-.2)
 s.master()

def laurels():
 # Leave room for the confirmed kill. Wings, the two words and the crown
 # land on the four ascending notes. A higher brass answer closes in D.
 s=Song('laurels',120,1,2.70)
 s.hit('wing',.04,.097,-.21)
 s.hit('tom',.36,.155,.23)
 s.hit('taiko',.78,.255,-.1)
 s.hit('taiko',1.95,.28,.08)
 s.hit('crash',1.95,.076)
 call=[(.78,69,.34),(1.17,74,.35),(1.56,76,.35),(1.95,78,1.04),
       (3.12,81,.31),(3.51,86,1.44)]
 phrase(s,0,call,'horn',.168,-12,-.13)
 phrase(s,0,call,'bow',.112,0,.16)
 phrase(s,0,call,'piano',.121,0,-.31)
 for t,ns in [(.78,[45,52,57]),(1.95,[38,45,50,54,62]),(3.51,[38,45,54,57,66])]:
  for i,n in enumerate(ns):
   s.note('air',t,n,1.64,.085,.53-i*.21)
   if i<3:s.note('horn',t,n,1.16,.068,-.4+.41*i)
 for j,n in enumerate([62,66,69,74,78,81,86,90]):
  s.note('harp',1.95+j*.13,n,.92,.081,-.62+.17*j)
 for j,n in enumerate([78,81,86]):
  s.note('star',3.51+j*.115,n+12,1.08,.056,.4-.34*j)
 s.hit('tom',3.12,.145,-.22)
 s.hit('boom',3.51,.19)
 s.master()

# Middle eight and answering phrases give each section an independent contour.
drift=[
 [(0,66,1.4),(1.5,71,.88),(2.5,73,.47),(3,74,.74)],
 [(0,71,1.86),(2,69,.91),(3,67,.45),(3.5,69,.42)],
 [(0,74,2.38),(2.5,73,.36),(3,69,.87)],
 [(0,76,1.4),(1.5,73,.48),(2,69,1.93)],
 [(0,67,.85),(1,71,.38),(1.5,74,1.12),(3,76,.72)],
 [(0,78,1.4),(1.5,74,.45),(2,73,.73),(3,69,.91)],
 [(0,71,1.15),(1.5,69,.44),(2,67,1.81)],
 [(0,69,2.35),(2.5,73,.42),(3,76,.87)]]
flash=[
 [(0,71,.41),(.5,74,.4),(1,78,.81),(2.5,76,.43),(3,74,.83)],
 [(0,79,1.34),(1.5,78,.44),(2,74,1.83)],
 [(0,69,.4),(.5,73,.43),(1,76,.88),(2,81,1.16),(3.5,76,.42)],
 [(0,78,1.39),(1.5,76,.44),(2,73,1.7)],
 [(0,67,.88),(1,71,.42),(1.5,74,.44),(2,79,1.85)],
 [(0,81,1.39),(1.5,78,1.26),(3,74,.86)],
 [(0,76,1.41),(1.5,73,.37),(2,69,.81),(3,71,.42),(3.5,73,.41)],
 [(0,74,2.56),(3,69,.69)]]
duel=[
 [(0,59,.62),(.75,66,.35),(1.5,71,1.26),(3,69,.43),(3.5,66,.36)],
 [(0,67,1.36),(1.5,66,.45),(2,62,.91),(3,59,.78)],
 [(0,64,.64),(.75,67,.42),(1.5,71,.91),(2.5,74,1.33)],
 [(0,73,.85),(1,70,.42),(1.5,66,1.38),(3,61,.39),(3.5,58,.42)],
 [(0,62,.68),(.75,66,.42),(1.5,71,1.35),(3,74,.85)],
 [(0,72,.69),(.75,67,.39),(1.5,64,1.41),(3,60,.88)],
 [(0,62,.69),(.75,67,.46),(1.5,71,.87),(2.5,74,1.33)],
 [(0,73,1.32),(1.5,70,.46),(2,66,.82),(3,58,.45),(3.5,61,.36)]]
# Release into the skyline. A longer answering phrase high above the short bow pattern.
horizon=[
 [(0,78,1.35),(1.5,81,.42),(2,86,1.9)],
 [(0,85,.88),(1,81,.42),(1.5,76,1.4),(3,73,.97)],
 [(0,74,.75),(.75,78,.6),(1.5,83,1.28),(3,81,.4),(3.5,78,.42)],
 [(0,79,2.55),(3,74,.43),(3.5,79,.4)],
 [(0,81,1.31),(1.5,78,.42),(2,74,1.88)],
 [(0,71,.65),(.75,76,1.33),(2.5,79,1.42)],
 [(0,78,.78),(.75,74,.47),(1.5,71,.38),(2,69,1.91)],
 [(0,76,1.43),(1.5,73,1.14),(3,69,.95)]]
answer=[
 [(0,66,.38),(.5,71,.45),(1,74,1.38),(2.5,73,.42),(3,71,.93)],
 [(0,67,1.29),(1.5,62,.46),(2,67,.95),(3,69,.85)],
 [(0,74,1.35),(1.5,73,.43),(2,69,1.47),(3.5,66,.4)],
 [(0,64,1.14),(1.5,69,1.29),(3,73,.72)],
 [(0,71,.84),(1,67,.41),(1.5,64,1.29),(3,62,.45),(3.5,64,.4)],
 [(0,66,.58),(.75,69,.71),(1.5,73,1.31),(3,69,.87)],
 [(0,67,.63),(.75,71,.43),(1.5,74,1.25),(3,79,.8)],
 [(0,76,1.31),(1.5,74,.45),(2,73,1.52)]]
def engine(s,i,key,mode):
 r,h=ch[key];t=i*4;drama=mode>=2
 j=i%8;push=mode in (1,3)
 # dotted low cellos lock to the drums; high strings move against them
 bed(s,i,key,.041 if not drama else .039)
 bass=[(0,1.34),(1.5,.39),(2,.9),(3.25,.58)] if not push else [(0,.84),(1,.4),(1.5,.42),(2,.67),(2.75,.49),(3.5,.4)]
 for k,(q,span) in enumerate(bass):
  n=r+(12 if k==len(bass)-1 and i%2 else 0)
  s.note('sub',t+q,n,span,.14 if k==0 else .107)
  s.note('viola',t+q,n+12 if n<45 else n,span,.131 if drama else .089,-.25)
 pattern=([0,2,3,0,4,3,2,1],[1,2,3,4,1,2,4,3],[1,3,2,4,1,3,5,3],[0,1,2,4,3,2,3,1])[i%4]
 for k,idx in enumerate(pattern):
  if k==7 and i%4==3:continue
  q=t+k*.5;accent=k in (0,3,6)
  s.note('spicc',q,h[idx]+(12 if idx==0 else 0),.325 if accent else .21,(.106 if accent else .064)*(1.04 if push else .96),.33)
  if push and (k in (0,1,4,5) or i%4==3) or drama and k%2==0:
   s.note('spicc',q+.25,h[2 if k%2 else 1],.17,.061,-.48)
  if mode<2 and k in (1,4,7):s.note('harp',q+.009,h[idx]+12,.53,.046,.49)
 if not drama and i%4==3:
  for z in range(4):s.note('harp',t+3+.25*z,h[z+1]+12,.52,.06+.007*z,-.57+z*.3)
 if drama:
  for q in ([0,1.5,2.75] if push else [0,1.5]):
   for k in (0,1):s.note('stab',t+q,h[k]-(12 if k==0 else 0),.52,.105,.18-k*.32)
 # Alternating marching and half-time figures, with breath before every cadence.
 if i%8==0:
  s.hit('boom',t,.198);s.hit('crash',t,.091,.2)
 if i%8==7:s.hit('rise',t+4-1.75/s.b,.094,-.2)
 if i%4==2:s.hit('wing',t+2.7,.048,-.4)
 kick=[0,1.5,2.5] if i%2==0 else [0,.75,2,3.5]
 if drama:kick=[0,.75,1.5,2.5,3.25] if j%2==0 else [0,1.5,2,2.75,3.5]
 if j==7:kick=[0,1.5,2]
 for q in kick:s.hit('kick',t+q,.288 if q==0 else .217)
 for q in ([0,1.5,3] if drama or push else [0,2.5]):
  s.hit('taiko',t+q,.21 if drama else .145,.24 if q==0 else -.3)
 for q in ([1,3] if push or i%8>3 else [2]):
  s.hit('snare',t+q,.144 if not drama else .171,-.085)
  s.hit('snare',t+q+.041,.062,.34)
 if i%4==3:
  for k,q in enumerate([2.5,3,3.25,3.5,3.75]):
   s.hit('tom' if k%2 else 'snare',t+q,.069+k*.019,-.4+.21*k)
 if j==7:s.hit('taiko',t+3.5,.205)
 for k in range(8):
  s.hit('shaker' if k%2 else 'tick',t+k*.5,.052 if k%2 else .025, .34 if k%2 else -.38)
  if push and k%2:s.hit('tick',t+k*.5+.25,.022,-.5)
  if k in (3,7):s.hit('ride',t+k*.5,.04,-.38)
def sortie(key):
 pieces={
  'flight': [('D G9 B A Df G E A',hero,0),('B G D Ac E F G As',drift,0),('B G D A E F G A',answer,0),('D B G Df E B G A',soar,1)],
  'summit': [('D Ac B G Df E G A',horizon,1),('B G A F E Df A D',flash,1),('D G B Ac Df G E A',hero,0),('D Ac B G Df E G A',horizon,1)],
  'ace':[('B G E Fx B C G Fx',duel,2),('B G A F E Df A D',flash,3)],
  'storm':[('B G D A E F G A',answer,3),('B G E Fx B C G Fx',duel,3)]}
 score=pieces[key]
 s=Song(key,128,8*len(score))
 for k,(prog,mel,mode) in enumerate(score):
  for j,chord in enumerate(prog.split()):
   i=k*8+j;t=i*4;line=mel[j]
   engine(s,i,chord,mode)
   if key=='summit':
    if j%2==0:s.hit('crash',t,.06,-.3)
    h=ch[chord][1]
    for a,b in enumerate([0,1.5,2.75]):
     s.note('stab',t+b,h[1],.54,.098,-.42)
     s.note('viola',t+b,h[2],.47,.089,.32)
    for b in (.5,1.5,2.5,3.5):s.hit('ride',t+b,.042,.48)
   if mel is duel:
    phrase(s,t,line,'horn',.184,0,-.14)
    phrase(s,t,line,'bow',.084,12,.23)
    if key=='storm':
     phrase(s,t,line,'stab',.091,0,.22)
     s.note('bow',t,ch[chord][1][2]+12,3.57,.069,-.37)
   elif mel is drift:
    phrase(s,t,line,'reed',.144,0,-.1)
    phrase(s,t,line,'piano',.114,0,.13)
    if j>=4:phrase(s,t,line,'bow',.071,-12,-.38)
   else:
    phrase(s,t,line,'horn',.162 if mode else .139,-12,-.09)
    phrase(s,t,line,'bow',.127 if mode else .098,0,.14)
    phrase(s,t,line,'piano',.094,0,-.24)
    if j%2==0:s.note('star',t+.013,line[0][1]+12,1.05,.043,.39)
    if mode in (1,3) and j in (1,3,5,7):
     h=ch[chord][1]
     for m,n in enumerate((h[1],h[2],h[3])):s.note('bow',t+2+.5*m,n+12,.46,.056,-.58)
 s.master()
if __name__=='__main__':
 parser=argparse.ArgumentParser(description='Render the original Sky Vanguard score with NumPy, SciPy and FFmpeg.')
 tracks=['hangar','flight','summit','ace','storm','gold','silver','laurels']
 parser.add_argument('cue',choices=['all']+tracks,default='all',nargs='?')
 selected=parser.parse_args().cue
 for cue in (tracks if selected=='all' else [selected]):
  if cue=='hangar':lobby()
  elif cue=='laurels':laurels()
  elif cue in ('gold','silver'):ending(cue=='gold')
  else:sortie(cue)
