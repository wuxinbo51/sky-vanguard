"""Sky Vanguard / 逐光之翼. Original stereo virtual instruments, no samples."""
import subprocess, zlib
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.signal import butter,sosfilt,oaconvolve
OUTPUT=Path(__file__).resolve().parents[2]/'audio'/'sky166'
S=32000
tau=np.pi*2
def rng(name):
 return np.random.default_rng(zlib.crc32(repr(name).encode()))
def hz(n):return 440*2**((n-69)/12)
def gate(t,a,d,r):return np.minimum(1,t/a)*np.clip((d+r-t)/r,0,1)**1.45
def filt(x,f,kind='low',order=2):
 return sosfilt(butter(order,f,btype=kind,fs=S,output='sos'),x,axis=0)
def unit(y):
 return y/max(1e-6,np.max(abs(y)))
def pan(v):
 return np.sqrt(np.array([1-v,1+v]))
def noise(n,g,lo=100,hi=13000):
 return unit(filt(g.standard_normal(n),[lo,hi],'bandpass'))
# Wide unison strings with independent bow speeds and a travelling resonant edge.
@lru_cache(320)
def instrument(name,n,d,roundrobin):
 g=rng((name,n,d,roundrobin))
 r={'air':.83,'bow':.32,'viola':.16,'spicc':.08,'horn':.23,'piano':.85,'harp':.49,'star':1.35,'sub':.045,'reed':.33,'stab':.12}[name]
 t=np.arange(int((d+r)*S))/S
 f=hz(n);w=tau*f*t
 y=np.zeros((len(t),2))
 if name in ('air','bow','viola','spicc'):
  short=name in ('viola','spicc')
  y0=np.zeros_like(y)
  for j in range(6):
   drift=2**(((j-2.5)*3.9+g.uniform(-1,1))/1200)
   x=w*drift+g.uniform(0,tau)+f*.00041*np.sin(tau*g.uniform(4.1,6)*t+g.uniform(0,tau))*(1-np.exp(-8*t))
   # Band-limit the bowed wave before cabinet filtering.
   a=np.zeros(len(t))
   for k in range(1,min(23,int(13500/f))):
    a+=np.sin(k*x)*(k**(-1.04))*(1+.34*np.sin(1.28*k))
   y0+=a[:,None]*pan((j-2.5)*.32)
  if name=='air':
   y=filt(y0,1450)+.25*filt(y0,4200)
   env=gate(t,.33,d,r)*(.8-.2*np.cos(tau*t/(d+r)))
  elif name=='bow':
   y=filt(y0,3000)+.15*filt(y0,[1700,4500],'bandpass')
   env=gate(t,.081,d,r)*(.7+.3*np.sin(np.pi*t/(d+r)))
  else:
   y=filt(y0,3600)
   env=gate(t,.018 if name=='spicc' else .036,d,r)*(.44+.56*np.exp(-10*t))
   y+=.86*noise(len(t),g,950,4400)[:,None]*np.exp(-24*t[:,None])
  y*=env[:,None]
 elif name in ('horn','reed','stab'):
  for j,cents in enumerate([-5,.4,4.6]):
   x=w*2**(cents/1200)+g.uniform(-.3,.3)-f*.002*(1-np.exp(-57*t))+.087*np.minimum(1,t*2)*np.sin(31*t+j*1.1)
   b=np.sin(x)+(.64 if name!='reed' else .28)*np.sin(x*2+.1)
   bright=1-np.exp(-t*27)
   for k,a in enumerate([.47,.38,.245,.19,.15,.09,.055,.04,.02],3):
    if k*f>10000:break
    b+=a*np.sin(k*x)*np.exp(-((k*f)/(2100 if name=='reed' else 3500))**2)*bright*(1 if name!='reed' or k%2 else .2)
   y+=b[:,None]*pan((j-1)*.57)
  env=gate(t,.025 if name=='stab' else .066,d,r)*(.85-.12*np.cos(tau*t/(d+r))+.24*np.exp(-t*4))
  y*=env[:,None]
 elif name in ('piano','harp','star'):
  bell=name=='star'
  parts=[(1,1),(2.002,.42),(3.011,.215),(4.02,.17),(5.05,.095),(6.084,.04),(7.12,.045),(8.21,.026),(10.37,.023)]
  if bell:parts=[(1,1),(2.01,.18),(2.735,.17),(4.15,.12),(5.42,.05),(8.23,.022)]
  for j,m in enumerate([.99936,1.00065]):
   a=np.zeros_like(t)
   for k,v in parts:
    if k*f<14200:
     a+=v*np.sin(w*m*k+g.uniform(-.17,.17))*np.exp(-t*(.7+k**1.5*.48)*(1.33 if name=='harp' else .74 if bell else 1))
   a+=noise(len(t),g,650,5700)*np.exp(-t*89)*.14
   y+=a[:,None]*pan((j-.5)*1.1)
  y*=gate(t,.0028 if not bell else .006,d,r)[:,None]
 elif name=='sub':
  v=np.sin(w)+.48*np.sin(2*w)+.23*np.sin(3*w)+.14*np.sin(4*w)
  y[:]=((.84+.16*np.exp(-9*t))*np.tanh(v*1.34)*gate(t,.013,d,r))[:,None]
 return unit(y).astype('float32')

