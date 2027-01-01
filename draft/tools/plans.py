# ผังห้องของแต่ละชั้นสำหรับแผนที่ 2 มิติ -> plans.json (หน่วยเดซิเมตร แกนเดียวกับ map.json)
# ที่มา: สิริเวชรักษ์ อายุรกรรม ประชารักษ์ ลอกจากแปลนด้วยมือเทียบแนวเสา, อาคารรังสีและฉุกเฉิน ดึงเส้นผนังจาก PDF เวกเตอร์
# ไฟล์แปลนเป็นเอกสารภายใน ห้ามเก็บในที่นี้ วางไว้นอกโปรเจกต์แล้วบอกที่อยู่ด้วยตัวแปร PLANS
# S = พื้นที่เฉพาะเจ้าหน้าที่ ลบผนังข้างในทิ้ง เหลือกรอบเดียว (หอวิกฤต ผ่าตัด แล็บ คลังยา งานระบบ สำนักงาน)
#   python3 draft/tools/plans.py            ใช้เส้นเวกเตอร์ที่ดึงเก็บไว้ใน PLANS/vec.json ถ้ามี
import json,os,sys,math
import numpy as np,cv2
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'..','..'); SRC=os.environ.get('PLANS','/home/claude/plans')
M=json.load(open(os.path.join(ROOT,'draft','map.json'))); BY={n['id']:n for n in M['nodes']}; BLD={b['id']:b for b in M['buildings']}
# ---------- ภาษาสั้นสำหรับลอกแปลน: h y x1 x2 x3 x4 = ผนังนอนเป็นช่วง ๆ  v x y1 y2 … = ผนังตั้ง  r x1 y1 x2 y2 = สี่ด้าน
def walls(t,T=lambda x,y:(x,y)):
    out=[]
    for ln in t.replace(';','\n').split('\n'):
        k=ln.split('#')[0].split()
        if not k: continue
        a=[float(v) for v in k[1:]]; assert k[0]=='r' or len(a)%2,ln   # ต้องครบคู่
        if k[0]=='r': x1,y1,x2,y2=a; q=[(x1,y1,x2,y1),(x1,y2,x2,y2),(x1,y1,x1,y2),(x2,y1,x2,y2)]
        elif k[0]=='h': q=[(a[i],a[0],a[i+1],a[0]) for i in range(1,len(a),2)]
        elif k[0]=='v': q=[(a[0],a[i],a[0],a[i+1]) for i in range(1,len(a),2)]
        else: raise SystemExit(ln)
        for x1,y1,x2,y2 in q:
            (x1,y1),(x2,y2)=T(x1,y1),T(x2,y2); out.append([min(x1,x2),min(y1,y2),max(x1,x2),max(y1,y2)])
    return out
def rects(t,T=lambda x,y:(x,y)):
    out=[]
    for ln in t.replace(';','\n').split('\n'):
        a=[float(v) for v in ln.split('#')[0].split()]
        if a: (x1,y1),(x2,y2)=T(a[0],a[1]),T(a[2],a[3]); out.append([min(x1,x2),min(y1,y2),max(x1,x2),max(y1,y2),*a[4:]])
    return out
P={}
def F(b,f,w='',S='',lift='',stair='',seat='',desk='',cut='',nudge=None,clear=.7,T=lambda x,y:(x,y),base=None,void=None,room=(),name=None,door=''):
    P[b,f]=dict(w=(base or [])+walls(w,T),S=rects(S,T),lift=rects(lift,T),stair=rects(stair,T),seat=rects(seat,T),desk=rects(desk,T),cut=rects(cut,T),nudge=nudge or {},clear=clear,name=name or {},room=room,door=walls(door,T))
# ---------- สิริเวชรักษ์ แนวเสาทุก 6 ม. เริ่ม x=71.7 (แนว 1) y=6.4 (แนว A)
CORE='''v 71.5 30.3 32.2 34.6 42.4; v 77.7 30.3 32.2 34.6 36.3; h 27.2 71.5 77.7; h 42.4 71.5 77.7
h 36.3 71.5 73.6 74.9 77.7; v 74.8 36.3 42.4; v 77.7 36.3 42.4; v 71.5 27.2 30.3; v 77.7 27.2 30.3'''
LF='72 27.5 74.3 30.3; 74.5 27.5 76.8 30.3'; ST='71.7 37.2 74.7 42.2 1; 117.3 26 119.7 29 1'; SV='74.8 36.3 77.7 42.4'
DR='v 71.5 32.2 34.6; v 77.7 32.2 34.6'   # ประตูกระจกสองด้านของโถงลิฟต์
ES='v 117.2 24.5 28.7 30 30.3; h 24.5 117.2 119.8'; EN=lambda f:{f'S{f}-ES':[115.9,29.3,90],f'S{f}-EJ':[112,29.3]}
F('SIRI',1,CORE+'''
h 6.2 71.5 89 91.2 108.6 111.4 119.8; v 71.5 6.2 27.2 42.4 51.5; v 119.8 6.2 54.5
v 77.7 6.2 27.2 42.4 51.5; h 51.5 71.5 77.7
r 77.7 12.6 80.3 15.4; h 12.6 77.7 78.6 79.6 81.4 82.6 85.3 86.3 88.7; v 80.7 6.2 12.6; v 83.7 6.2 12.6; v 86.3 6.2 12.6; v 88.7 6.2 12.6
h 48.5 77.7 79.8 82.2 84.8 87.2 95.6; v 95.6 48.5 54.5; h 54.5 89.7 108.4 111.6 119.8; v 89.7 48.5 54.5
r 95.6 6.2 101.7 12.7; v 98.7 7 12; h 7.6 97.3 100.2; h 8.8 97.3 100.2; h 10 97.3 100.2; h 11.2 97.3 100.2
v 107.6 6.2 12.7 14.2 21.4; h 12.7 101.7 106.9; h 14.2 95.6 107.6; h 18.4 95.6 107.6; v 101.6 14.2 31.4; h 21.4 101.6 107.6; v 104.6 18.4 21.4
v 95.6 14.2 16.4 17.4 19 20.2 22 23.2 25 26.2 28 29.2 30.4; h 21.4 95.6 99.8; h 24.4 95.6 99.8; h 27.4 95.6 99.8; h 30.4 95.6 101.6; v 99.8 18.4 30.4
r 101.7 36.4 107.6 45.7; v 95.6 36.4 45.7
v 113.6 6.2 12.5; h 12.5 113.6 116.6; v 116.6 11.3 24.5; h 11.3 116.6 119.8; h 15.4 116.6 119.8; h 19.4 116.6 119.8
'''+ES+'''; v 117.2 28.7 30.5; h 30.5 117.2 119.8
h 36.2 113.6 114.3 115.3 117.4 118.4 119.8; h 39.4 113.6 119.8; h 42.6 113.6 119.8; v 116.7 36.2 42.6; v 113.6 36.2 40.6 41.7 42.6''',
 S='71.5 6.2 77.7 27.2; '+SV+'; 71.5 42.4 77.7 51.5; 101.7 6.2 107.6 12.7',lift=LF,stair=ST,clear=1.2,door=DR+'; h 6.2 89 91.2 108.6 111.4; h 48.5 79.8 82.2 84.8 87.2; h 54.5 108.4 111.6; v 71.5 51.5 54.5; h 54.5 71.5 77.7; v 77.7 48.5 51.5',desk='78.2 16.4 78.8 26; 96 37 96.6 45',nudge={'S1-ES':[118.4,30.9,0]},name={'S1-REC':[104.7,42.5],'S1-PHARM':[74.6,20],'S1-GP':[85,9.3],'S1-WC':[100.3,9.4]})
