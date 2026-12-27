# Busca el mejor empalme final->inicio y deja un bucle con fundido cruzado
# Uso: bucle.py entrada.wav salida.wav segundos_mínimos [último inicio admitido, 20]
import sys,wave,numpy as np
ent,sal=sys.argv[1:3]
w=wave.open(ent); sr=w.getframerate(); assert w.getsampwidth()==2
x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels()).astype(np.float32)/32768
m=x.mean(1); H=1200; N=4096                      # pasos de 25 ms
n=(len(m)-N)//H; win=np.hanning(N)
S=np.array([np.abs(np.fft.rfft(m[i*H:i*H+N]*win)) for i in range(n)])
fr=np.fft.rfftfreq(N,1/sr); bandas=np.geomspace(60,9000,49)
F=np.log1p(30*np.stack([S[:,(fr>=a)&(fr<b)].sum(1) for a,b in zip(bandas[:-1],bandas[1:])],1))
c=np.concatenate([[0],np.cumsum(m.astype(np.float64)**2)]); k=sr//4; pos=np.arange(n)*H
rms=np.sqrt((c[np.minimum(pos+k,len(m))]-c[np.maximum(pos-k,0)])/(2*k))
F-=F.mean(0); W=80                                # contexto de 2 s a cada lado
def v(i): a=F[i-W:i+W].ravel(); return a/(np.linalg.norm(a)+1e-9)
ref=np.median(rms)
ss=[i for i in range(W,int(float(sys.argv[4] if len(sys.argv)>4 else 20)*40)) if rms[i]>.6*ref]
es=[i for i in range(max(int(62*40),W),n-W) if rms[i]>.6*ref]
A=np.stack([v(i) for i in ss]); B=np.stack([v(i) for i in es]); C=A@B.T
for i,q in enumerate(ss): C[i,[j for j,z in enumerate(es) if z-q<int(float(sys.argv[3])*40)]]=-1
a,b=np.unravel_index(C.argmax(),C.shape); s0,e0=ss[a]*H,es[b]*H
# afina a la muestra con correlación de la onda
L=sr//2; r=m[s0-L:s0+L]; best=max(range(-H,H,4),key=lambda d:float(np.dot(r,m[e0+d-L:e0+d+L]))if e0+d+L<=len(m) else -9)
e=e0+best; s=s0; f=int(.35*sr); t=np.linspace(0,1,f)[:,None]
o=x[s:e].copy(); o[-f:]=x[e-f:e]*np.cos(t*np.pi/2)+x[s-f:s]*np.sin(t*np.pi/2)
o=np.clip(o,-1,1)
q=wave.open(sal,'wb'); q.setnchannels(x.shape[1]); q.setsampwidth(2); q.setframerate(sr); q.writeframes((o*32767).astype('<i2').tobytes()); q.close()
print(sal.split('/')[-1],f'parecido={C.max():.3f} (mediana {np.median(C):.3f}) inicio={s/sr:.2f}s fin={e/sr:.2f}s duración={(e-s)/sr:.2f}s')