@lru_cache(60)
def kit(name,rr):
 g=rng((name,rr))
 length={'crash':2.7,'rise':1.75,'kick':.58,'taiko':1.24,'tom':.7,'snare':.43,'tick':.14,'shaker':.21,'ride':.49,'boom':2.0,'wing':.96}[name]
 t=np.arange(int(length*S))/S
 a=noise(len(t),g,150,6000)
 b=noise(len(t),g,5800,14800)
 width=.09
 if name=='kick':
  x=np.sin(tau*(54*t+1.83*(1-np.exp(-42*t))+.49*(1-np.exp(-220*t))))
  z=np.tanh(1.7*x)*np.exp(-9*t)+a*.44*np.exp(-105*t)
 elif name in ('taiko','tom','boom'):
  base={'taiko':86,'tom':131,'boom':49}[name]*(1+.036*(rr-1))
  x=tau*(base*t+.68*(1-np.exp(-36*t)))
  z=np.exp(-t*6/length)*(np.sin(x)+.52*np.sin(x*1.518)+.23*np.sin(x*2.29)+.12*np.sin(x*3.66))+a*.9*np.exp(-t*14)
  z+=noise(len(t),g,95,460)*np.exp(-t*5/length)*.58
  width=.20
 elif name=='snare':
  x=tau*(183*t+.66*(1-np.exp(-59*t)))
  z=(np.sin(x)+.43*np.sin(x*1.82))*np.exp(-t*27)*.55+(a*1.45+b*.39)*np.exp(-t*15)+noise(len(t),g,430,1600)*.42*np.exp(-t*28)
  width=.22
 elif name in ('rise','wing'):
  z=(b*.68+a*.54+noise(len(t),g,500,1900)*.28)
  z*=((t/length)**2.4*np.minimum(1,(length-t)/.06) if name=='rise' else np.sin(np.pi*(t/length)**.47)**3)
  width=.95
 else:
  z=.92*b+.42*noise(len(t),g,3950,9700)
  if name=='crash':z+=.44*a
  z*=np.exp(-t*(7 if name!='shaker' else 5)/length)*np.minimum(1,t/(.015 if name=='shaker' else .0008))
  width=.65
 z*=gate(t,.001,length-.03,.03)
 return unit(np.column_stack((z,z*(1-width)+np.roll(z,173)*width))).astype('float32')