F('SIRI',2,CORE+'''
h 6.2 71.5 92.2 94.4 119.8; v 71.5 6.2 27.2 42.4 48.4; v 119.8 6.2 54.5; v 77.7 6.2 27.2
r 77.7 11.9 83.7 15.4; v 83.7 6.2 15.4; r 83.7 6.2 92.9 12.5
r 95.7 6.2 101.7 12.6; h 9.4 96.6 100.6; v 96.9 7.9 11; v 98.1 7.9 11; v 99.3 7.9 11; v 100.5 7.9 11
h 12.6 101.7 107.7; v 107.7 6.2 18.5; h 18.5 95.7 97.4 98.6 100.4 101.6 103.4 104.6 106.5 107.5 109.4 110.6 113.8; h 14.2 96.6 98.6 99.6 101.7 102.6 104.7 105.6 107.7; v 95.7 12.6 18.5; v 98.6 14.2 18.5; v 101.7 14.2 18.5; v 104.7 14.2 18.5
v 110.6 6.2 9.3; h 9.3 107.7 109.2 110.6 112.2; h 16.4 107.7 109.9; v 109.9 14.2 18.5; v 113.8 6.2 24.5; h 24.5 113.8 119.8
'''+ES+'''
h 30.3 113.6 119.8; v 113.6 30.3 31.6 33.3 33.6 34.8 37.1 38.9 39.9 41 42.6 43.8 45.6 46.8 48.6 49.8 51.6 52.8 54.5; h 33.3 113.6 117.8; h 36.4 113.6 117.8; h 39.4 113.6 117.8; h 42.4 113.6 117.8; h 45.4 113.6 117.8; h 48.5 113.6 117.8; h 51.5 113.6 117.8; v 117.8 31.6 54.5
v 97.9 30.3 43.4; v 101.7 30.3 34.4; v 104.7 30.3 34.4; v 107.7 30.3 34.4; h 30.3 97.9 98.8 99.9 101.7 103 104.7 106 107.7 109 110.7; h 34.4 97.9 110.7; v 110.7 30.3 43.4; h 44.1 98.6 110
h 45.7 84.4 95.4 96.6 108.3; v 83.7 46.4 54.5; v 89.7 45.7 54.5; h 48.6 89.7 92.5 93.6 104.7 ; v 95.7 50.3 54.5; v 98.7 50.3 54.5; v 101.7 50.3 54.5; v 104.7 48.6 54.5; h 50.3 95.7 97.6 98.7 100.6 101.7 103.6; v 108.9 46.4 54.5
h 54.5 71.5 80.2 81.8 119.8; v 71.5 54.5 62.4; h 62.4 71.5 89.7; v 89.7 54.5 62.4; h 47 71.5 77.7; v 77.7 42.4 47''',
 S='71.5 6.2 77.7 27.2; 77.7 6.2 83.7 11.9; 101.7 6.2 107.7 12.6; 113.8 6.2 119.8 24.5; '+SV+'; 71.5 42.4 77.7 47; 71.5 48.4 78.5 54.5; 97.9 34.4 110.7 44.1',
 lift=LF,stair=ST,seat='96.2 21.8 107.4 26.8 4; 81.6 47 83.4 53.4 -2; 109.2 47 111 53.4 -2',desk='111.3 19 113.6 24.3',door=DR+'; h 6.2 92.2 94.4',name={'S2-WC':[98.7,10.6],'S2-PED':[93,51.6]},
 nudge={**EN(2),'S2-NJ':[70.1,14.5],'S2-W':[70.1,33],'S2-ND':[69.4,14.5]})
