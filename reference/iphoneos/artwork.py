"""Unpack UIKit's .artwork files to PNG. Run from the rig folder: reads mnt/, writes png/art/."""
from macho import M
import struct,zlib,os
F='mnt/System/Library/Frameworks/UIKit.framework/'
m=M(F+'UIKit')
def png(path,w,h,rgba):
    raw=b''.join(b'\0'+rgba[y*w*4:(y+1)*w*4] for y in range(h))
    ch=lambda t,b:struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
for coords,names,count,file in((0x329bdac4,0x3a88e0dc,341,'Other'),(0x329bea0c,0x3a88e880,0x1a,'Keyboard-Common'),(0x329be6dc,0x3a88e6e8,0x66,'Keyboard-Latin')):
    a=open(F+file+'.artwork','rb').read(); out='png/art/'+file; os.makedirs(out,exist_ok=True); o=m.o(coords)
    for i,v in enumerate(m.u(names,count)):
        off,w,h=struct.unpack('<IHH',m.d[o+i*8:o+i*8+8]); fl=off&4095; off&=~4095; st=(w*4+31)&~31; r=bytearray()
        if file!='Other' and off+st*h>len(a): print('skip',m.cf(v),off,w,h); continue
        for y in range(h):
            row=a[off+y*st:off+y*st+w*4]
            for x in range(0,w*4,4):
                B,G,R,A=row[x:x+4]
                if fl&1: A=255
                elif 0<A<255: R,G,B=(min(255,(q*255+A//2)//A) for q in(R,G,B))
                r+=bytes((R,G,B,A))
        png(f'{out}/{m.cf(v)}',w,h,bytes(r))
print({k:len(os.listdir('png/art/'+k)) for k in os.listdir('png/art')})
