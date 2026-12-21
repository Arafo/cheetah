import struct
class M:
    def __init__(s,path):
        d=s.d=open(path,'rb').read(); s.segs=[]; s.secs={}; s.syms={}
        n=struct.unpack('<I',d[16:20])[0]; p=28
        for _ in range(n):
            c,z=struct.unpack('<II',d[p:p+8])
            if c==1:
                va,vs,fo,fs,_,_,ns=struct.unpack('<7I',d[p+24:p+52]); s.segs.append((va,vs,fo,fs))
                for i in range(ns):
                    q=p+56+i*68; s.secs[d[q:q+16].rstrip(b'\0').decode()]=struct.unpack('<III',d[q+32:q+44])
            elif c==2:
                so,nn,st,sz=struct.unpack('<4I',d[p+8:p+24])
                for i in range(nn):
                    x,t,_,_,v=struct.unpack('<IBBHI',d[so+i*12:so+i*12+12])
                    if t&0xe0: continue
                    e=d.index(b'\0',st+x); s.syms.setdefault(d[st+x:e].decode('latin1'),v)
            elif c==11:
                s.ind=struct.unpack('<2I',d[p+56:p+64])
            p+=z
    def stubs(s):
        d=s.d; r={}; n=struct.unpack('<I',d[16:20])[0]; p=28; st=None
        for _ in range(n):
            c,z=struct.unpack('<II',d[p:p+8])
            if c==2: st=struct.unpack('<4I',d[p+8:p+24])
            if c==1:
                ns=struct.unpack('<I',d[p+48:p+52])[0]
                for i in range(ns):
                    q=p+56+i*68; a,sz,o=struct.unpack('<III',d[q+32:q+44]); fl,r1,r2=struct.unpack('<III',d[q+56:q+68])
                    if fl&255==8 and r2: s.__dict__.setdefault('st',[]).append((a,sz,r1,r2))
            p+=z
        for a,sz,r1,r2 in getattr(s,'st',[]):
            for i in range(sz//r2):
                k=struct.unpack('<I',d[s.ind[0]+(r1+i)*4:s.ind[0]+(r1+i)*4+4])[0]
                if k<st[1]:
                    x=st[2]+struct.unpack('<I',d[st[0]+k*12:st[0]+k*12+4])[0]; r[a+i*r2]=d[x:d.index(b'\0',x)].decode('latin1')
        return r
    def o(s,v):
        for va,vs,fo,fs in s.segs:
            if va<=v<va+fs: return v-va+fo
    def u(s,v,n=1):
        o=s.o(v); r=struct.unpack(f'<{n}I',s.d[o:o+4*n]); return r[0] if n==1 else r
    def cstr(s,v):
        o=s.o(v); return s.d[o:s.d.index(b'\0',o)].decode('latin1') if o is not None else None
    def cf(s,v):
        a,z,_=s.secs.get('__cfstring',(0,0,0))
        if not(a<=v<a+z): return None
        _,_,p,l=s.u(v,4); return s.cstr(p)