F('SIRI',3,CORE+'''
v 77.7 6.2 25.1 26.9 27.2; h 6.2 77.7 119.8; v 119.8 6.2 54.5; h 27.2 68.7 71.5
v 80.8 7.3 10.3; v 83.7 7.3 10.3; v 86.7 7.3 10.3; v 89.7 7.3 10.3; v 92.7 7.3 10.3; v 95.7 7.3 10.3; v 98.7 7.3 10.3; v 101.7 7.3 10.3; v 104.7 7.3 10.3; v 107.7 7.3 10.3; v 110.7 7.3 10.3; v 113.7 6.2 10.3
h 10.3 77.7 80.3 81.4 82.7 84.4 85.7 87.4 88.7 90.4 91.7 93.4 94.7 96.4 97.7 99.4 100.7 102.4 103.7 105.4 106.7 108.4 109.7 111.4 113.7; h 12.3 77.7 80.3
v 81.8 13.4 18.7; v 84 12.5 18.7; h 18.7 77.7 84; h 15.5 84 87.8 89.5 95.9 98.1 105.9 107.4 107.6; v 107.6 12.3 17 19.9 24.6; v 111.3 12.3 14.6 15.8 19.8 22.4 24.6; h 12.3 107.6 111.3; h 18.4 107.6 111.3; h 21.4 107.6 111.3; h 24.6 107.6 111.3
v 113.7 12.3 18.2; h 12.3 113.7 119.8; h 18.2 111.3 119.8; r 113.7 18.2 119.8 24.5; h 21.4 114.6 119.2; v 115 19.8 23; v 116.2 19.8 23; v 117.4 19.8 23; v 118.6 19.8 23
'''+ES+'''; r 97.9 30.3 119.8 46.3
h 45.1 77.9 80.2 81.9 95.7; v 77.8 44 47.3 48.4 54.5; v 71.5 42.4 54.5; h 48.4 71.5 77.8; h 44 71.5 77.8; v 83.5 45.1 47.4 48.6 51 52.2 54.5; h 48.4 83.5 99 100.3 103.2 104.4 108.2 109.4 113.7; v 95.7 45.1 54.5; v 101.7 48.4 54.5; v 107.7 48.4 54.5; v 113.7 48.4 54.5
h 54.5 71.5 79 80 82.4 83.4 119.8; v 71.5 54.5 62.4; v 90 54.5 62.4; v 80.7 54.5 57.6 58.9 62.4; h 62.4 71.5 90''',
 S='97.9 30.3 119.8 46.3; '+SV+'; 71.5 42.4 77.8 44; 113.7 48.4 119.8 54.5; 113.7 6.2 119.8 18.2',lift=LF,stair=ST,
 door=DR+'; v 77.7 25.1 26.9',nudge={**EN(3),'S3-NJ':[73,14.5],'S3-NK':[73,26]})
F('SIRI',4,CORE+'''
r 77.7 6.2 111.5 24.5; v 77.7 24.5 27.2; v 119.8 6.2 54.5; h 6.2 111.5 119.8; h 18.3 111.5 119.8; v 111.5 18.3 24.5; r 113.7 18.3 119.8 24.5; h 21.4 114.6 119.2; v 115.1 19.8 23; v 116.3 19.8 23; v 117.5 19.8 23; v 118.7 19.8 23
'''+ES+'''; r 98.3 30.3 119.8 45.4; r 83.7 48.4 119.8 54.5; v 81 42.4 54.5; h 42.4 77.7 81; v 71.5 42.4 62.4; h 62.4 71.5 89.7; v 89.7 54.5 62.4; h 54.5 71.5 89.7''',
 S=SV+'; 111.5 6.2 119.8 18.3; 98.3 30.3 119.8 45.4; 83.7 48.4 119.8 54.5; 71.5 42.4 81 54.5; 71.5 54.5 89.7 62.4',lift=LF,stair=ST,nudge=EN(4),door=DR)
F('SIRI',5,CORE+'''
r 77.8 6.2 109.8 24.5; v 77.7 24.5 27.2; h 24.5 109.8 113.8; v 119.8 6.2 48.4; h 6.2 109.8 119.8; h 12.4 109.8 119.8; v 113.8 12.4 24.5
v 115.7 12.4 24.5; h 24.5 115.7 119.8; h 14.6 118.2 119.8; h 16.1 118.2 119.8; h 17.6 118.2 119.8; h 19.1 118.2 119.8; h 20.6 118.2 119.8; h 22.1 118.2 119.8; h 23.4 118.2 119.8
'''+ES+'''; r 113.7 30.3 119.8 36.2
v 98.8 36.9 48.4; h 36.2 99.5 102.3 105.9 108.6 112.4 119.8; v 107.8 36.2 48.4; h 48.4 95.7 119.8; v 119.8 48.4 54.5; h 54.5 89.9 119.8
h 48.4 71.5 80 82 83.8; v 71.5 42.4 62.4; v 77.7 42.4 48.4; v 83.8 46 62.4; h 45.3 84.5 88.2 89.6 95.2; v 89.9 45.3 62.4; v 95.7 46 54.5; h 62.4 71.5 89.9''',
 S=SV+'; 71.5 42.4 77.7 48.4; 109.8 6.2 119.8 12.4; 109.8 12.4 113.8 24.5; 113.7 30.3 119.8 36.2; 89.9 45.3 95.7 54.5',lift=LF,stair=ST,
 seat='78.3 37 80.6 39.4 -3; 78.3 41.7 80.6 46 -3; 85.3 41.8 89.4 43.2 2',desk='82.3 32 82.9 41; 78 10.6 80.4 20.2',name={'S5-PED':[86.5,15],'S5-MT5':[95.5,15],'S5-MED':[104.5,15],'S5-WC':[116.9,19]},nudge=EN(5),door=DR+'; h 36.2 98.8 99.5 102.3 105.9 108.6 112.4; v 98.8 36.2 36.9')
