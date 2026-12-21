"""tap.py [tap x y | hold x y s | home | lock | shot name | wait s | drag x1 y1 x2 y2]...  (screen px)"""
import socket,sys,time,subprocess,json,os
S=(os.environ.get('RIG') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../firmware-rig'))+'/'
s=socket.socket(socket.AF_UNIX); s.connect(S+'qmp.sock'); f=s.makefile('rw')
f.readline()
def q(cmd,**a):
    f.write(json.dumps({'execute':cmd,'arguments':a})+'\n'); f.flush()
    while True:
        r=json.loads(f.readline())
        if 'return' in r: return r
        if 'error' in r: print(r); return r
q('qmp_capabilities')
def ev(x=None,y=None,down=None):
    e=[]
    if x is not None: e+=[{'type':'abs','data':{'axis':'x','value':int(x*32767/320)}},{'type':'abs','data':{'axis':'y','value':int(y*32767/480)}}]
    if down is not None: e+=[{'type':'btn','data':{'button':'left','down':down}}]
    q('input-send-event',events=e)
def key(k): q('send-key',keys=[{'type':'qcode','data':k}],**{'hold-time':120}); time.sleep(.6)
a=sys.argv[1:]; i=0
while i<len(a):
    k=a[i]
    if k in('tap','hold'):
        x,y=float(a[i+1]),float(a[i+2]); i+=3; t=.12
        if k=='hold': t=float(a[i]); i+=1
        ev(x,y); ev(x,y,True); time.sleep(t); ev(x,y,False); time.sleep(.25)
    elif k=='down': ev(float(a[i+1]),float(a[i+2])); ev(float(a[i+1]),float(a[i+2]),True); i+=3; time.sleep(.3)
    elif k=='up': ev(float(a[i+1]),float(a[i+2]),False); i+=3; time.sleep(.3)
    elif k=='drag':
        x,y,X,Y=map(float,a[i+1:i+5]); i+=5; ev(x,y); ev(x,y,True)
        for t in range(1,16): ev(x+(X-x)*t/15,y+(Y-y)*t/15); time.sleep(.03)
        time.sleep(.1); ev(X,Y,False); time.sleep(.3)
    elif k=='home': key('h'); i+=1
    elif k=='lock': key('p'); i+=1
    elif k=='wait': time.sleep(float(a[i+1])); i+=2
    elif k=='shot':
        os.makedirs(S+'shots',exist_ok=True); n=os.path.abspath(S+'shots/'+a[i+1]); q('screendump',filename=n+'.ppm'); subprocess.run(['sips','-s','format','png',n+'.ppm','--out',n+'.png'],capture_output=True); i+=2