WET={'sub':.025,'kick':.02,'taiko':.43,'boom':.37,'tom':.32,'snare':.38,'shaker':.16,'tick':.18,'ride':.31,'crash':.35,'rise':.4,'wing':.45,'piano':.55,'harp':.4,'star':.66,'air':.72,'bow':.55,'viola':.24,'spicc':.25,'horn':.56,'reed':.47,'stab':.48}
class Song:
 def __init__(self,key,bpm,bars,seconds=None):
  self.name=key;self.b=60/bpm;self.bars=bars;self.loop=seconds is None
  self.N=round((seconds or bars*4*self.b)*S)
  self.a=np.zeros((self.N,2),dtype='float32');self.aux=self.a.copy();self.low=self.a.copy()
  self.g=rng(key);self.i=0
 def mix(self,when,y,vol,pos,kind,human=.007):
  start=round((when*self.b+self.g.uniform(0,human))*S)
  if self.loop:start%=self.N
  y=y*pan(pos)*vol*self.g.uniform(.966,1.032)
  for dst,k in [((self.low if kind=='sub' else self.a),1),(self.aux,WET[kind])]:
   m=min(self.N-start,len(y))
   if m>0:dst[start:start+m]+=y[:m]*k
   if self.loop and m<len(y):dst[:len(y)-m]+=y[m:]*k
 def note(self,typ,t,n,beats,v,pos=0):
  self.i+=1
  self.mix(t,instrument(typ,n,round(beats*self.b,4),self.i%2 if typ in ('spicc','viola') else 0),v,pos,typ)
 def hit(self,typ,t,v,pos=0):
  self.i+=1
  self.mix(t,kit(typ,self.i%3),v,pos,typ,.001 if typ=='kick' else .009)
 def master(self):
  # Decorrelated early reflections, damped hall and tempo echo, with wrapped tails.
  out=self.a+self.low
  for k in range(2):
   dry=self.aux[:,k]
   echo=self.aux[:,1-k]
   g=rng((self.name,k))
   t=np.arange(int(S*2.8))/S
   z=g.normal(size=len(t))*np.exp(-t*3.4)*np.minimum(1,t*10)
   z[t<.033]=0
   z=filt(z,[235,6100],'bandpass')
   z=z/np.linalg.norm(z)*.65
   for ms,w in [(24,.19),(47,.18),(91,.16),(143,.103)]:z[int(S*(ms+g.integers(-5,6))*.001)]+=w
   wet=oaconvolve((dry*.72+echo*.28),z.astype('float32'))
   out[:,k]+=wet[:self.N]
   if self.loop:out[:len(wet)-self.N,k]+=wet[self.N:]
   shift=int(self.b*S*(.75 if k==1 else 1.5))
   dl=np.roll(echo,shift)
   if not self.loop:dl[:shift]=0
   out[:,k]+=dl*(.13 if k==1 else .095)
  out=filt(out,34,'high',order=3)
  out+=.22*filt(out,[3600,8900],'bandpass')
  sec=S//4
  energy=np.sqrt(np.mean(out[:self.N//sec*sec].reshape(-1,sec*2)**2,axis=1))
  mid=np.median(energy)
  if self.loop:
   from scipy.ndimage import gaussian_filter1d
   gain=np.clip((mid/np.maximum(energy,.0001))**.54,.66,1.37)
   gain=gaussian_filter1d(gain,2.9,mode='wrap')
   out*=np.interp(np.arange(self.N),np.arange(len(gain))*sec+sec/2,gain,period=self.N)[:,None]
  else:
   out*=np.minimum(1,(self.N-np.arange(self.N))/(.34*S))[:,None]
  # soft clip only strong transients
  scaled=out/np.sqrt(np.mean(out**2))*.177
  out=.898*np.tanh(scaled/.88)
  OUTPUT.mkdir(parents=True,exist_ok=True)
  print(self.name,'duration',self.N/S,'rms',20*np.log10(np.mean(out**2)**.5),'peak',abs(out).max(),'short RMS range',energy.min(),energy.max(),flush=True)
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i','pipe:0','-codec:a','libmp3lame','-b:a','128k','-ar',str(S),'-map_metadata','-1','-write_xing','1',str(OUTPUT/(self.name+'.mp3'))],input=out.astype('float32').tobytes(),check=True)