# ---------- อายุรกรรม 7 ชั้น: u = ระยะจากแนว 1 (ตะวันออก) v = ระยะจากแนว F (ใต้) หมุนกลับเป็นแกนแผนที่
def I(u,v): return -11.6-u,-16.9-v
IMC='''r 0 0 43.5 17; r 0 0 4.5 7; v 8 0 7 10 17; h 7 4.5 8; h 11.7 8 11.4; v 11.4 10 17; h 10 8 11.4; v 40.3 0 7.4 9.6 17; h 7 40.3 43.5; h 10 40.3 43.5'''
IL='8.4 11.9 11.2 14.3; 8.4 14.5 11.2 16.8'; IS='.3 .6 4.2 5.6 1; 40.6 1.2 43.2 6.4 1'
for f in(1,2): F('IM',f,IMC,S='8 0 40.3 7; 11.4 10 40.3 17; 8 7 40.3 10; 4.5 0 8 7; 40.3 7 43.5 17; 8 10 11.4 11.7',lift=IL,stair=IS,door='v 8 7 10',T=I)
for f in(3,4,5): F('IM',f,IMC+'''
v 16 .4 6.9; v 24 .4 6.9; v 32 .4 6.9; h 10 11.4 40.3; v 32 10 17; h 13.4 32.6 39.6; v 34 11.6 15.4; v 35.5 11.6 15.4; v 37 11.6 15.4; v 38.5 11.6 15.4''',S='11.4 10 32 17; 4.5 0 8 7; 40.3 7 43.5 17; 8 10 11.4 11.7',lift=IL,stair=IS,door='v 8 7 10',T=I)
for f in(6,7): F('IM',f,IMC+'''
'''+''.join(f'v {u} 0 7; v {u} 10 17; ' for u in(16,20,24,28,32,36))+''.join(f'h {y} {u} {u+1.1} {u+2.1} {u+4}; ' for u in range(16,40,4) for y in(7,10)),S='4.5 0 16 7; 11.4 10 16 17; 40.3 7 43.5 17; 8 10 11.4 11.7',lift=IL,stair=IS,door='v 8 7 10',T=I)
# ---------- ประชารักษ์ ใต้ถุน
def Q(u,v): return 70.5+u,-74.2+v
F('PRA',1,'''r 0 0 35.3 14; v 4.75 0 3.9 5.6 8.5 10.4 14; h 3.9 0 4.75; h 7 0 5.4 8.2 9.7 11 13.9 16 20.6 21.6 29.6 31.4 35.3; v 9.7 0 7; v 13 0 7; v 17.3 0 7; v 23.5 0 4.6 5.6 7; v 29 0 1.2 3 8.4 10.3 14; h 3.5 29 29.6 31.4 35.3
v 21.6 7 9.8; h 9.8 19.5 25.2; v 19.5 9.8 14; h 14 0 7 9 25.6 27.8 35.3; r 7.5 17.4 11.2 20.6; r 17.3 17.4 20.8 20.6; r 23.5 17.4 26.6 22.5; r 26.6 17.4 35.3 22.7''',
 S='19.5 9.8 25.2 14; 26.6 17.4 35.3 22.7',lift='7.9 17.9 10.8 20.2; 17.7 17.9 20.4 20.2',stair='23.8 18 26.3 22.2 1',T=Q)
# ---------- อาคารรังสี และอาคารฉุกเฉิน: เส้นผนังจากเวกเตอร์ + ส่วนตะวันตกของตึกฉุกเฉินที่แปลนรวมตัดออก
K=25.4/110*400/1000; PX=110/72; G=20; W0,H0,W1,H1=-76,-6,80,70
def vec(f):
    import pdfplumber
    q=pdfplumber.open(f'{SRC}/f{f}.pdf').pages[0]; h=np.zeros(((H1-H0)*G,(W1-W0)*G),np.uint8); v=h.copy()
    grey=lambda c:isinstance(c,(tuple,list)) and len(c)==3 and .45<c[0]<.55
    for kind,L in(('l',q.lines),('c',q.curves),('r',q.rects)):
        for l in L:
            if not (grey(l.get('stroking_color')) if f!=4 else round(l['linewidth'] or 0,2) in(.23,.12)): continue
            p=[(int(round(((x*PX-588)*K-W0)*G)),int(round(((y*PX-244)*K-H0)*G))) for x,y in l['pts']]
            if kind=='r' and len(p)==4: p.append(p[0])
            for a,b in zip(p,p[1:]):
                dx,dy=abs(a[0]-b[0]),abs(a[1]-b[1])
                if dy<=1 and dx>=6: cv2.line(h,a,b,255,1)
                if dx<=1 and dy>=6: cv2.line(v,a,b,255,1)
    O=lambda m,k,n:cv2.morphologyEx(cv2.morphologyEx(cv2.copyMakeBorder(m,20,20,20,20,0),cv2.MORPH_CLOSE,np.ones(k,np.uint8)),cv2.MORPH_OPEN,np.ones(n,np.uint8))[20:-20,20:-20]
    out=[]
    for m,hor in((O(h,(6,1),(3,14)),1),(O(v,(1,6),(14,3)),0)):   # ผนัง = เส้นคู่ขนานห่างไม่เกิน 0.3 ม.
        n,_,s,_=cv2.connectedComponentsWithStats(m,connectivity=8)
        for i in range(1,n):
            x,y,w,t=(int(k) for k in s[i][:4])
            if (t if hor else w)>12: continue   # ก้อนหนา = ขั้นบันได
            X,Y=W0+x/G,H0+y/G
            out.append([X,Y+t/2/G,X+w/G,Y+t/2/G] if hor else [X+w/2/G,Y,X+w/2/G,Y+t/G])
    return [[round(k,2) for k in l] for l in out]
vf=f'{SRC}/vec.json'
if os.path.exists(vf): V={int(k):v for k,v in json.load(open(vf)).items()}
else: V={f:vec(f) for f in(1,2,3,4)}; json.dump(V,open(vf,'w'))
def zone(f,x0,y0,x1,y1): return [l for l in V[f] if x0-.4<=l[0] and l[2]<=x1+.4 and y0-.4<=l[1] and l[3]<=y1+.4]
RL='40.2 24.1 43.2 26.5; 40.2 26.7 43.2 29'; RS='50.3 25.4 53.8 29 1; .2 37 3 40.4 1'
F('RAD',1,'v 50.3 24 31.6; r 31.7 41.4 40.4 55; v 53.9 31.7 34.9; h 60.9 32.4 34.4 37.6 40.6',base=zone(1,-.8,-1.2,54.6,62),
 S='28 -1 35.9 13.6; 31.7 41.4 40.4 55; 16 57 32.4 61.3; 40 29.1 43.6 31.7; 50.2 35 54 43; 38.3 -1 50.3 2; 38.3 2 40.2 9.5; 48 2 50.3 9.5; 3 34.9 5 40; 14.2 39.6 17.3 42.7',lift=RL,stair=RS,
 seat='29.3 25 35.3 31.8 7; 21.5 35.4 28.8 38.2 3; 21.5 39.6 28.8 42.3 3; 48.3 40.5 50 46 -2; 48.3 51.5 50 57.8 -2; 48 19.6 50 21.6 2',desk='32.4 39.2 39.6 39.8',cut='54.1 -3 62 62; -3 61.8 60 66',door='v 53.9 31.6 35; h 50.9 -1 31.6; v 38.2 12 22; v -.4 31.4 35; v -.9 48 51',name={'R1-DESK':[38.6,56.8],'R1-CT':[3,58],'R1-MRI':[44.1,5.8]})
