"""dis.py <binary> <regex over '-[Class sel]'>  annotated ARM disassembly"""
import sys,re,struct,subprocess,os,tempfile
from macho import M
OD=subprocess.check_output(['xcrun','-f','llvm-objdump'],text=True).strip()
def load(path):
    m=M(path); m.meth={}
    for sec in('__class','__meta_class'):
        if sec not in m.secs: continue
        o,z,_=m.secs[sec]
        for i in range(z//48):
            c=m.u(o+i*48,12); ml=c[7]
            if ml and m.o(ml) is not None:
                for j in range(m.u(ml+4)):
                    s,t,imp=m.u(ml+8+j*12,3); m.meth[imp&~1]=('-' if sec=='__class' else '+')+f'[{m.cstr(c[2])} {m.cstr(s)}]'
    o,z,_=m.secs.get('__category',(0,0,0))
    for i in range(z//28):
        c=m.u(o+i*28,7)
        if c[2] and m.o(c[2]) is not None:
            for j in range(m.u(c[2]+4)):
                if m.o(c[2]+8+j*12) is None: break
                s,t,imp=m.u(c[2]+8+j*12,3); m.meth[imp&~1]=f'-[{m.cstr(c[1])}({m.cstr(c[0])}) {m.cstr(s)}]'
    d=bytearray(m.d); n=struct.unpack('<I',d[16:20])[0]; p=28
    for _ in range(n):
        c,z=struct.unpack('<II',d[p:p+8])
        if c not in(1,2,11,12,13,4,5): d[p:p+4]=struct.pack('<I',0x7ffffff0)
        p+=z
    m.patched=os.path.join(tempfile.mkdtemp(),os.path.basename(path)+'.p'); open(m.patched,'wb').write(d)
    m.names={v:k for k,v in m.syms.items() if v}; m.names.update(m.stubs())
    return m
def note(m,v):
    a,z,_=m.secs.get('__message_refs',(0,0,0))
    if a<=v<a+z: return '@sel '+str(m.cstr(m.u(v)))
    a,z,_=m.secs.get('__cls_refs',(0,0,0))
    if a<=v<a+z: return '@cls '+str(m.cstr(m.u(v)))
    s=m.cf(v)
    if s is not None: return '@"'+s+'"'
    if v in m.names: return m.names[v]
    if v in m.meth: return m.meth[v]
    f=struct.unpack('<f',struct.pack('<I',v))[0]
    r=f'0x{v:x}'
    if v&0xfff00000 in range(0x3f700000,0x40900000,0x100000) or v in(0xbff00000,0xc0000000): r+=' dbl~%.4g'%struct.unpack('<d',struct.pack('<II',0x9999999a if v&0xffff in(0x9999,0x3333,0x6666) else 0,v))[0]
    if 1e-4<abs(f)<1e6: r+=f' f={f:.6g}'
    elif v<100000 or v>0xffff0000: r+=f' i={v if v<1<<31 else v-(1<<32)}'
    return r
def run(m,pat):
    ends=sorted(m.meth)+[1<<32]
    for a,n in sorted(m.meth.items()):
        if not re.search(pat,n): continue
        e=min(ends[ends.index(a)+1],a+0x1400); print(f'\n=== {n} @ {a:x}')
        t=subprocess.run([OD,'-d','--triple=armv6','--mattr=+vfp2',f'--start-address={a}',f'--stop-address={e}','--no-show-raw-insn',m.patched],capture_output=True,text=True).stdout
        reg={}
        for l in t.splitlines():
            q=re.match(r'\s*([0-9a-f]+):\s+(.*)',l)
            if not q: continue
            ad=int(q[1],16); ins=q[2].split('@')[0].replace('\t',' ').strip(); x=''
            k=re.search(r'ldr(?:\w*)\s+(\w+), \[pc, #(-?\w+)\]',ins) or re.search(r'vldr\s+(\w+), \[pc, #(-?\w+)\]',ins)
            if k and k[2]:
                v=m.o(ad+8+int(k[2],0))
                if v is not None:
                    val=struct.unpack('<I',m.d[v:v+4])[0]; reg[k[1]]=val; x=note(m,val)
            k=re.search(r'vldr\s+d\d+, \[pc, #(-?\w+)\]',ins)
            if k:
                v=m.o(ad+8+int(k[1],0)); x='dbl %.6g'%struct.unpack('<d',m.d[v:v+8])[0]
            k=re.match(r'add (\w+), pc, (\w+)',ins) or re.match(r'add (\w+), (\w+), pc',ins)
            if k and k[2] in reg: v=(reg[k[2]]+ad+8)&0xffffffff; reg[k[1]]=v; x=note(m,v)
            k=re.match(r'ldr (\w+), \[pc, (\w+)\]',ins)
            if k and k[2] in reg:
                v=(reg[k[2]]+ad+8)&0xffffffff; x=note(m,v); w=m.u(v) if m.o(v) is not None else 0; reg[k[1]]=w
                if w and '@sel' not in x: x+=' -> '+note(m,w)
            k=re.match(r'bl\w* (?:#)?(?:0x)?([0-9a-f]+)',ins)
            if k:
                v=int(k[1],16); x='-> '+str(m.names.get(v) or m.meth.get(v) or x)
            print(f'{ad:x}: {ins:44s} {x}')
if __name__=='__main__': run(load(sys.argv[1]),sys.argv[2])
