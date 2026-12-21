"""Convert Apple CgBI PNGs to ordinary RGBA PNGs. usage: cgbi.py src dst"""
import sys,struct,zlib,os
def conv(src,dst):
    d=open(src,'rb').read()
    if d[12:16]!=b'CgBI':
        os.makedirs(os.path.dirname(dst),exist_ok=True); open(dst,'wb').write(d); return
    p=8; idat=b''; 
    while p<len(d):
        n=struct.unpack('>I',d[p:p+4])[0]; t=d[p+4:p+8]; b=d[p+8:p+8+n]; p+=12+n
        if t==b'IHDR': w,h,bd,ct,_,_,il=struct.unpack('>IIBBBBB',b)
        elif t==b'IDAT': idat+=b
    raw=zlib.decompress(idat,-15); assert bd==8 and ct in(2,6) and not il,(src,bd,ct,il)
    c=4 if ct==6 else 3; st=w*c; out=bytearray(); prev=bytearray(st); q=0
    for y in range(h):
        f=raw[q]; l=bytearray(raw[q+1:q+1+st]); q+=1+st
        for i in range(st):
            a=l[i-c] if i>=c else 0; u=prev[i]; ul=prev[i-c] if i>=c else 0
            if f==1: l[i]=(l[i]+a)&255
            elif f==2: l[i]=(l[i]+u)&255
            elif f==3: l[i]=(l[i]+(a+u)//2)&255
            elif f==4:
                e=a+u-ul; pa,pb,pc=abs(e-a),abs(e-u),abs(e-ul)
                l[i]=(l[i]+(a if pa<=pb and pa<=pc else u if pb<=pc else ul))&255
        prev=l; o=bytearray(l)
        for x in range(0,st,c):
            B,G,R=l[x],l[x+1],l[x+2]
            if c==4:
                A=l[x+3]
                if 0<A<255: R,G,B=(min(255,(v*255+A//2)//A) for v in(R,G,B))
            o[x],o[x+1],o[x+2]=R,G,B
        out+=b'\0'+o
    def ch(t,b): return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
    os.makedirs(os.path.dirname(dst),exist_ok=True)
    open(dst,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,ct,0,0,0))+ch(b'IDAT',zlib.compress(bytes(out),9))+ch(b'IEND',b''))
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    s,t=sys.argv[1:3]; jobs=[]
    for r,_,fs in os.walk(s):
        if '.lproj' in r and 'English' not in r and '/en.' not in r: continue
        for f in fs:
            if f.lower().endswith('.png'): a=os.path.join(r,f); jobs.append((a,os.path.join(t,os.path.relpath(a,s))))
    with ProcessPoolExecutor(6) as ex:
        fut=[(j,ex.submit(conv,*j)) for j in jobs]; bad=0
        for j,x in fut:
            try:x.result()
            except Exception as e: bad+=1; print('ERR',j[0][-60:],e)
    print(len(jobs)-bad,'ok',bad,'bad')