F('RAD',3,'',base=zone(3,-.8,-1.2,54.6,62),S='-.6 34.9 13.6 61.6; 13.6 38.2 28.8 61.6; 28.8 48.3 50.5 61.6; 28 -1.6 39.9 27; 39.9 -1.6 50.4 23.8; 40 29.1 43.6 31.7; 50.2 35 54 43',lift=RL,stair=RS,
 seat='15 31.9 19 34.6 3; 21 31.9 25 34.6 3; 32.6 28.8 36.5 31 3',cut='54.1 -3 62 62; -3 61.7 60 66',door='v 53.9 31.6 35; v 28.8 34.9 48.3; h 34.9 28.8 50.2; v -.4 31.4 35; h 31.8 36.6 39.9',name={'R3-SCOPE':[33.5,29.6]})
F('RAD',4,'r 34.1 35 40.4 42.8; v 31.9 34.9 42.8',base=zone(4,-.8,-1.2,54.6,62),
 S='7.8 31.6 31.9 42.8; 34.1 37.6 40.4 42.8; 28 -1.6 40.1 28.1; 28.6 28.1 32.4 33; 32.4 28.1 37.9 31.2; 39.9 -1.6 50.4 7.7; 39.9 7.7 44 23.9; 40 29.1 43.6 31.7; 34.2 46.8 44.2 54.7; 3.1 35 5.4 39.8; 46.6 38.9 50.2 43',lift=RL,stair=RS,
 seat='33.2 31.7 37.6 33.1 2; 13 48 23.2 59 13; 24.2 48 33.4 59 13',desk='34.4 35.3 40 35.9; 8 50 11 57',cut='54.1 -3 62 62; -3 59.5 60 66; -3 43 6.6 62; 44.6 54.8 62 62',door='v 53.9 31.6 35; h 46.7 7.8 44.6; v 7.8 42.8 59.5; h 43.1 -.5 7.8; v -.4 31.4 35; v 44.4 46.7 54.8; h 54.8 34.2 44.4; v 33.9 46.7 59.5; v 46.4 46.7 56; h 56.5 44.4 50.5; v 50.3 7.7 24',name={'R4-LAB':[37.2,36.3],'R4-DONOR':[47,14],'R4-WC':[48.5,50]})
ERN='r -42.1 24.8 -17.5 31.8; v -42.1 31.8 34.7'; EL='-29 37.9 -25.9 40.3; -29 40.5 -25.9 42.9'; ED='v -17.5 31.6 34.8'; EW='-71.9 34.9 -69.2 38.6 1; '
F('ER',1,ERN+'''; v -72.1 34.7 50.3; h 34.7 -72.1 -42.1; v -69 34.7 44.6 49.6 50.3; h 39.1 -72.1 -69; r -69 34.7 -65.6 41.3; r -65.6 34.7 -58 41.3; r -58 34.7 -54.9 41.3; h 37.9 -58 -54.9
r -52.8 37.3 -42.3 47.8; h 50.3 -72.1 -17.5; v -53 47.8 50.3; v -17.5 34.7 50.3; h 47.9 -42.3 -24.8''',base=zone(1,-42.4,34.4,-17,48.2),
 S='-42.1 24.8 -17.5 31.8; -72.1 50.3 -17.5 67.4; -52.8 37.3 -42.3 47.8; -53 47.8 -17.5 50.3; -29.1 34.7 -25.8 37.8; -39 44.3 -24.8 47.8; -21.7 43.2 -17.5 47.8; -72.1 39.1 -69 50.3; -58 37.9 -54.9 41.3',lift=EL,stair=EW+'-21.3 35.6 -17.9 40.4 1',cut='-42.1 38.4 -39.6 47.6',door=ED+'; h 34.8 -39 -29; v -24.8 43.2 47.9; h 43.2 -24.8 -21.7; v -69 44.6 49.6',
 seat='-68 44.6 -58.8 47 2; -58 44.3 -55.2 47.4 -3; -35 36 -34.2 42.8 -1; -30.6 36 -29.8 42.8 -1',desk='-65.3 50 -62.4 50.3; -65 40.6 -58.6 41.1',name={'E1-PH':[-61.8,38],'E1-FIN':[-67.3,38],'E1-ER':[-62,58.5]})
F('ER',2,ERN+'''; v -72.1 34.7 42.7; h 34.7 -72.1 -42.1; v -69 34.7 40; r -65 34.7 -50 40; h 42.7 -72.1 -67.3 -65.7 -48.3 -46.7 -43.5; v -43.5 42.7 46.3; h 46.3 -43.5 -25.1 -22.9 -17.5; v -17.5 34.7 46.3''',base=zone(2,-34.6,34.4,-17,43.6),
 S='-42.1 24.8 -17.5 31.8; -72.1 42.7 -43.5 67.4; -43.5 46.3 -17.5 67.4; -29.1 34.7 -25.8 37.8; -69 34.7 -65 40',lift=EL,stair=EW+'-21.3 37 -17.9 42.2 1',
 door=ED,seat='-49.4 35.4 -43.4 39 4; -37.6 35.6 -35.4 42.6 -2',name={'E2-ICU':[-52,55],'E2-BURN':[-65.5,55],'E2-NICU':[-27,57]})
F('ER',3,ERN+'''; v -72.1 34.7 46.3; h 34.7 -72.1 -42.1; v -69 34.7 43; h 43 -69 -62.7 -55 -43.5; v -62.7 34.7 43; h 39.1 -68.9 -62.7; v -55 34.7 43; h 39.4 -55 -50; v -50 34.7 43; v -43.5 34.7 43
h 46.3 -72.1 -33 -31 -17.5; v -58.4 46.3 67.4; v -17.5 34.7 67.4; h 67.4 -58.4 -17.5''',base=zone(3,-44,34.4,-17,43.6),
 S='-42.1 24.8 -17.5 31.8; -72.1 46.3 -58.4 67.4; -29.1 34.7 -25.8 37.8; -50 34.7 -43.5 43; -33.8 34.7 -29.1 36.1',lift=EL,stair=EW+'-21.3 37 -17.9 42.2 1',cut='-43.5 46.6 -17.7 67.2',
 door=ED,seat='-38.6 36 -32 41.6 5',name={'E3-TR':[-37,56.5],'E3-MT':[-58.9,38.6]})
