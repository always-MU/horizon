# assets/ork-borusu.mp3 dosyasını üretir. Kaynak: npm tonejs-instrument-{trombone,tuba,french-horn}-mp3 1.1.2 (örnekler CC BY 3.0).
# D klasörüne paketleri aç, çalıştır; çıkan a.f32 (44100 Hz mono) ffmpeg ile -ar 32000 -b:a 80k mp3 yapılır.
import numpy as np, subprocess, sys
from scipy.signal import butter,sosfilt,fftconvolve,sosfiltfilt
SR=44100; R=np.random.default_rng(7); D='/tmp/snd/npm/'
def load(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',D+p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(b,np.float32).astype(float); i=np.argmax(np.abs(x)>.06*np.abs(x).max()); x=x[max(0,i-300):]
    return x/np.sqrt((x[:SR*2]**2).mean())
def f0(x):
    s=x[SR//2:SR//2+16384*2]*np.hanning(32768); a=np.fft.irfft(np.abs(np.fft.rfft(s,65536))**2); lo,hi=int(SR/320),int(SR/40)
    pk=a[lo:hi]; k=lo+np.argmax(pk>.92*pk.max()); 
    while a[k+1]>a[k]:k+=1
    return SR/k
def slow(n,hz,amt):
    k=max(4,int(n/SR*hz)+3); return np.interp(np.arange(n),np.linspace(0,n,k),R.normal(0,amt,k))
def filt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def blast(layers,dur,rise,fall,growl):
    n=int((dur+.45)*SR);t=np.arange(n)/SR;out=np.zeros(n)
    bend=-rise*np.exp(-t/.075)-fall*np.clip((t-dur+.05)/.4,0,1)**1.4
    drift=slow(n,5,.09)
    flut=1+growl*np.sin(2*np.pi*np.cumsum(25+slow(n,9,2.5))/SR)*(.75+slow(n,6,.25))
    for x,f,target,g,late in layers:
        semi=bend+drift+slow(n,7,.05)+R.normal(0,.05)
        pos=np.cumsum(target/f*2**(semi/12)); y=np.interp(pos,np.arange(len(x)),x,right=0)
        out+=g*np.concatenate([np.zeros(int(late*SR)),y])[:n]
    env=np.minimum(1,t/.05)*np.where(t<dur,1,np.exp(-(t-dur)/.09))*(.82+.18*np.minimum(1,t/(dur*.7)))
    out*=env*flut
    return out
def valley(x,wet,sec):
    n=int(sec*SR);t=np.arange(n)/SR;ir=R.normal(0,1,n)*np.exp(-t*6.9/sec);ir=filt(filt(ir,'low',2200),'high',180);ir[:int(.018*SR)]=0
    for d,a in((.09,14),(.17,9),(.26,6)): ir[int(d*SR)]+=a
    ir/=np.sqrt((ir**2).sum()); return np.concatenate([x,np.zeros(n-1)])+wet*fftconvolve(x,ir)
L={k:load(v+'.mp3') for k,v in dict(tb='trombone/package/F2',tb2='trombone/package/Cs2',tbh='trombone/package/D3',hn='french-horn/package/C2',tu='tuba/package/Ds2').items()}
F={k:f0(x) for k,x in L.items()}; print({k:round(v,1) for k,v in F.items()})
def lay(f,spec): return [(L[k],F[k],f*m,g,late) for k,m,g,late in spec]
def master(x,drive,name,total,bright=0):
    x=filt(x,'high',55); mid=filt(x,'band',[350,1400],1); x=x+.5*mid+bright*filt(x,'band',[800,2600],1)
    x=x/np.percentile(np.abs(x),99.5); x=np.tanh(drive*x)/np.tanh(drive)
    x=x[:int(total*SR)]; k=int(.35*SR); x[-k:]*=np.linspace(1,0,k)**2; x*=.89/np.abs(x).max()
    x.astype(np.float32).tofile('/tmp/mk/%s.f32'%name)
    s=np.abs(np.fft.rfft(x))**2;fr=np.fft.rfftfreq(len(x),1/SR);tot=s.sum()
    print(name,'len',round(len(x)/SR,2),'rms',round(np.sqrt((x**2).mean()),3),{a:round(float(s[(fr>=a)&(fr<b)].sum()/tot),3) for a,b in((0,150),(150,300),(300,800),(800,2000),(2000,8000))})
A=[('tb',1,.9,0),('tb2',1,.6,.012),('hn',1,.8,.02),('tu',1,.6,.008),('tbh',2,.18,.015)]
s=blast(lay(73.4,A),.34,4,2.5,.16); l=blast(lay(82.4,A),1.35,5,4,.2)
g=int(.5*SR); x=np.zeros(g+len(l)); x[:len(s)]+=.85*s; x[g:]+=l
master(valley(x,.33,1.1),2.1,'a',2.75,1.6)
B=[('tb',1,1,0),('tb2',1.5,.45,.02),('hn',1,.6,.02),('tu',.5,.7,.01),('tbh',2,.3,.01)]
master(valley(blast(lay(98,B),1.7,7,6,.3),.38,1.3),2.4,'b',2.9)
