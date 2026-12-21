"""Clock's hands are PDFs; write them as SVGs. usage: hands.py <MobileTimer.app> <out folder>

Paths and colours are read from the PDFs' drawing. Their gradients are placed by hand
below, already carried through each file's own transform."""
import os,re,sys,zlib
src,out=sys.argv[1:3]
STOPS='<stop offset="0" stop-color="#ff8294"/><stop offset=".125" stop-color="#f05660"/><stop offset=".25" stop-color="#e5363b"/><stop offset=".375" stop-color="#de2324"/><stop offset=".5" stop-color="#db1c1c"/><stop offset=".625" stop-color="#d31b1c"/><stop offset=".75" stop-color="#bf1c20"/><stop offset="1" stop-color="#80202e"/>'
GREY='<stop stop-color="#fff"/><stop offset="1"/>'
# name: gradients as (y at 0, y at 1, stops), and what each path is painted with
HANDS={
 'hour':([(-17.185,12.472,GREY)],['fill="url(#a)"','fill="none" stroke="#000" stroke-width=".5"']),
 'mins':([(-35.175,26.041,GREY)],['fill="url(#a)"','fill="none" stroke="#3d3d3d" stroke-width="1.5"']),
 'secs':([(39.312,4.321,STOPS),(.984,11.56,STOPS)],['fill="#c00"','fill="url(#a)"','fill="url(#b)"']),
 'pmhour':([],['fill="#fff"','fill="none" stroke="#b3b3b3" stroke-width=".5"']),
 'pmmins':([],['fill="#fff"','fill="#fff"','fill="none" stroke="#fff" stroke-width="1.5"']),
}
for name,(grads,paints) in HANDS.items():
    d=open(f'{src}/{name}.pdf','rb').read()
    w,h=re.search(rb'/MediaBox \[0 0 (\d+) (\d+)\]',d).groups(); w,h=int(w),int(h)
    for m in re.finditer(rb'stream\r?\n',d):
        try: t=zlib.decompressobj().decompress(d[m.end():])
        except zlib.error: continue
        if b' re W n' in t: break
    paths=[];cur='';n=[]
    for tok in t.decode('latin1').split():
        if re.fullmatch(r'-?[\d.]+',tok): n.append(f'{float(tok):g}'); continue
        if tok in 'mlc' and len(tok)==1: cur+=tok.upper()+' '.join(n)
        elif tok=='h': cur+='Z'
        elif tok=='re': rect=[float(v) for v in n[-4:]]
        elif tok in('f','S') or (tok=='W' and cur): paths.append(cur); cur=''
        # The needle is a rectangle the second hand's gradient is poured into.
        elif tok=='sh' and name=='secs' and len(paths)==1:
            x,y,rw,rh=rect; paths.append(f'M{x:g} {y:g}h{rw:g}v{rh:g}h{-rw:g}Z')
        n=[]
    assert len(paths)==len(paints),(name,paths)
    defs=''.join(f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{a:g}" y2="{b:g}">{s}</linearGradient>' for i,(a,b,s) in zip('ab',grads))
    body=''.join(f'<path d="{p}" {c}/>' for p,c in zip(paths,paints))
    open(os.path.join(out,name+'.svg'),'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{defs}<g transform="matrix(1 0 0 -1 0 {h})">{body}</g></svg>\n')