F('ER',4,'r -21.5 35.6 -17.5 43; r -42.1 24.8 -34 31.4; r -34 24.8 -17.5 32.6; v -42.1 31.4 34.7; r -72.1 34.7 -42.1 44.6; r -42.1 34.7 -36.7 44.6; h 46.8 -72.1 -35.6; v -72.1 44.6 57.2; h 57.2 -72.1 -25.6; v -35.6 46.8 57.2; r -34 43.1 -25.6 57.2; ',base=zone(4,-34.6,32.6,-17,43.6),
 S='-42.1 24.8 -34 31.4; -34 24.8 -17.5 32.6; -72.1 34.7 -42.1 44.6; -42.1 34.7 -36.7 44.6; -72.1 46.8 -35.6 57.2; -35.6 50.8 -25.6 57.2; -34 43.1 -25.6 50.8; -29.1 34.7 -25.8 37.8',lift=EL,stair='-21.3 36.8 -17.9 42.6 1',door=ED+'; h 46.8 -35.6 -34; v -36.7 44.6 46.8',name={'E4-MSO':[-45,45.7]})
# ---------- แปลงเป็นห้อง: เส้นทางผ่านตรงไหน เปิดผนังเป็นประตู แล้วไล่พื้นที่ที่ปิดล้อมเป็นห้อง
DM=10
def node(p,i): n=BY[i]; k=p['nudge'].get(i); return (k[0],k[1]) if k else (n['x'],n['y'])
def head(p,i): k=p['nudge'].get(i); return k[2] if k and len(k)>2 else BY[i].get('door_heading')
def tidy(L):   # รวมผนังแนวเดียวกันที่ต่อกัน แล้วยืดปลายให้ชนผนังตั้งฉาก
    out=[]
    for hor in(1,0):
        q=sorted([(l[1],l[0],l[2]) if hor else (l[0],l[1],l[3]) for l in L if (abs(l[1]-l[3])<.01)==bool(hor)]); G_=[]
        for c,a,b in q:
            for g in G_:
                if abs(g[0]-c)<.28 and a<=g[2]+.35 and b>=g[1]-.35: g[3]+=1; g[1]=min(g[1],a); g[2]=max(g[2],b); break
            else: G_.append([c,a,b,1])
        out+=[[a,c,b,c] if hor else [c,a,c,b] for c,a,b,_ in G_]
    H=[l for l in out if l[1]==l[3]]; Vv=[l for l in out if l[0]==l[2]]
    for l in H:
        for m in Vv:
            if m[1]-.4<=l[1]<=m[3]+.4:
                if 0<abs(m[0]-l[0])<.45: l[0]=m[0]
                if 0<abs(m[0]-l[2])<.45: l[2]=m[0]
    for m in Vv:
        for l in H:
            if l[0]-.4<=m[0]<=l[2]+.4:
                if 0<abs(l[1]-m[1])<.45: m[1]=l[1]
                if 0<abs(l[1]-m[3])<.45: m[3]=l[1]
    A=[l for l in H+Vv if l[2]-l[0]+l[3]-l[1]>=.6]
    near=lambda x,y,m:m[0]-.35<=x<=m[2]+.35 and m[1]-.35<=y<=m[3]+.35
    return [l for l in A if l[2]-l[0]+l[3]-l[1]>=1.7 or any(near(*e,m) for m in A if m is not l for e in((l[0],l[1]),(l[2],l[3])))]   # เศษเส้นลอยทิ้งไป
def minus(l,a,b):   # ตัดช่วง a-b ออกจากผนัง
    i=0 if l[1]==l[3] else 1; s,e=l[i],l[i+2]; out=[]
    for u,v in((s,min(e,a)),(max(s,b),e)):
        if v-u>=.3: m=l[:]; m[i],m[i+2]=u,v; out.append(m)
    return out
def inside(l,r,pad=.12): return l[0]>=r[0]-pad and l[2]<=r[2]+pad and l[1]>=r[1]-pad and l[3]<=r[3]+pad
def erase(L,r,keep):   # ลบผนังในกรอบ keep=True เก็บผนังที่เป็นขอบ
    out=[]
    for l in L:
        hor=l[1]==l[3]; c=l[1] if hor else l[0]; lo,hi=(r[1],r[3]) if hor else (r[0],r[2]); g=.3 if keep else -.01
        if not lo+g<c<hi-g: out.append(l); continue
        out+=minus(l,*((r[0],r[2]) if hor else (r[1],r[3])))
    return out
def build(b,f,p):
    L=tidy(p['w'])
    for r in p['cut']: L=erase(L,r,False)
    for r in p['S']: L=erase(L,r,True)
    plates=[[q[0],q[1],q[0]+q[2],q[1]+q[3]] for q in (BLD[b]['plates'].get(str(f)) or BLD[b]['plates']['*'])]
    ids={n['id'] for n in M['nodes'] if n.get('building')==b and n.get('floor')==f and not n.get('at')}; C=p['clear']; ways=[]
    for e in M['edges']:
        if e['kind']!='walk' or not {e['from'],e['to']}&ids: continue
        ways.append((*node(p,e['from']),*node(p,e['to'])))
    doors=[]
    for x1,y1,x2,y2 in ways:
        out=[]
        for l in L:
            hor=l[1]==l[3]; i=0 if hor else 1; c=l[1-i]; lo,hi=sorted(((y1,y2) if hor else (x1,x2)))
            if C>1 and not(lo==hi) or lo<=c<=hi:
                if lo<=c<=hi and hi-lo>.05: t=(c-(y1 if hor else x1))/((y2-y1) if hor else (x2-x1)); s=(x1+(x2-x1)*t) if hor else (y1+(y2-y1)*t); q=minus(l,s-max(C,.7),s+max(C,.7)); doors+= [1] if q!=[l] else []; out+=q; continue
            if C>1 and abs(hi-lo)<.05 and abs(c-lo)<C: a,z=sorted(((x1,x2) if hor else (y1,y2))); out+=minus(l,a-C,z+C); continue   # ผังคร่าว: เปิดทางให้กว้างเท่าทางเดิน
            out.append(l)
        L=out
    for i in ids:   # ประตูห้องปลายทางที่แปลนไม่ได้เว้นช่องไว้
        n=BY[i]; h=head(p,i)
        if h is None or n['type']=='junction' or h%90: continue
        x,y=node(p,i); dx,dy=round(math.sin(math.radians(h))),-round(math.cos(math.radians(h))); best=None
        for l in L:
            hor=l[1]==l[3]
            if hor!=bool(dy): continue
            k=(l[1]-y)*dy if hor else (l[0]-x)*dx; s=x if hor else y; a,z=(l[0],l[2]) if hor else (l[1],l[3])
            if -.3<k<4.2 and a-.9<s<z+.9 and (best is None or k<best[0]): best=(k,l,s,a,z)
        if best:
            k,l,s,a,z=best; same=[m for m in L if (m[1]==m[3])==(l[1]==l[3]) and abs((m[1] if m[1]==m[3] else m[0])-(l[1] if l[1]==l[3] else l[0]))<.1]; i0=0 if l[1]==l[3] else 1
            gaps=sorted((m[i0],m[i0+2]) for m in same); near=any(.7<=q[0]-g[1]<=3.4 and abs((q[0]+g[1])/2-s)<2.2 for g,q in zip(gaps,gaps[1:]))
            if not near and a+.3<s<z-.3: L.remove(l); L+=minus(l,s-.6,s+.6)
    L=[l for l in L if any(r[0]-.7<=(l[0]+l[2])/2<=r[2]+.7 and r[1]-.7<=(l[1]+l[3])/2<=r[3]+.7 for r in plates)]
    # ---------- ตาราง 0.1 ม.
    x0=min(r[0] for r in plates)-1; y0=min(r[1] for r in plates)-1; x1=max(r[2] for r in plates)+1; y1=max(r[3] for r in plates)+1; W,H=int((x1-x0)*DM)+1,int((y1-y0)*DM)+1
    px=lambda x,y:(int(round((x-x0)*DM)),int(round((y-y0)*DM))); ins=np.zeros((H,W),np.uint8); bar=ins.copy(); st=ins.copy()
    for r in plates: cv2.rectangle(ins,px(r[0],r[1]),px(r[2],r[3]),255,-1)
    for r in BLD[b].get('wells',{}).get(str(f),[]): cv2.rectangle(ins,px(r[0],r[1]),px(r[0]+r[2],r[1]+r[3]),0,-1)
    for l in L: cv2.line(bar,px(l[0],l[1]),px(l[2],l[3]),255,1)
    for r in p['S']: cv2.rectangle(st,px(r[0],r[1]),px(r[2],r[3]),255,-1)
    for r in p['lift']+p['stair']: cv2.rectangle(st,px(r[0],r[1]),px(r[2],r[3]),255,-1)
    seal=bar.copy()
    for l in p['door']: cv2.line(seal,px(l[0],l[1]),px(l[2],l[3]),255,1)
    for l in L:   # อุดช่องประตูชั่วคราว: ยืดปลายผนังไม่เกิน 2.3 ม. ถ้าชนผนังอื่น
        hor=l[1]==l[3]
        for end,sg in((0,-1),(2,1)):
            a=px(l[end],l[end+1]); hit=None
            for k in range(3,24):
                q=(a[0]+sg*k,a[1]) if hor else (a[0],a[1]+sg*k)
                if not(0<=q[0]<W and 0<=q[1]<H): break
                t=bar[max(0,q[1]-3):q[1]+4,q[0]] if hor else bar[q[1],max(0,q[0]-3):q[0]+4]   # แผงประตูเลื่อนเยื้องแนวได้เล็กน้อย
                if t.any() or st[q[1],q[0]]: hit=q; break
            if hit: cv2.line(seal,a,hit,255,1)
    free=((ins>0)&(seal==0)&(st==0)).astype(np.uint8)
    # ช่องที่แคบกว่า 1.3 ม. ถือเป็นประตู: หาแกนกลางของแต่ละพื้นที่ก่อน แล้วขยายกลับจนชนกัน
    core=cv2.erode(cv2.copyMakeBorder(free,1,1,1,1,cv2.BORDER_CONSTANT,value=0),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)),borderValue=0)[1:-1,1:-1]
    n,lab=cv2.connectedComponents(core,connectivity=4); lab=lab.astype(np.int32)
    for _ in range(12):
        g=cv2.dilate(lab.astype(np.float32),np.array([[0,1,0],[1,1,1],[0,1,0]],np.uint8)).astype(np.int32); lab=np.where((lab==0)&(free>0),g,lab)
    m,l2=cv2.connectedComponents(((free>0)&(lab==0)).astype(np.uint8),connectivity=4); lab=np.where(l2>0,l2+n,lab); op={}
    for a in ways:
        k=max(1,int(math.hypot(a[2]-a[0],a[3]-a[1])*5))
        for i in range(k+1):
            q=px(a[0]+(a[2]-a[0])*i/k,a[1]+(a[3]-a[1])*i/k)
            if 0<=q[0]<W and 0<=q[1]<H: u=int(lab[q[1],q[0]]); op[u]=op.get(u,0)+1
    for k in p['room']: op.pop(int(lab[px(*k)[::-1]]),None)   # ห้องที่เส้นทางเข้าไปถึงข้างใน
    op={k for k,v in op.items() if k and v>3}; rim=cv2.dilate((ins==0).astype(np.uint8),np.ones((5,5),np.uint8))
    for r in BLD[b].get('wells',{}).get(str(f),[]): cv2.rectangle(rim,px(r[0]-.3,r[1]-.3),px(r[0]+r[2]+.3,r[1]+r[3]+.3),0,-1)
    rooms=[]
    for i in np.unique(lab):
        q=(lab==i)
        if not i or q.sum()<(130 if i not in op else 60): continue
        m=cv2.dilate(q.astype(np.uint8),np.ones((3,3),np.uint8)); c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE); c=max(c,key=cv2.contourArea); per=len(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0][0]); c=cv2.approxPolyDP(c,2.2,True)[:,0,:]
        if len(c)<3: continue
        kind=2 if (q&(rim>0)).sum()/3>.22*per else 0 if i not in op else 1   # 0 ห้อง 1 โถงและทางเดิน 2 ระเบียงหรือชานนอกผนัง
        rooms.append([kind]+[int(v) for z in c for v in(z[0]+round(x0*10),z[1]+round(y0*10))])
    rooms.sort(key=lambda r:-r[0])
    sm=np.zeros((H,W),np.uint8)
    for r in p['S']: cv2.rectangle(sm,px(r[0],r[1]),px(r[2],r[3]),1,-1)
    poly=lambda m:[[int(v) for z in cv2.approxPolyDP(c,1.5,True)[:,0,:] for v in(z[0]+round(x0*10),z[1]+round(y0*10))] for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]]
    def deep(x,y): return all(0<=q[1]<H and 0<=q[0]<W and sm[q[1],q[0]] for q in (px(x+i,y+j) for i in(-.35,.35) for j in(-.35,.35)))
    keep=[]   # ผนังระหว่างพื้นที่เจ้าหน้าที่สองฝั่ง ไม่ต้องวาด
    for l in L:
        i=0 if l[1]==l[3] else 1; n_=max(1,int(round((l[i+2]-l[i])*5))); run=None
        for k in range(n_+1):
            t=l[i]+(l[i+2]-l[i])*k/n_; on=not deep(*((t,l[1]) if not i else (l[0],t)))
            if on and run is None: run=t
            if run is not None and (not on or k==n_):
                if t-run>.5: m=l[:]; m[i],m[i+2]=run,t; keep.append(m)
                run=None
    L=keep; staff=poly(sm); rm={}; at={}; pts=lambda r:np.array(r[1:],np.int32).reshape(-1,1,2)
    for i in sorted(ids):   # ห้องของแต่ละจุดหมาย: ดูว่าหลังประตูเป็นห้องไหน แล้ววางชื่อไว้กลางห้อง
        n=BY[i]; h=head(p,i); x,y=node(p,i)
        if n['type'] in('lift','stairs'):
            R=p['lift' if n['type']=='lift' else 'stair']; R=sorted(R,key=lambda r:math.hypot((r[0]+r[2])/2-x,(r[1]+r[3])/2-y))[:2 if n['type']=='lift' else 1]
            if len(R)>1 and math.hypot(R[0][0]-R[1][0],R[0][1]-R[1][1])>5: R=R[:1]
            if R: at[i]=[round(sum((r[0]+r[2])/2 for r in R)/len(R),1),round(sum((r[1]+r[3])/2 for r in R)/len(R),1)]
            continue
        if n['type']!='poi' or h is None: continue
        q=p['name'].get(i) or next(((x+math.sin(math.radians(h))*k,y-math.cos(math.radians(h))*k) for k in(1.8,2.4,3,3.8,4.6) for r in rooms if r[0]==0 and cv2.pointPolygonTest(pts(r),((x+math.sin(math.radians(h))*k)*10,(y-math.cos(math.radians(h))*k)*10),False)>0),None)
        if q is None: continue
        at[i]=[round(q[0],1),round(q[1],1)]
        for k,r in enumerate(rooms):
            if r[0]==0 and cv2.pointPolygonTest(pts(r),(q[0]*10,q[1]*10),False)>0:
                rm[i]=k
                if i not in p['name']:
                    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[pts(r)-np.array([round(x0*10),round(y0*10)])],1); t=cv2.distanceTransform(m,cv2.DIST_L2,5); yy,xx=np.unravel_index(t.argmax(),t.shape); c=np.array(r[1:]).reshape(-1,2).mean(0)/10; best=np.argwhere(t>t.max()*.92); z=min(best,key=lambda z:abs(z[1]/10+x0-c[0])+abs(z[0]/10+y0-c[1])); at[i]=[round(float(z[1]/10+x0),1),round(float(z[0]/10+y0),1)]
                break
    opn=np.isin(lab,list(op))&(free>0); d=lambda v:int(round(v*10)); flat=lambda R:[[d(r[0]),d(r[1]),d(r[2]-r[0]),d(r[3]-r[1]),*[int(k) for k in r[4:]]] for r in R]
    col=[]
    if b=='SIRI':   # เสาในโถง แนวเสา 6 ม.
        for c in range(9):
            for r in range(9):
                X,Y=71.7+6*c,6.4+6*r; q=px(X,Y); w=opn[q[1]-4:q[1]+5,q[0]-4:q[0]+5]
                if w.size and w.mean()>.8 and all(min(abs(X-a[0])+abs(X-a[2])-abs(a[0]-a[2]),9)/2+min(abs(Y-a[1])+abs(Y-a[3])-abs(a[1]-a[3]),9)/2>.9 for a in ways): col+=[d(X),d(Y)]
    o=dict(w=[d(v) for l in sorted(L) for v in l],g=rooms,s=staff,lf=flat(p['lift']),st=flat(p['stair']))
    if p['seat']: o['seat']=flat(p['seat'])
    if p['desk']: o['desk']=flat(p['desk'])
    if col: o['col']=col
    if p['nudge']: o['n']={k:[round(v,1) for v in q] for k,q in p['nudge'].items()}
    if at: o['at']=at
    if rm: o['rm']=rm
    return o,len(rooms),len(L)
if __name__=='__main__':
    out={}
    for (b,f),p in P.items(): o,r,l=build(b,f,p); out.setdefault(b,{})[str(f)]=o; print(b,f,'ห้อง',r,'ผนัง',l)
    s=json.dumps(out,ensure_ascii=False,separators=(',',':')); open(os.path.join(ROOT,'plans.json'),'w').write(s); print(len(s)//1024,'KB')
