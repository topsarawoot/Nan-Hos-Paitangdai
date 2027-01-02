# ปรับตำแหน่งตามผังบริเวณเข้าสเกล (ผังแม่บท มี.ค. 2569 หน้า 4) และแปลนอาคารที่ผู้ใช้ส่ง 31 ธ.ค. 2569
# เรียกจาก mk.py หลังวางจุดครบ: แก้พิกัด คิดระยะใหม่ แล้วเติมห้องสิริเวชรักษ์ ชั้น 2-5
import re,math
def fit(G):
    N,E,P,n,w,v=[G[k] for k in('N','E','P','n','w','v')]
    has=lambda i:any(q['id']==i for q in N)
    T={}
    def at(ids,x,y,h=None):
        for i in ids.split(): T[i]=(x,y,h)
    # ทางเดินกลาง x=62 ตรงผังอยู่แล้ว ปรับเฉพาะแนวเหนือ-ใต้
    at('N-B N2-LB',62,-10); at('W-X W2-X',-10,-10); at('N-OS N#-OS',62,-16); at('O#-ST',57,-16); at('N-O',62,-20); at('O1-DOOR',55,-20)
    at('N#-O',62,-21.5); at('O#-OR',55,-21.5); at('O4-IN',55,-21.5); at('O#-HD O#-NICU',48,-21.5); at('O#-SNB',43,-21.5); at('O#-J',39,-21.5); at('O1-J',39,-20)
    at('O#-LJ',39,-15.5); at('O#-LIFT',36,-15.5,270); at('O#-IS',42,-15.5,90)
    at('N-Y N#-Y',62,-38); at('Y1-DOOR',70,-38); at('Y#-JS',73,-38); at('Y#-ST',73,-34); at('Y#-J',85,-38); at('Y#-LIFT',85,-42); at('Y1-MED2',91,-38); at('Y#-LR',88,-38); at('Y#-PP',90,-38); at('Y#-EJ',95,-38); at('Y#-ES',95,-42)
    at('N-R N#-R',85,-48); at('P1-DOOR',85,-52); at('P#-LIFT',85,-55); at('P#-J',85,-59); at('P#-SF P#-SM',85,-61.5); at('P#-SJ',72,-59); at('P#-ST',72,-63); at('P#-EJ',95,-59); at('P#-ES',95,-55)
    at('N#-A',114,-48); at('N#-AS',114,-44); at('N#-B',114,-52.5); at('N#-C',137,-52.5)
    at('N-DJ',62,-59); at('N-G N#-W',66,-59); at('N1-W',66,-70); at('D1-H',59,-59); at('D1-PT',56,-59); at('D1-SJ',59,-64); at('D1-ST',61,-64); at('D2-DENT',62,-63); at('D2-ST',62,-66)
    at('N-UR',66,-82.5); at('U2-RT',36,-82.5); at('N-U N#-U',66,-86.5); at('U1-DOOR',62,-86.5); at('U3-J',62,-86.5); at('U#-PH U#-NU',36,-86.5); at('U#-SJ',31,-86.5); at('U#-ST',31,-90); at('U3-PAY',26,-86.5)
    at('N#-N',66,-90.5); at('T#-PRI',74,-90.5); at('T#-LIFT',91,-90.5); at('T#-SJ',95,-90.5); at('T#-ST',95,-94); at('T1-J',98,-90.5); at('T1-DOOR',98,-97)
    at('K-RW',66,-104); at('K-RD',98,-105); at('K-J',127,-114); at('K-GATE',143,-127); at('K-FOR',124,-131,0); at('K-EQ',131,-107)
    at('G-R',107,-59); at('G-M',107,-76); at('G-Y',117,-76); at('G-V',128,-76); at('G-L',107,-81.5); at('G-C',117,-81.5); at('G-W',128,-81.5); at('G-T',107,-97); at('L-LC',117,-84)
    at('V#-LJ',137,-76); at('V#-LIFT',134,-76,270); at('E#-LF',-26.5,40,270); at('E-W',-94,47); at('E-DROP',-79,47); at('E1-ER',-64,47,180); at('V1-PSY',141,-76); at('V#-BJ',137,-81); at('V#-BS',134,-81); at('V#-URO V#-PAL V#-ENT',137,-86); at('V#-JS',137,-60); at('V#-ST',141,-60)
    at('N-VF',128,-52.5); at('V1-DOOR',133,-52.5); at('V1-J',137,-52.5)
    at('N-RV',121,-48); at('N-SJ',121,-57); at('N-SH1',118,-57); at('N-SJ2',121,-31); at('N-SH2',115,-31); at('N-HJ',121,-27.5); at('N-XB',121,-20); at('N-BUD',126,-20); at('N-XJ',121,-16); at('N-HW',121,-12.5); at('N-HC',121,-3); at('S1-RE',121,5); at('S1-EF',121,57); at('O-AMZ',121,78)
    at('J1-T',136,-27.5); at('J1-DOOR',136,-31); at('J1-H',136,-35); at('J1-HW',130,-35); at('J1-WC',130,-40); at('J1-REH',136,-39); at('J1-HE',149,-35); at('J1-PO',149,-39); at('J1-RL',157,-35); at('H1-TB',167,-35)
    at('H1-DOOR',137,-12.5); at('H2-DOOR',127,-3); at('H2-SJ',131,-3); at('H2-CATH',147,-3)
    # อายุรกรรม 7 ชั้น: แปลน A-05 หมุน 180 องศา โถงลิฟต์อยู่ฝั่งตะวันออก ลิฟต์ 2 ตัวหันหน้าเข้าโถง
    at('I#-DOOR',-12.5,-30); at('I#-J',-15.5,-30); at('I#-LIFT',-18.5,-30,270); at('I#-ST',-15.5,-22.5,180); at('I2-SM',-19.5,-25.4)
    # ทางเชื่อมชั้น 2-3 เข้าสิริเวชรักษ์
    at('N2-SC N3-SC S2-ND S3-ND',None,14.5); at('S2-NJ',72,14.5)
    for q in N:
        if q.get('x') is None: continue
        k=q['id']; t=T.get(k) or T.get(re.sub(r'^([A-Z]+)\d-',r'\1#-',k))
        if t:
            if t[0] is not None: q['x']=t[0]
            if t[1] is not None: q['y']=t[1]
            if t[2] is not None: q['door_heading']=t[2]
    P('S1-REC')['door_heading']=90; P('S1-REC')['sign_heading']=90
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    # ชั้น 1 หน้าวันน่าน: ทางเดินตะวันออกเลี้ยวเข้าประตู ไม่ได้ตรงกับทางเชื่อม 5 ชั้น
    n('N-RV2','N',1,'junction',(121,-53),'ทางเข้าวันน่าน','ทางเข้าวันน่าน','Way into Wan Nan','Way into Wan Nan'); P('N-RV2')['y']=-52.5
    cut(('N-RV','N-VF'),('N-RV','N-SJ')); w('N-RV','N-RV2','N-VF'); w('N-RV2','N-SJ')
    # อายุรกรรม: ประตูหอผู้ป่วยอยู่ผนังเดียวกับลิฟต์ เยื้องไปทางบันได
    cut(('I2-J','I2-SM'))
    for f in range(1,8):
        cut((f'I{f}-J',f'I{f}-ST')); n(f'I{f}-WJ','IM',f,'junction',(-15.5,-25.4),f'หน้าหอผู้ป่วย อายุรกรรม ชั้น {f}','หน้าหอผู้ป่วย','By the ward door','By the ward door'); q=P(f'I{f}-WJ'); q['x'],q['y']=-15.5,-25.4
        w(f'I{f}-J',f'I{f}-WJ',f'I{f}-ST')
        if f!=2:
            u=next(q for q in N if q.get('at')==f'I{f}-LIFT'); put(G,u['id'],'IM',f,(-19.5,-25.4),270); w(f'I{f}-WJ',u['id'])
    w('I2-WJ','I2-SM')
    for f in(2,3,4): P(f'T{f}-PRI')['short_th']='ห้องพิเศษ'
    for f in(1,2,3,4): P(f'V{f}-BS')['short_th']='บันไดหลังลิฟต์'
    for i,t in(('I1-ICU','ICU อายุรกรรม'),('I3-F','อายุรกรรมหญิง'),('I4-M','อายุรกรรมชาย ชั้น 4'),('I5-M','อายุรกรรมชาย ชั้น 5'),('I6-P','พิเศษอายุรกรรม ชั้น 6'),('I7-P','พิเศษอายุรกรรม ชั้น 7')): P(i)['short_th']=t
    siri(G); er(G); wan(G); nut(G); front(G); nan(G); pics(G); inside(G); upper(G); shop(G)
    for e in E:
        if e['kind']!='walk': continue
        p,q=P(e['from']),P(e['to']); dx,dy=q['x']-p['x'],q['y']-p['y']; e['distance_m']=round(math.hypot(dx,dy),1); e['heading_deg']=round(math.degrees(math.atan2(dx,-dy)))%360
    bad=[(e['id'],) for e in E if e['kind']=='walk' and min(abs(P(e['from'])['x']-P(e['to'])['x']),abs(P(e['from'])['y']-P(e['to'])['y']))>.2]
    print('เอียง',bad)
def put(G,id,b,f,xy,h,**k):   # ห้องที่เคยรู้แค่ชั้น ตอนนี้มีตำแหน่งจริง
    q=G['P'](id); G['mk'][0]+=1
    for a in('at','note_th','note_en','up'): q.pop(a,None)
    q.update(floor=f,building=b,type='poi',x=xy[0],y=xy[1],door_heading=h,qr=True,sign_heading=h,checkpoint_img=None,mark=G['mk'][0],**k)
def siri(G):
    N,E,P,n,w,v=[G[k] for k in('N','E','P','n','w','v')]; S='SIRI'; OLD=G['OLD']
    def J(i,f,x,y,th,en): n(i,S,f,'junction',(x,y),th,th,en,en); q=P(i); q['x'],q['y']=x,y
    def R(i,f,x,y,h,th,en,ic,say,sth=None,sen=None,**k): n(i,S,f,'poi',(x,y),f'{th}',sth or th,en,sen or en,h,h,icon=ic,say=say,**k)
    WC=['ห้องน้ำ','ห้องสุขา','สุขา','ส้วม','เข้าห้องน้ำ','toilet','restroom']
    # บันไดฝั่งตะวันออก (ST-2 ในแปลนทุกชั้น)
    # ชั้น 2-5 ประตูบันไดอยู่ผนังฝั่งตะวันตก เข้าจากโถง (แปลน และผู้ใช้ยืนยัน 1 ม.ค. 2570 12.03 น.)
    for f in range(1,6):
        n(f'S{f}-ES',S,f,'stairs',(118,33) if f==1 else (116,29),f'บันไดฝั่งตะวันออก สิริเวชรักษ์ ชั้น {f}','บันไดฝั่งตะวันออก',f'East stairs, Siriwetcharak Building, Floor {f}','the east stairs',*((0,0) if f==1 else (90,90)))
        if f>1: J(f'S{f}-EJ',f,112,29,f'หน้าบันไดฝั่งตะวันออก ชั้น {f}','By the east stairs'); P(f'S{f}-EJ')['short_th']='หน้าบันไดฝั่งตะวันออก'; f<5 and w(f'S{f}-EJ',f'S{f}-ES')
    w('S1-JG','S1-ES'); v('stairs',*[f'S{f}-ES' for f in range(1,6)]); P('S1-ES').update(when=OLD('opd'),shut_only=True)
    for e in E:
        if 'S1-ES' in(e['from'],e['to']): e['shut']=[['opd','back']]   # ชั้น 1 ปิดปรับปรุง บันไดนี้ลงมาไม่ได้
    # ---------- ชั้น 2 (แปลนเดิม ป้ายชื่อห้องสีน้ำเงิน)
    J('S2-A1',2,81,29,'โถงชั้น 2 ฝั่งลิฟต์','Floor 2 hall, lift side'); J('S2-A2',2,88,29,'โถงชั้น 2 หน้าคลินิกตา','Floor 2 hall, by the Eye Clinic'); J('S2-A3',2,94,29,'โถงชั้น 2 ทางไปห้องน้ำ','Floor 2 hall, way to the toilets'); J('S2-A4',2,110,29,'โถงชั้น 2 หน้าหู คอ จมูก','Floor 2 hall, by the ENT Clinic'); J('S2-A5',2,112,29,'โถงชั้น 2 ฝั่งตะวันออก','Floor 2 hall, east side')
    J('S2-B1',2,81,44,'โถงชั้น 2 ฝั่งหน้าตึก','Floor 2 hall, front side'); J('S2-B2',2,112,44,'มุมโถงชั้น 2','Floor 2 hall corner'); J('S2-A0',2,81,18,'หน้าห้องยา ชั้น 2','By the Floor 2 pharmacy')
    put(G,'S2-PHARM',S,2,(79,18),270); put(G,'S2-FIN',S,2,(81,16),0); put(G,'S2-EYE',S,2,(88,14),0); put(G,'S2-ENT',S,2,(110,20),0); put(G,'S2-OBG',S,2,(112,38),90); put(G,'S2-PED',S,2,(96,44),180); put(G,'S2-SSO',S,2,(81,53),180)
    for a,b in(('SMCEYE','EYE'),('SMCENT','ENT'),('SMCOBG','OBG'),('SMCPED','PED')): P('S2-'+a)['at']='S2-'+b
    R('S2-WC',2,94,11,90,'ห้องน้ำ สิริเวชรักษ์ ชั้น 2','Toilets, Siriwetcharak, Floor 2','wc',WC,'ห้องน้ำ','Toilets',svc='WC')
    w('S2-HUB','S2-A1','S2-A0','S2-FIN'); w('S2-A0','S2-PHARM'); w('S2-A1','S2-A2','S2-A3','S2-A4','S2-EJ','S2-OBG','S2-B2'); w('S2-A2','S2-EYE'); w('S2-A3','S2-WC'); w('S2-A4','S2-ENT'); w('S2-HUB','S2-B1','S2-SSO'); w('S2-B1','S2-PED','S2-B2')
    # ---------- ชั้น 3: ออกประตูข้างลิฟต์ไประเบียง แล้วเข้าทางเชื่อม (แปลนตรงกับที่ผู้ใช้บอกทาง)
    E[:]=[e for e in E if not {'S3-NJ','S3-OPDS'}&{e['from'],e['to']}]
    q=P('S3-OPDS'); q.update(type='junction',x=81,y=26); [q.pop(k,None) for k in('hub','icon','door_heading','qr','sign_heading')]
    P('S3-NJ').update(x=74,y=14.5,name_th='ระเบียงหลังลิฟต์ ชั้น 3',short_th='ระเบียงหลังลิฟต์',name_en='Terrace behind the lifts, Floor 3',short_en='Terrace')
    J('S3-NK',3,74,26,'ประตูข้างลิฟต์ ชั้น 3','Door beside the lifts, Floor 3'); J('S3-A2',3,97,26,'โถงชั้น 3 หน้า OPD ศัลยกรรม','Floor 3 hall, by the Surgery Clinic'); J('S3-A3',3,112,26,'โถงชั้น 3 ฝั่งตะวันออก','Floor 3 hall, east side')
    put(G,'S3-SUR',S,3,(97,17),0); P('S3-SMC')['at']='S3-SUR'
    # ผู้ใช้ยืนยัน 31 ธ.ค. 2569 09.24 น.: ศัลย์ทุกคลินิกและสลายนิ่วอยู่คลินิกศัลยกรรม 3, ศัลย์กระดูกอยู่ห้องเทคนิคการแพทย์เดิม ตรงข้าม OPD ศัลย์ (แก้ 09.44 น.)
    P('S3-SUR').update(name_th='คลินิกศัลยกรรม 3',short_th='ศัลยกรรม 3',name_en='Surgery Clinic 3',short_en='Surgery Clinic 3')
    for i in('URO','ESWL','STONE'): q=P('S3-'+i); q['at']='S3-SUR'; q.pop('note_th',None); q.pop('note_en',None); q.update(room_th='อยู่ในคลินิกศัลยกรรม 3',room_en='Inside Surgery Clinic 3.')
    put(G,'S3-ORT',S,3,(81,44),180); P('S3-ORT')['say']=[*P('S3-ORT')['say'],'ศัลย์กระดูก','ศัลยกรรมกระดูก','ศัลยกรรมกระดูกและข้อ']; P('S3-OPDS').update(name_th='โถงชั้น 3 ฝั่งลิฟต์',short_th='โถงฝั่งลิฟต์',name_en='Floor 3 hall, lift side',short_en='Hall, lift side'); P('S3-A2').update(short_th='กลางโถงชั้น 3',short_en='Middle of the Floor 3 hall')
    R('S3-WC',3,112,21,90,'ห้องน้ำ สิริเวชรักษ์ ชั้น 3','Toilets, Siriwetcharak, Floor 3','wc',WC,'ห้องน้ำ','Toilets',svc='WC')
    w('S3-ND','S3-NJ','S3-NK','S3-OPDS','S3-HUB'); w('S3-OPDS','S3-A2','S3-A3','S3-EJ'); w('S3-A2','S3-SUR'); w('S3-HUB','S3-ORT'); w('S3-A3','S3-WC')
    # ---------- ชั้น 4 สำนักงาน
    # ทั้งชั้นใช้ชื่อเดียว ไม่แยกห้อง (ผู้ใช้สั่ง 31 ธ.ค. 2569 09.24 น.)
    N[:]=[q for q in N if q['id']!='S4-MT4']; J('S4-A9',4,112,28,'โถงชั้น 4 ฝั่งตะวันออก','Floor 4 hall, east side')
    put(G,'S4-ADM',S,4,(81,29),0); P('S4-ADM').update(name_th='สำนักงานผู้บริหาร',short_th='สำนักงานผู้บริหาร',name_en='Executive Office',short_en='Executive Office',say=['ผู้บริหาร','ผู้อำนวยการ','ผอ','อำนวยการ','บริหาร','นางพญาเสือโคร่ง','executive','director'])
    R('S4-WC',4,112,22,90,'ห้องน้ำ สิริเวชรักษ์ ชั้น 4','Toilets, Siriwetcharak, Floor 4','wc',WC,'ห้องน้ำ','Toilets',svc='WC')
    w('S4-HUB','S4-ADM','S4-EJ','S4-WC')
    # ---------- ชั้น 5 ห้องประชุม และที่ตั้งคลินิกชั่วคราว
    J('S5-A1',5,81,29,'โถงชั้น 5 ฝั่งลิฟต์','Floor 5 hall, lift side'); J('S5-A3',5,100,29,'กลางโถงชั้น 5','Middle of the Floor 5 hall'); J('S5-A9',5,112,28,'โถงชั้น 5 ฝั่งตะวันออก','Floor 5 hall, east side'); J('S5-C1',5,100,34,'หน้าห้องประชุมเล็ก ชั้น 5','By the small meeting rooms'); J('S5-B1',5,81,44,'โถงชั้น 5 ฝั่งหน้าตึก','Floor 5 hall, front side'); J('S5-A8',5,115,29,'ทางไปห้องน้ำ ชั้น 5','Way to the toilets')
    MR=['ห้องประชุม','ประชุม','meeting']
    put(G,'S5-PED',S,5,(87,29),0); put(G,'S5-MT5',S,5,(96,29),0); P('S5-MT5').update(name_th='ห้องประชุมพุทธมนต์โชติคุณ',short_th='พุทธมนต์โชติคุณ',name_en='Phutthamon Chotikhun Hall',short_en='Phutthamon Hall',say=['ห้องพระครู','พุทธมนต์','ห้องประชุมใหญ่',*MR]); put(G,'S5-MED',S,5,(105,29),0)
    R('S5-SDK',5,104,34,180,'ห้องประชุมเสี้ยวดอกขาว','Siao Dok Khao Room','desk',['เสี้ยวดอกขาว',*MR],when=OLD('women')); R('S5-CPK',5,110,34,180,'ห้องประชุมชมพูภูคา','Chomphu Phu Kha Room','desk',['ชมพูภูคา',*MR],when=OLD('opd')); R('S5-PF',5,89,44,180,'ห้องภูฟ้า','Phu Fa Room','desk',['ภูฟ้า',*MR],when=OLD('opd'))
    put(G,'S5-HED',S,5,(81,47),180); R('S5-WC',5,115,20,90,'ห้องน้ำ สิริเวชรักษ์ ชั้น 5','Toilets, Siriwetcharak, Floor 5','wc',WC,'ห้องน้ำ','Toilets',svc='WC')
    for a,b in(('GP','PF'),('PHARM','CPK'),('OBG','SDK')): q=P('S5-'+a); q['at']='S5-'+b; q.pop('note_th',None); q.pop('note_en',None)
    w('S5-HUB','S5-A1','S5-PED','S5-MT5','S5-A3','S5-MED','S5-EJ','S5-A8','S5-WC'); w('S5-A8','S5-ES'); N[:]=[q for q in N if q['id'] not in('S2-A5','S4-A9','S5-A9')]; w('S5-A3','S5-C1','S5-SDK','S5-CPK'); w('S5-HUB','S5-B1','S5-HED'); w('S5-B1','S5-PF')
    for f in(2,3,4,5): P(f'S{f}-HUB').update(short_th=f'หน้าลิฟต์',short_en='Lift lobby')
    for f in(2,3,4): q=P(f'S{f}-HUB'); q['type']='junction'; [q.pop(k,None) for k in('hub','lobby','icon','door_heading')]
    for i,t,e in(('S5-SDK','เสี้ยวดอกขาว','Siao Dok Khao'),('S5-CPK','ชมพูภูคา','Chomphu Phu Kha'),('S2-OBG','สูติ-นรีเวช','Women Clinic'),('S2-FIN','การเงิน','Cashier'),('S2-PHARM','ห้องยา','Pharmacy'),('S2-ENT','หู คอ จมูก','ENT')): P(i).update(short_th=t,short_en=e)
    for i,l in {'S2-FIN':(-2.6,.9,'end'),'S2-WC':(2.8,.9,'start'),'S2-PHARM':(0,4.6),'S2-OBG':(0,-2.9),'S3-WC':(0,-2.9),'S4-WC':(2.8,.9,'start'),'S5-WC':(-2.6,.9,'end'),'S5-HED':(-2.6,.9,'end'),'S5-HUB':(2.6,-1.4,'start')}.items(): P(i)['lab']=list(l)
    for f in range(1,6): P(f'S{f}-ES').update(short_th='บันได 2',short_en='Stairs 2',name_th=f'บันได 2 ฝั่งตะวันออก สิริเวชรักษ์ ชั้น {f}',name_en=f'Stairs 2, east side, Siriwetcharak Building, Floor {f}')
def nut(G):   # โภชนาการไปอายุรกรรม 7 ชั้น และทางลัดใต้ตึกผ่าตัด (รูปหน้างาน 31 ธ.ค. 2569 12.04-12.06 น. แนวตามผังบริเวณ)
    N,E,P,n,w=[G[k] for k in('N','E','P','n','w')]
    def to(i,x,y,h=None): q=P(i); q['x'],q['y']=x,y; h is None or q.update(door_heading=h)
    def J(i,b,x,y,th,sth,en,sen): n(i,b,1,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    Y=-83.2; X=-.7   # ระเบียงด้านใต้ของตึกโภชนาการ และทางเชื่อมข้างตึกผ่าตัด
    to('N-UR',66,-80); to('U2-RT',36,-80); J('N-UC','N',66,Y,'ปากทางเดินใต้ตึกโภชนาการ','ทางเดินใต้ตึกโภชนาการ','Start of the walkway under Nutrition','Under Nutrition')
    to('U1-DOOR',62,Y); to('U1-SJ',31,Y); to('U1-ST',31,-87); cut(('N-U','U1-DOOR'),('N-UR','N-U')); w('N-UR','N-UC','N-U'); w('N-UC','U1-DOOR')
    J('U1-W','NUT',X,Y,'สุดทางเดินใต้ตึกโภชนาการ','สุดทางเดินโภชนาการ','End of the walkway under Nutrition','End of the walkway')
    J('W-PR','W',X,-44,'เชิงทางลาดอาคารอายุรกรรม','เชิงทางลาดอายุรกรรม','Foot of the Internal Medicine ramp','Foot of the ramp'); J('W-PW','W',X,-37,'ทางเดินข้างตึกผ่าตัด หน้าอายุรกรรม','ข้างตึกผ่าตัด','Walkway beside the Operating Theatre Building','Beside the Operating Theatre')
    J('W-PO','W',X,-20,'ทางเข้าโถงใต้ตึกผ่าตัด ฝั่งอายุรกรรม','ทางเข้าใต้ตึกผ่าตัด','Way under the Operating Theatre Building','Way under the building'); J('O1-W','OR',5.5,-20,'โถงใต้ตึกผ่าตัด ฝั่งอายุรกรรม','โถงใต้ตึกผ่าตัด','Ground hall, Internal Medicine side','Ground hall, west')
    J('W-NB','W',-10,-37,'ลานหน้าอาคารอายุรกรรม','ลานหน้าอายุรกรรม','Forecourt, Internal Medicine','Forecourt'); J('I1-FS','IM',-15.5,-37,'ชานหน้าประตูอาคารอายุรกรรม','ชานหน้าประตู','Landing, Internal Medicine front door','Front landing')
    J('I1-RT','IM',-20.5,-44,'หัวทางลาดอาคารอายุรกรรม','หัวทางลาด','Top of the Internal Medicine ramp','Top of the ramp'); J('I1-RL','IM',-20.5,-37,'ปลายทางลาดหน้าอาคารอายุรกรรม','ปลายทางลาด','End of the ramp','End of the ramp')
    n('I1-MAIN','IM',1,'entry',(-15.5,-34),'ประตูหน้าอาคารอายุรกรรม','ประตูหน้า','Internal Medicine Front Door','Front Door',180,view=180,icon='door',say=['หน้าตึกอายุรกรรม','อายุรกรรม 7 ชั้น','ตึก 7 ชั้น'],room_th='มีทางลาดสำหรับรถเข็น อยู่ข้างบันได',room_en='There is a wheelchair ramp beside the steps.'); to('I1-MAIN',-15.5,-34)
    # ผู้ใช้แจ้งว่าทางนี้เปลี่ยว ไม่แนะนำถ้าไม่จำเป็น: cost_m สูง = ใช้เมื่อไม่มีทางอื่น และไม่เสนอเป็นทางเลือก
    w('U1-SJ','U1-W','W-PR',cost_m=100,quiet=True); w('W-PR','W-PW','W-PO'); w('W-PO','O1-W','O1-J'); [e.update(wheel_extra=30) for e in E[-2:]]   # รถเข็นผ่านได้ แต่เดินดีกว่า (ผู้ใช้ยืนยัน 31 ธ.ค. 2569 12.34 น.)
    w('W-PW','W-NB'); w('W-NB','I1-FS',step=8); w('W-NB','W-N',step=7); w('W-PR','I1-RT','I1-RL','I1-FS','I1-MAIN','I1-J')
def wan(G):   # วันน่าน สวนกลาง และศูนย์การเรียนรู้ (เส้นที่ผู้ใช้วาดบนแผนที่ 3 มิติ และรูปหน้างาน 31 ธ.ค. 2569 11.27-12.02 น. แปลงเส้นกลับเป็นพิกัดคลาดไม่เกิน 0.1 ม. ที่มุมตึก)
    N,E,P,n,w=[G[k] for k in('N','E','P','n','w')]
    def to(i,x,y,h=None): q=P(i); q['x'],q['y']=x,y; h is None or q.update(door_heading=h)
    def J(i,b,f,x,y,th,sth,en,sen): n(i,b,f,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    X=133.8   # ทางเดินยาวชิดผนังตะวันตก ตรงกับทางเชื่อม 5 ชั้นในผังบริเวณ ลิฟต์และบันไดหลังยื่นออกไปทางสวน
    for f in range(1,6):
        to(f'V{f}-LJ',X,-72); to(f'V{f}-LIFT',130.2,-75,0); cut((f'V{f}-LJ',f'V{f}-LIFT'))   # ประตูลิฟต์หันเข้าโถงด้านใต้ (รูปชั้น 1) ปล่องเดียวกันทุกชั้น
        P(f'V{f}-LJ').update(name_th=f'โถงลิฟต์วันน่าน ชั้น {f}',short_th='โถงลิฟต์วันน่าน',name_en='Wan Nan lift hall',short_en='Lift hall')
        J(f'V{f}-HJ','WAN',f,130.2,-72,f'หน้าลิฟต์วันน่าน ชั้น {f}','หน้าลิฟต์วันน่าน','By the Wan Nan lift','By the lift'); w(f'V{f}-LJ',f'V{f}-HJ',f'V{f}-LIFT')
        if f<5: to(f'V{f}-JS',X,-61); to(f'V{f}-ST',137,-61,90); to(f'V{f}-BJ',X,-84.5); to(f'V{f}-BS',131,-84.5,270)
        if 1<f<5: to(f'N{f}-C',X,-52.5); to({2:'V2-PAL',3:'V3-URO',4:'V4-ENT'}[f],X,-89)
    to('V1-J',X,-52.5); to('V1-DOOR',X,-57,0); to('V1-PSY',137,-72,90); cut(('N-VF','V1-DOOR'),('V1-DOOR','V1-J'),('V1-J','V1-JS')); w('N-VF','V1-J','V1-DOOR','V1-JS')
    # ห้องน้ำญาติ: ข้างบันไดหน้า ตรงทางเลี้ยว ตรงข้ามร้านสวัสดิการสุดทางเดิน (ผู้ใช้ชี้จุดในรูป 31 ธ.ค. 2569 12.37 น.) ป้ายลูกศรที่เสาชี้ไปทางนี้
    J('V1-WJ','N',1,X,-55,'ทางแยกไปห้องน้ำ หน้าวันน่าน','แยกห้องน้ำ','Turn for the toilets by Wan Nan','Toilet turn'); cut(('V1-J','V1-DOOR')); w('V1-J','V1-WJ','V1-DOOR')
    n('N-WC2','N',1,'poi',(137.5,-55),'ห้องน้ำ หน้าตึกวันน่าน','ห้องน้ำ วันน่าน','Toilets by Wan Nan','Wan Nan toilets',90,90,icon='wc',svc='WC',say=['ห้องน้ำ','ห้องสุขา','สุขา','ส้วม','เข้าห้องน้ำ','toilet','restroom'],room_th='ข้างบันไดหน้าวันน่าน ห้องน้ำ 2 ห้องที่ผนังตรงข้ามเป็นของเจ้าหน้าที่',room_en='Beside the front stairs. The two toilets on the facing wall are for staff only.'); to('N-WC2',137.5,-55); w('V1-WJ','N-WC2')
    P('V1-PSY').update(room_th='อยู่ตรงข้ามโถงลิฟต์วันน่าน มองหาป้าย "ประตูที่ 4"',room_en='Facing the Wan Nan lift hall. Look for the sign "Door 4" in Thai.')
    # ทางเดินเลียบวันน่าน ทางตัดสวน และทางเข้าโถงลิฟต์
    Y=125.6; to('N-VF',Y,-52.5); to('G-V',Y,-72); to('G-W',Y,-81.5); to('G-M',107,-67.5); to('G-Y',117,-67.5); J('G-P','N',1,Y,-67.5,'แยกทางตัดสวน หน้าวันน่าน','แยกทางตัดสวน','Garden path turn by Wan Nan','Garden path turn')
    P('G-V').update(name_th='หน้าโถงลิฟต์วันน่าน ฝั่งสวน',short_th='หน้าโถงลิฟต์วันน่าน',name_en='Outside the Wan Nan lift hall, garden side',short_en='Outside the lift hall')
    cut(('G-V','V1-LIFT'),('N-VF','G-V'),('G-Y','G-V')); w('G-Y','G-P','G-V','V1-HJ'); w('N-VF','G-P'); E[-1]['wheelchair_ok']=False   # ผู้ใช้ยืนยัน 31 ธ.ค. 2569: รถเข็นจากลานไปทางเข้าหลักไม่ได้
    # ศูนย์การเรียนรู้: ประตูอยู่ด้านถนนหลัง (ผู้ใช้วงไว้) ทางเลียบตึกฝั่งวันน่านทะลุถนนหลังได้ (ผู้ใช้ยืนยัน 31 ธ.ค. 2569 12.34 น.)
    to('L-LC',116,-106.3,180); cut(('G-C','L-LC'),('K-RD','K-J')); y=-105-9*18/29
    J('G-N','N',1,116,-109,'หน้าประตูศูนย์การเรียนรู้','หน้าศูนย์การเรียนรู้','Outside the Learning Center door','Outside the Learning Center'); J('G-E','N',1,Y,-109,'ข้างป้อมยาม ทางเข้าไปวันน่าน','ข้างป้อมยาม','By the guard booth, way to Wan Nan','By the guard booth')
    J('K-LC','K',1,116,round(y,2),'ถนนหน้าศูนย์การเรียนรู้','ถนนหน้าศูนย์ฯ','Road by the Learning Center','Road by the Learning Center'); w('K-RD','K-LC',outdoor=True,diag=1); w('K-LC','K-J',outdoor=True,diag=1); w('K-LC','G-N','L-LC'); w('G-W','G-E'); w('G-E','K-J',outdoor=True,diag=1)
    # หน้าตึกมีกระถางต้นไม้กั้น เข้าทางลาดจากถนน ศูนย์ยืมอุปกรณ์อยู่ระเบียงหน้าตึกเดียวกัน (รูปหน้างาน 31 ธ.ค. 2569 12.19 น.)
    P('L-LC').update(room_th='ขึ้นทางลาดจากถนนหลัง ข้างป้ายศูนย์ยืมอุปกรณ์',room_en='Go up the ramp from the rear road, beside the Equipment Lending sign.')
    cut(('K-J','K-EQ')); P('K-EQ').update(building='LEA',room_th='ป้ายสีน้ำเงินอยู่ข้างทางลาดหน้าศูนย์การเรียนรู้ ถ้าไม่พบ ถามป้อมยามข้างตึก',room_en='The blue sign is beside the Learning Center ramp. If you cannot find it, ask at the guard booth next to it.'); [P('K-EQ').pop(k,None) for k in('note_th','note_en')]; to('K-EQ',119.5,-106.3,90); w('L-LC','K-EQ')
    # ร้านสวัสดิการหันหน้ามาตามแนวทางเดิน สุดทางด้านตะวันตก (รูปจากหน้าทางเข้าวันน่าน)
    to('N-SH1',118,-52.5,270); cut(('N-RV2','N-SJ'),('N-SJ','N-SH1')); N[:]=[q for q in N if q['id']!='N-SJ']; w('N-RV2','N-SH1')
def front(G):   # หน้าสิริเวชรักษ์และอาคารรังสี (รูปหน้างาน 31 ธ.ค. 2569 12.22-12.24 น. ตำแหน่งตามแปลนชั้น 1: แนว I y=54.4 ขอบโถงจอดรถ แนว J y=62.4)
    N,E,P,n,w=[G[k] for k in('N','E','P','n','w')]; S='SIRI'
    def to(i,x,y,h=None): q=P(i); q['x'],q['y']=x,y; h is None or q.update(door_heading=h,sign_heading=h)
    def J(i,b,x,y,th,sth,en,sen): n(i,b,1,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    def R(i,b,x,y,h,th,sth,en,sen,ic,say,**k): n(i,b,1,'poi',(x,y),th,sth,en,sen,h,h,icon=ic,say=say,**k); to(i,x,y)
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    for i in('S1-FW','R1-EX','N-V','N-RW'): P(i)['x']=70   # ระเบียงข้างตึกกว้าง 3 ม. แกนกลาง x=70.2
    # พื้นที่นอกตึก: ถนนหน้า รพ. ต่ำกว่าโถงหน้าตึกเกือบ 1 ม. ขึ้นได้ทางบันไดกลาง หรือทางลาดมีหลังคาฝั่งอาคารรังสี
    cut(('S1-KIOSK','S1-OUT'),('S1-OUT','S1-RP'),('S1-RP','O-J'),('S1-DROP','S1-RP'),('S1-FW','S1-DROP'),('S1-DROP','S1-KIOSK'),('O-J','R1-OUT'),('S1-ENTRY','S1-KIOSK'),('S1-KIOSK','S1-FX'),('S1-INFO','S1-XA'),('S1-SCR','S1-INFO'),('S1-XA','S1-ENTRY'))
    to('O-J',67,70); to('S1-OUT',83,70); to('S1-DROP',78,70,0); to('S1-RP',78,64)
    P('S1-OUT').update(building='O',name_th='เชิงบันไดหน้าสิริเวชรักษ์',short_th='เชิงบันไดหน้าตึก',name_en='Foot of the front steps, Siriwetcharak',short_en='Foot of the front steps')
    P('S1-RP').update(name_th='เชิงทางลาดหน้าสิริเวชรักษ์',short_th='เชิงทางลาดหน้าตึก',name_en='Foot of the Siriwetcharak ramp',short_en='Foot of the ramp')
    P('S1-DROP').update(building='O',name_th='จุดรับส่งผู้ป่วยรถเข็น',short_th='จุดรับส่งหน้าตึก',name_en='Wheelchair Drop-off',short_en='Drop-off',note_th='หน้าสิริเวชรักษ์ ข้างทางลาด',note_en='front of Siriwetcharak, by the ramp',room_th='มาเจาะเลือด ให้จอดส่งผู้ป่วยที่นี่',room_en='For a blood draw, drop the patient off here.'); P('S1-DROP')['say']+=['จอดรถส่ง','ส่งผู้ป่วยรถเข็น']
    J('S1-RT','O',70,64,'หัวเลี้ยวทางลาดหน้าสิริเวชรักษ์','หัวเลี้ยวทางลาด','Turn on the Siriwetcharak ramp','Turn on the ramp')
    J('S1-OS',S,83,57,'หัวบันไดหน้าสิริเวชรักษ์','หัวบันไดหน้าตึก','Top of the front steps, Siriwetcharak','Top of the front steps')
    w('O-RF','O-J','S1-DROP','S1-OUT',outdoor=True); w('S1-DROP','S1-RP',outdoor=True); w('S1-RP','S1-RT','S1-FW'); w('S1-OUT','S1-OS',step=5)
    # ถนนระหว่างอาคารรังสีกับสิริเวชรักษ์ เดินทะลุไปทางเดินด้านหลังได้ (ผู้ใช้ยืนยัน 31 ธ.ค. 2569 13.39 น. บันไดหน้าตึก 5 ขั้นด้วย) เป็นถนนรถวิ่ง รถเข็นจึงให้ใช้ทางลาดมีหลังคาแทน
    J('O-LN','O',59,70,'ปากถนนระหว่างอาคารรังสีกับสิริเวชรักษ์','ปากถนนระหว่างตึก','Start of the driveway between Radiology and Siriwetcharak','Start of the driveway'); J('N-LN','N',59,33,'ถนนข้างอาคารรังสี','ถนนข้างอาคารรังสี','Driveway beside Radiology','Driveway beside Radiology')
    cut(('O-RF','O-J'),('R1-E','N-D')); w('O-RF','O-LN','O-J',outdoor=True); w('R1-E','N-LN','N-D',outdoor=True); w('O-LN','N-LN',outdoor=True)
    next(e for e in E if e['id']=='O-LN__N-LN').update(wheelchair_ok=False,extra=25)   # extra = มีรถวิ่ง ให้เป็นทางเลือกที่ 2 ถ้าทางในร่มไกลกว่าไม่มาก
    # บุญยงค์บริรักษ์ ทางเข้าหลักทางเดียว ใต้ซุ้มไม้ (ผู้ใช้ชี้ในภาพ 31 ธ.ค. 2569 14.19 น.)
    cut(('E-BY','B1-DOOR'),('E-BY','W-RD')); P('E-BY')['x']=-34.5; P('B1-DOOR').update(building='BYB',x=-34.5,y=-3,room_th='ทางเข้าหลักอยู่ใต้ซุ้มไม้ ข้างศาลา',room_en='The main entrance is under the wooden pergola, beside the pavilion.'); [P('B1-DOOR').pop(k,None) for k in('note_th','note_en')]
    n('B1-S','BYB',1,'entry',(-34.5,3),'ทางเข้าบุญยงค์บริรักษ์ ใต้ซุ้มไม้','ทางเข้าใต้ซุ้มไม้','Boonyong Borirak entrance, under the pergola','Pergola entrance',0,0,view=0,icon='door'); to('B1-S',-34.5,3)
    w('E-BY','W-RD',outdoor=True); w('E-BY','B1-S',outdoor=True); w('B1-S','B1-DOOR')
    # อาคารจอดรถ: คนเดินออกที่หอลิฟต์ฝั่งตะวันออก แล้วใช้ทางเดินมีหลังคาไปตึกอายุรกรรม คนไข้และรถเข็นใช้ได้ (ผังบริเวณ และผู้ใช้ยืนยัน 31 ธ.ค. 2569 14.59 น.)
    cut(('E-CP','C1-DOOR')); P('C1-DOOR').update(x=-66.5,y=-10,door_heading=270,sign_heading=270,note_th='หน้าลิฟต์',note_en='by the lifts',room_th='จอดชั้นบน ลงลิฟต์มาชั้น 1 ก่อน แล้วเริ่มนำทางจากหน้าลิฟต์',room_en='If you parked upstairs, take the lift down to Floor 1 first, then start from the lift tower.')
    n('C1-GATE','F',1,'entry',(-79,11.5),'ทางเข้ารถ อาคารจอดรถ','ทางเข้ารถ','Car Park vehicle entrance','Vehicle entrance',0,view=0,icon='car',say=['ทางเข้าอาคารจอดรถ','ทางเข้าลานจอดรถ']); to('C1-GATE',-79,11.5); P('C1-GATE').pop('sign_heading',None)
    J('W-CR','W',-62.5,-10,'ทางเดินมีหลังคาหน้าอาคารจอดรถ','ทางเดินหน้าอาคารจอดรถ','Covered walkway by the Car Park','Covered walkway'); P('E-NE')['x']=-62.5
    w('E-CP','C1-GATE',outdoor=True); w('C1-DOOR','W-CR','W-X'); w('W-CR','E-NE',outdoor=True)
    next(e for e in E if e['id']=='W-CR__E-NE').update(wheelchair_ok=False,extra=15)   # ถนนข้างอาคารจอดรถ มีรถวิ่ง รถเข็นใช้ทางมีหลังคาแทน
    # โถงหน้าตึก จากฝั่งรังสีไปตู้ ATM
    R('S1-BOX',S,74.5,57,0,'จุดวางพัสดุและอาหารส่ง','จุดวางพัสดุ','Parcel and Food Delivery Shelves','Parcels','desk',['พัสดุ','ส่งของ','ฝากของ','ส่งอาหาร','ไลน์แมน','แกร็บ','ไรเดอร์','parcel','delivery'],room_th='ชั้นวางของติดเลขตึก ใต้ชายคาหน้าสิริเวชรักษ์',room_en='Shelves with ward numbers, under the front porch.')
    J('S1-PX',S,81,57,'หน้าประตูทางออก สิริเวชรักษ์','หน้าประตูทางออก','Outside the exit door','Outside the exit door'); J('S1-PE',S,86,57,'หน้าประตูทางเข้า สิริเวชรักษ์','หน้าประตูทางเข้า','Outside the entrance door','Outside the entrance door')
    J('S1-KP',S,86,51,'หน้าประตูทางเข้า ข้างตู้คิว','ข้างตู้คิว','By the entrance and queue kiosk','By the queue kiosk'); to('S1-KIOSK',88,51,0)
    P('S1-KIOSK').update(room_th='ข้างประตูทางเข้า มี 4 ตู้ เปิด 06.00 น.',room_en='Beside the entrance door. 4 kiosks, from 06:00.')
    to('S1-INFO',92,57,0); P('S1-INFO').update(room_th='ช่องหน้าต่างศูนย์บริการลูกค้าสัมพันธ์ อยู่นอกตึก ขวามือของทางเข้า',room_en='The Customer Service Center window is outside, right of the entrance.',short_th='ประชาสัมพันธ์')
    R('S1-PORT',S,96.5,57,0,'จุดพักคอยผู้ป่วยรถเข็น','จุดรอรถเข็น','Wheelchair Patient Waiting Point','Wheelchair point','wheel',['เปล','เวรเปล','เจ้าหน้าที่เปล','คนเข็น','ขอรถเข็น','ยืมรถเข็น','รถเข็น','เข็นผู้ป่วย','รอญาติ','จุดพักคอย','wheelchair','porter','stretcher'],room_th='เอกสารพร้อมแล้ว แจ้งเจ้าหน้าที่เปลให้พาไปคลินิก',room_en='When your papers are ready, ask the porters to take you to the clinic.')
    w('S1-FW','S1-BOX','S1-PX','S1-OS','S1-PE','S1-INFO','S1-PORT','S1-FX'); w('S1-PE','S1-KP','S1-ENTRY'); w('S1-KP','S1-KIOSK')
    # ประตูคู่หน้าตึก: ซ้ายทางออก ขวาทางเข้า (มองจากถนน) against = เดินสวนป้าย คิดระยะเพิ่ม
    SH=dict(shut=[['opd','back']])
    n('S1-EXIT',S,1,'entry',(81,49),'ทางออกสิริเวชรักษ์','ทางออก','Siriwetcharak Exit','Exit',180,180,view=180,icon='door',shut_only=True,when=G['OLD']('opd'),say=['ทางออก','ทางออกตึกสิริ','ออกจากตึก','กลับบ้าน','exit','way out'])
    P('S1-ENTRY')['say']=[t for t in P('S1-ENTRY')['say'] if t!='ทางออกตึกสิริ']; P('S1-ENTRY').update(door_heading=0,sign_heading=0)
    J('S1-XE',S,81,47,'โถงด้านในประตูทางออก','ด้านในประตูทางออก','Hall inside the exit door','Inside the exit door')
    w('S1-SCR','S1-XA',**SH); w('S1-JP','S1-XE','S1-XA',**SH); w('S1-XA','S1-ENTRY',against='S1-ENTRY',**SH); w('S1-XE','S1-EXIT',against='S1-XE',**SH); w('S1-EXIT','S1-PX')
    # ประตู 2 แผนกอายุรกรรม และตู้ ATM ข้างทางเดิน
    to('S1-DF',110,54); P('S1-DF').update(name_th='ประตู 2 สิริเวชรักษ์ (อายุรกรรม)',short_th='ประตู 2',name_en='Siriwetcharak Door 2, Internal Medicine',short_en='Door 2',say=['ประตู 2','ประตูสอง','ประตูอายุรกรรม','ประตูฝั่งตู้ atm','ประตูหน้าสิริเวช','door 2'],room_th='ป้ายแผนกอายุรกรรมผู้ป่วยนอก ก่อนถึงตู้ ATM',room_en='Sign: Internal Medicine outpatient, just before the ATMs.')
    P('S1-FX').update(name_th='หน้าประตู 2 สิริเวชรักษ์',short_th='หน้าประตู 2',name_en='Outside Door 2, Siriwetcharak',short_en='Outside Door 2'); P('S1-ATM').update(door_heading=0,sign_heading=0)
    P('S1-EF').update(name_th='ต้นทางเดินข้างตู้ ATM มีป้ายสีน้ำเงิน',short_th='ทางเดินข้างตู้ ATM',name_en='Start of the walkway by the ATMs, blue signs',short_en='Walkway by the ATMs')
    # อาคารรังสี: ป้ายเลข 1 ข้างประตู และประกาศจุดจอดส่งผู้ป่วย
    P('R1-MAIN').update(room_th='ป้ายเลข 1 ข้างประตู ทางลาดมีราวจับอยู่ขวามือ',room_en='Sign number 1 by the door. The ramp with handrails is on the right.')
    P('R1-XR').update(room_th='มาตามนัดเอกซเรย์ จอดส่งผู้ป่วยหน้าอาคารรังสี',room_en='For an X-ray appointment, drop off in front of Radiology.')
    # ชื่อที่คนไข้จะเห็นบนป้ายสีน้ำเงินข้างตู้ ATM ต้องค้นเจอ
    for i,l in(('V1-DOOR',['ห้องสมุด']),('K-FOR',['ห้องเก็บศพ']),('O2-HD',['หน่วยไตเทียม','ตึกหน่วยฟอกไต'])): P(i)['say']=[*P(i).get('say',[]),*l]
    for i,l in {'S1-DROP':(0,5.2),'S1-BOX':(0,5.2),'S1-KIOSK':(2.8,.9,'start'),'S1-INFO':(0,-2.9),'S1-PORT':(0,5.2),'S1-ATM':(0,5.2),'S1-DF':(0,-2.9),'S1-EXIT':(-2.6,.9,'end'),'S1-ENTRY':(2.8,-1,'start')}.items(): P(i)['lab']=list(l)
def nan(G):   # หน้านันทรัตนาคาร ชั้น 1 (รูปหน้างาน 31 ธ.ค. 2569 01.31 น. ตรงกับผังบริเวณ): บันไดหน้าตึก ทางลาดซ้ายมือ เข้าโถงแล้วเลี้ยวขวา บันไดขวามือ ลิฟต์ขวามือถัดไป
    N,E,P,n,w=[G[k] for k in('N','E','P','n','w')]
    def to(i,x,y): q=P(i); q['x'],q['y']=x,y
    def J(i,x,y,th,sth,en,sen): n(i,'NAN',1,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    E[:]=[e for e in E if {e['from'],e['to']} not in({'T1-J','T1-DOOR'},)]
    to('T1-J',100.5,-90.5); to('T1-DOOR',100.5,-97); to('K-RD',100.5,-105)
    P('T1-J').update(name_th='โถงหน้านันทรัตนาคาร ชั้น 1',short_th='โถงหน้าตึก'); P('T1-DOOR').update(name_th='หน้าตึกนันทรัตนาคาร',short_th='หน้านันทรัตนาคาร',name_en='Front of Nantharattanakhan',room_th='ทางลาดรถเข็นอยู่ซ้ายมือของบันได',room_en='The wheelchair ramp is left of the steps.')
    J('T1-L',100.5,-93,'หัวบันไดหน้านันทรัตนาคาร','หัวบันไดหน้าตึก','Top of the front steps, Nantharattanakhan','Top of the front steps'); J('T1-RT',107,-93,'หัวเลี้ยวทางลาดนันทรัตนาคาร','หัวเลี้ยวทางลาด','Turn on the Nantharattanakhan ramp','Turn on the ramp')
    w('T1-J','T1-L'); w('T1-L','T1-DOOR',step=7); w('T1-L','T1-RT','G-T')
def pics(G):   # รูปหน้างาน 1 ม.ค. 2570 16.00-16.16 น.: ทางไปทันตกรรม ทางลาดโภชนาการ โถงหน้าห้องผ่าตัด ชั้น 2 และประตูหลัง
    N,E,P,n,w,sv=[G[k] for k in('N','E','P','n','w','sv')]
    def to(i,x,y,h=None): q=P(i); q['x'],q['y']=x,y; h is None or q.update(door_heading=h)
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    # ทันตกรรม ชั้น 2: สุดทางมีราวเหล็กแบ่ง ซ้ายขึ้นทางลาดเข้าประตู ขวาทางราบเลี้ยวไปประชารักษ์ (เดิมแผนที่ขาดเส้นนี้ ต้องอ้อมผ่านตึก 40 ปี)
    n('N2-DJ','N',2,'junction',(62,-59),'ทางแยกหน้าทันตกรรม ชั้น 2','ทางแยกหน้าทันตกรรม','Junction outside Dental, Floor 2','Outside Dental'); to('N2-DJ',62,-59)
    cut(('N2-Y','D2-DENT')); w('N2-Y','N2-DJ','D2-DENT'); w('N2-DJ','N2-W')
    P('N2-W').update(name_th='ทางเข้าประชารักษ์ ชั้น 2 ฝั่งทันตกรรม',short_th='ทางเข้าประชารักษ์ ชั้น 2',name_en='Way into Pracharak, Floor 2, Dental side',short_en='Way into Pracharak')
    P('D2-DENT').update(room_th='ขึ้นทางลาดสั้นๆ ฝั่งซ้ายของราวเหล็ก แล้วดึงประตูเข้าหาตัว',room_en='Go up the short ramp, left of the steel rail, then pull the door.')
    # โภชนาการ: สุดทางลาด บันไดขึ้นชั้น 3 อยู่ขวามือก่อน กลุ่มงานโภชนศาสตร์อยู่ถัดไป ใต้ตึกมีหน่วยงานซักฟอกและเย็บผ้า
    cut(('U2-RT','U2-NU'),('U2-NU','U2-SJ')); to('U2-RT',31,-80); to('U2-NU',26,-86.5); w('U2-RT','U2-SJ','U2-NU'); e=next(e for e in E if e['id']=='N-UR__U2-RT'); e['distance_m']=35.0
    [P('U2-NU').pop(k,None) for k in('note_th','note_en')]; P('U2-NU').update(room_th='ขึ้นทางลาดข้างตึก แล้วเลี้ยวขวา ผ่านบันได ป้ายสีเขียว ทางลาดค่อนข้างชัน รถเข็นควรมีคนช่วยเข็น',room_en='Go up the ramp beside the building, turn right and pass the stairs. Look for the green sign. The ramp is steep, so wheelchair users should have a helper.')
    n('U1-LJ','NUT',1,'junction',(54,-83.2),'หน้าหน่วยงานซักฟอกและเย็บผ้า','หน้าซักฟอก','Outside Laundry and Sewing','Outside Laundry'); to('U1-LJ',54,-83.2)
    n('U1-LA','NUT',1,'poi',(54,-87),'หน่วยงานซักฟอกและเย็บผ้า','ซักฟอกและเย็บผ้า','Laundry and Sewing Unit','Laundry and Sewing',0,0,icon='desk',say=['ซักฟอก','ซักผ้า','เย็บผ้า','โรงซักฟอก','laundry'],room_th='ใต้ตึกโภชนาการ ข้างเชิงทางลาด ป้ายสีเขียว',room_en='Under the Nutrition Building, beside the foot of the ramp. Look for the green sign.')
    cut(('U1-DOOR','U1-SJ')); w('U1-DOOR','U1-LJ','U1-SJ'); w('U1-LJ','U1-LA')
    sv('O2-NAC','NAC','O2-OR','วิสัญญีคลินิก คัดกรองก่อนดมยาสลบ','Anaesthesia Clinic, pre-op screening',short_th='วิสัญญีคลินิก',short_en='Anaesthesia Clinic',icon='desk',say=['วิสัญญี','วิสัญญีคลินิก','ดมยา','ดมยาสลบ','คัดกรองก่อนดมยา','ก่อนผ่าตัด','nac','anesthesia','anaesthesia','pre-op'],room_th='เข้าประตูห้องผ่าตัด ชั้น 2 ห้องอยู่ขวามือ มีเก้าอี้รอหน้าห้อง',room_en='Go through the Floor 2 theatre door. The room is on the right, with waiting chairs outside.')
    # ไตเทียม ชั้น 2: เข้าได้ทางลิฟต์และบันไดหน้าลิฟต์เท่านั้น (ผู้ใช้ยืนยัน 1 ม.ค. 2570) ทางเดินห้องผ่าตัดถึงโถงลิฟต์เป็นเขตปลอดเชื้อ ใช้ได้เฉพาะเจ้าหน้าที่
    cut(('O2-J','O2-HD'),('O2-OR','O2-HD'),('O2-LJ','O2-J')); cut(('O2-LIFT','O2-LJ')); w('O2-LJ','O2-J','O2-OR',staff=True)
    # ประตูไตเทียมอยู่ชิดผนังลิฟต์ ซ้ายมือเมื่อออกจากลิฟต์ ประตูใหญ่ข้างกันเป็นเขตห้องผ่าตัด (รูป 1 ม.ค. 2570 20.42 น.)
    n('O2-LH','OR',2,'junction',(38,-15.5),'หน้าประตูลิฟต์ ตึกผ่าตัด ชั้น 2','หน้าประตูลิฟต์','Outside the lift doors, Floor 2','Outside the lift'); to('O2-LH',38,-15.5); to('O2-HD',38,-18.5); w('O2-LIFT','O2-LH','O2-LJ'); w('O2-LH','O2-HD')
    P('O2-J').update(name_th='ทางเดินห้องผ่าตัด ชั้น 2',short_th='ทางเดินห้องผ่าตัด',name_en='Operating theatre corridor, Floor 2',short_en='Theatre corridor')
    [P(i).pop(k,None) for i in('O2-HD','O2-KID') for k in('note_th','note_en')]
    P('O2-HD').update(name_th='หน่วยไตเทียม (ฟอกเลือด)',room_th='ประตูซ้ายมือติดลิฟต์ ใต้ป้ายสีเขียว ดึงประตูเข้าหาตัว ประตูใหญ่ข้างกันเป็นเขตห้องผ่าตัด',room_en='The door on the left beside the lift, under the green sign. Pull to open. The large door next to it is the theatre area.'); P('O2-KID').update(room_th='ประตูเดียวกับหน่วยไตเทียม ซ้ายมือติดลิฟต์ แจ้งเจ้าหน้าที่ก่อนเข้า',room_en='Same door as the Hemodialysis Unit, on the left beside the lift. Please tell the staff before you go in.')
    # สหกรณ์ออมทรัพย์: สุดทางลาดโภชนาการ เลี้ยวซ้ายเจอเลย (ผู้ใช้ชี้ในรูป 1 ม.ค. 2570)
    n('U2-CO','NUT',2,'poi',(31,-76),'สหกรณ์ออมทรัพย์ รพ.น่าน','สหกรณ์ออมทรัพย์','Nan Hospital Savings Cooperative','Savings Cooperative',180,180,icon='desk',say=['สหกรณ์ออมทรัพย์','สหกรณ์','ออมทรัพย์','savings','cooperative'],room_th='ขึ้นทางลาดข้างตึกโภชนาการ สุดทางลาดแล้วเลี้ยวซ้าย',room_en='Go up the ramp beside the Nutrition Building and turn left at the top.'); to('U2-CO',31,-76); w('U2-RT','U2-CO')
    # บ้านลุงหมอ: ทางพื้นแดงจากหน้าอาคารจอดรถ เลียบผนังด้านเหนือ ออกลานฝั่งตะวันออก (ผู้ใช้ยืนยัน 1 ม.ค. 2570 ว่ารถเข็นผ่านได้ และรูป 31 ธ.ค.)
    for i,x,y,th,sth,en,sen in(('B1-NE',-20.5,-8.5,'สุดทางเดินพื้นแดง ข้างบุญยงค์บริรักษ์','สุดทางเดินพื้นแดง','End of the red path by Boonyong Borirak','End of the red path'),('B1-CT',-20.5,11,'ลานหน้าบ้านลุงหมอ','ลานหน้าบ้านลุงหมอ','Forecourt, Ban Lung Mor','Forecourt'),('B1-PG',-34.5,11,'ลานหน้าซุ้มไม้ บุญยงค์บริรักษ์','ลานหน้าซุ้มไม้','Court before the pergola','Before the pergola')): n(i,'W' if i=='B1-NE' else 'F',1,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    cut(('E-BY','B1-S')); w('E-BY','B1-PG','B1-S',outdoor=True); w('W-CR','B1-NE',outdoor=True,diag=1); w('B1-NE','B1-CT','B1-PG',outdoor=True); next(e for e in E if e['id']=='W-CR__E-NE')['extra']=25   # ป้ายหน้างานชี้ไปทางพื้นแดง ให้ใช้ก่อนทางถนน
    P('B1-DOOR').update(room_th='ทางเข้าหลักอยู่ใต้ซุ้มไม้ ข้างศาลา จากอาคารจอดรถ เดินตามทางพื้นแดงเลียบตึก รถเข็นผ่านได้',room_en='The main entrance is under the wooden pergola, beside the pavilion. From the Car Park, follow the red path along the building. Wheelchairs can use it.')
    # ป้ายหน้างานเขียนว่า ประตู รพ.น่าน 5 (เดิมในแผนที่เป็นประตู 4) ใช้คำว่า ประตู รพ. ให้ต่างจากประตู 5 ของสิริเวชรักษ์
    P('K-GATE').update(name_th='ประตู รพ. 5 (ทางออกหลัง รพ.)',short_th='ประตู รพ. 5',name_en='Hospital Gate 5, rear exit',short_en='Hospital Gate 5',say=['ประตู 5','ประตูห้า','ประตู รพ 5','ประตูโรงพยาบาล 5','ทางออกหลัง','ประตูหลัง','หลังโรงพยาบาล','หลัง รพ','ประตูหลังโรงพยาบาล','ถนนวรนคร','gate 5','rear gate','back gate'])
    P('K-J').update(name_th='ถนนก่อนถึงประตู รพ. 5',short_th='ก่อนถึงประตู รพ. 5',name_en='Road just before Hospital Gate 5',short_en='Before Hospital Gate 5')
    q=P('K-FOR'); q.update(building='SUK',door_heading=0,sign_heading=0); q['x'],q['y']=126.6,-131.6   # ประตูอยู่มุมตึกใต้ป้ายระแนงไม้ (รูปหน้างาน 1 ม.ค. 2570 16.16 น.)
    P('K-FOR').update(note_th='ข้างประตู รพ. 5',note_en='beside Hospital Gate 5',room_th='ทางเข้าอยู่ใต้ป้าย หน่วยงานนิติเวช',room_en='The entrance is under the Forensic Medicine sign.')
    for q in N:
        for k,a,b in(('note_th','ประตู 4','ประตู รพ. 5'),('note_en','Gate 4','Hospital Gate 5')):
            if a in q.get(k,''): q[k]=q[k].replace(a,b)
def inside(G):   # ข้างในสิริเวชรักษ์ ชั้น 1-3 และตึกฉุกเฉิน ชั้น 1 (รูปหน้างาน 1 ม.ค. 2570 16.51-17.00 น. เทียบแปลน)
    N,E,P,n,w,sv=[G[k] for k in('N','E','P','n','w','sv')]; S='SIRI'; SH=dict(shut=[['opd','back']]); W=lambda i:dict(when=P(i)['when'])
    def to(i,x,y,h=None): q=P(i); q['x'],q['y']=x,y; h is None or q.update(door_heading=h,sign_heading=h)
    def J(i,b,f,x,y,th,sth,en,sen): n(i,b,f,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    def R(i,b,f,x,y,h,th,sth,en,sen,ic,say,**k): n(i,b,f,'poi',(x,y),th,sth,en,sen,h,h,icon=ic,say=say,**k); to(i,x,y)
    def off(*ids): E[:]=[e for e in E if e['from'] not in ids and e['to'] not in ids]
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    near=lambda *ids:[P(i).pop(k,None) for i in ids for k in('note_th','note_en')]
    # โถงตรวจทั่วไป: เดินได้ 2 แนว คือหน้าห้องยา x=81 และหน้าห้องตรวจ x=93 กลางโถงเป็นเก้าอี้ ผนังตะวันออก x=95.6 ทึบตั้งแต่ห้องตรวจถึงช่องเวชระเบียน จึงเดินทะลุไปอายุรกรรมที่ y=33 ไม่ได้
    off('S1-JC','S1-REC','S1-GJ','S1-HL','S1-JH','S1-GP','S1-SCR','S1-JM','S1-MED','S1-WC'); cut(('S1-PHARM','S1-FIN'),('S1-XA','S1-XC'),('S1-XC','S1-XB'),('S1-JG','S1-XB')); N[:]=[q for q in N if q['id']!='S1-WC']
    to('S1-FIN',81,17.5,0); to('S1-GJ',93,13.5); to('S1-HL',93,20); to('S1-GP',93,26.5,90); to('S1-JH',93,33); to('S1-JC',93,41); to('S1-REC',95,41,90); to('S1-SCR',86,44,0); to('S1-JE',88,33); near('S1-GP','S1-SCR','S1-MED')
    P('S1-JC').update(name_th='หน้าห้องบัตร สิริเวชรักษ์',short_th='หน้าห้องบัตร',name_en='In front of Registration',short_en='By Registration'); P('S1-JH').update(name_th='หน้าจุดวัดความดัน ชั้น 1',short_th='หน้าจุดวัดความดัน',name_en='By the blood pressure point',short_en='By blood pressure')
    P('S1-HL').update(name_th='ทางเดินหน้าห้องตรวจ 101–105',short_th='หน้าห้องตรวจ',name_en='Aisle by exam rooms 101–105',short_en='By the exam rooms'); P('S1-GJ').update(name_th='หน้าห้องเจาะเลือดเดิม สิริเวชรักษ์ ชั้น 1',short_th='หน้าห้องเจาะเลือดเดิม',name_en='By the closed blood draw room',short_en='By the old blood draw room')
    P('S1-GP').update(room_th='ห้อง 101–105 เรียงตามผนัง โต๊ะซักประวัติอยู่หน้าห้อง',room_en='Rooms 101–105 run along the wall, with history desks in front.'); P('S1-REC').update(room_th='เวชระเบียนผู้ป่วยนอก ช่อง 1–5 ช่อง 2 เป็นช่องทางด่วน',room_en='Outpatient Registration, windows 1–5. Window 2 is the fast lane.')
    P('S1-SCR').update(room_th='โต๊ะอยู่ข้างเสา ใต้ป้ายสีเขียว รับหนังสือส่งตัวที่นี่ด้วย',room_en='The desk is beside the column under the green sign. Referral letters are received here too.'); P('S1-PHARM').update(room_th='ช่องรับยา 1–3 ติดกันกับช่องยื่นใบสั่งยา',room_en='Windows 1–3, next to the prescription window.')
    P('S1-W').update(room_th='ป้ายประตู 5 อยู่ที่ประตูชั้นใน ถัดจากลิฟต์',room_en='The Door 5 sign is on the inner door, just past the lifts.'); P('S1-ENTRY')['say']=[*P('S1-ENTRY').get('say',[]),'ประตู 1 สิริเวชรักษ์']
    J('S1-XM',S,1,93,47,'โถงหน้าห้องบัตร ฝั่งหน้าตึก','โถงหน้าห้องบัตร','Hall by Registration, front side','Hall by Registration'); J('S1-XK',S,1,88,47,'โถงข้างจุดคัดกรอง','ข้างจุดคัดกรอง','By the screening point','By screening'); J('S1-GK',S,1,90,13.5,'หน้าห้อง 106 และ 107','หน้าห้อง 106','By rooms 106 and 107','By room 106'); J('S1-MA',S,1,110,13.5,'โถงอายุรกรรม ด้านใน','โถงอายุรกรรม','Internal Medicine hall, inner side','Medicine hall'); J('S1-MB',S,1,110,38,'โถงอายุรกรรม หน้าโต๊ะซักประวัติ','โถงซักประวัติ','Internal Medicine hall, history desks','History desks')
    R('S1-INJ',S,1,82.5,13.5,0,'ห้องฉีดยาทำแผล สิริเวชรักษ์ ชั้น 1','ฉีดยาทำแผล','Injection and Dressing Room','Injection Room','drop',['ฉีดยา','ทำแผล','ล้างแผล','ห้อง 109','injection','dressing'],room_th='ห้อง 109 ข้างช่องการเงิน',room_en='Room 109, beside the cashier.',**W('S1-GP'))
    R('S1-BP',S,1,95,33,90,'จุดวัดความดัน สิริเวชรักษ์ ชั้น 1','จุดวัดความดัน','Blood Pressure Point, Floor 1','Blood Pressure','pulse',['วัดความดัน','ความดัน','ชั่งน้ำหนัก','blood pressure'],room_th='ระหว่างห้อง 101 กับช่องเวชระเบียน',room_en='Between room 101 and the Registration windows.',**W('S1-GP'))
    R('S1-KQ',S,1,83,37.5,0,'ตู้กดบัตรอัตโนมัติ ในโถงสิริเวชรักษ์','ตู้กดบัตร','Smart Kiosks, inside the hall','Smart Kiosks','desk',['ตู้กดบัตร','ตู้คิว','บัตรคิว','ตู้อัตโนมัติ','kiosk'],room_th='มี 3 ตู้ ข้างจุดคัดกรอง',room_en='3 kiosks beside the screening point.',**W('S1-GP')); J('S1-KJ',S,1,81,37.5,'ข้างตู้กดบัตร ในโถง','ข้างตู้กดบัตร','By the smart kiosks','By the kiosks')
    R('S1-PHC',S,1,95,47,90,'ห้องเภสัชกรให้คำปรึกษาด้านยา','ปรึกษาเรื่องยา','Pharmacist Consultation','Pharmacist Consultation','pill',['ปรึกษาเรื่องยา','เภสัชกร','ปรึกษายา','pharmacist'],room_th='ข้างช่องเวชระเบียน 5',room_en='Beside Registration window 5.',**W('S1-GP'))
    R('S1-ECG',S,1,108.5,38,270,'ห้องตรวจคลื่นไฟฟ้าหัวใจ','คลื่นไฟฟ้าหัวใจ','ECG Room','ECG','pulse',['คลื่นไฟฟ้าหัวใจ','คลื่นหัวใจ','ตรวจหัวใจ','ekg','ecg'],room_th='ฝั่งอายุรกรรม ตรงข้ามโต๊ะซักประวัติ',room_en='Internal Medicine side, facing the history desks.',**W('S1-MED'))
    to('S1-MED',112.5,38,90); P('S1-MED').update(room_th='โต๊ะซักประวัติอยู่กลางโถง เลขห้องตรวจอยู่ที่ประตู',room_en='The history desks are in the middle of the hall. Room numbers are on the doors.')
    J('S1-FJ',S,1,82.5,17.5,'ข้างช่องการเงิน','ข้างการเงิน','Beside the cashier','By the cashier'); w('S1-PHARM','S1-FIN','S1-FJ','S1-INJ','S1-GK','S1-GJ','S1-HL','S1-GP','S1-JH','S1-JC','S1-XM',**SH); w('S1-DG','S1-GK',**SH); w('S1-JE','S1-JH','S1-BP',**SH); w('S1-JC','S1-REC',**SH)
    # ประตูข้างช่องเวชระเบียน 5 เดินทะลุไปอายุรกรรมได้ (ผู้ใช้ยืนยัน 1 ม.ค. 2570)
    w('S1-XA','S1-XK','S1-XM','S1-PHC','S1-XC','S1-XB',**SH); w('S1-JE','S1-XK',**SH); w('S1-XA','S1-SCR',**SH); cut(('S1-JP','S1-XE')); w('S1-JP','S1-KJ','S1-XE',**SH); w('S1-KJ','S1-KQ',**SH)
    # ทางเชื่อม 2 โถงด้านใน: ทางเดินแคบหลังห้องน้ำ ประตูกระจกติดป้าย แผนกอายุรกรรม 1-4
    w('S1-GJ','S1-MA',cost_m=21,**SH); w('S1-MA','S1-JM','S1-JG',**SH); w('S1-D3','S1-MA',**SH); w('S1-JG','S1-MB','S1-XB',**SH); w('S1-MB','S1-MED',**SH); w('S1-MB','S1-ECG',**SH); P('S1-JM').update(name_th='หน้าห้องตรวจอายุรกรรม ด้านใน',short_th='หน้าห้องตรวจ',name_en='By the inner medicine exam rooms',short_en='By the exam rooms')
    P('N-WC').update(room_th='จากโถงตรวจทั่วไป ออกประตูหลังแล้วเลี้ยวขวา',room_en='From the general hall, go out of the rear door and turn right.')
    # ชั้น 2: ออกประตูกระจกข้างลิฟต์ไประเบียงนอกตึก เลี้ยวขวาเลียบผนัง แล้วเลี้ยวซ้ายข้ามพื้นไม้ไปทางเชื่อม
    off('S2-NJ'); N[:]=[q for q in N if q['id']!='S2-NJ']; to('S2-W',70,33); cut(('S2-ND','N2-SC')); w('N2-SC','S2-ND','S2-W')
    P('S2-W').update(name_th='ระเบียงหน้าประตูข้างลิฟต์ ชั้น 2',short_th='ระเบียงข้างลิฟต์',name_en='Balcony outside the lift lobby, Floor 2',short_en='Balcony by the lifts'); P('S2-ND').update(name_th='ปากทางเชื่อม พื้นไม้ ชั้น 2',short_th='ปากทางเชื่อม พื้นไม้',name_en='Start of the link, wooden floor, Floor 2',short_en='Start of the link')
    # ชั้น 3: จุดวัดความดันและห้องทำแผล ข้างประตูไประเบียง
    R('S3-BP',S,3,81,21.5,270,'จุดวัดความดัน สิริเวชรักษ์ ชั้น 3','จุดวัดความดัน','Blood Pressure Point, Floor 3','Blood Pressure','pulse',['วัดความดัน','ความดัน','ชั่งน้ำหนัก','วัดส่วนสูง','blood pressure'],room_th='ข้างประตูไประเบียงทางเชื่อม',room_en='Beside the door to the link terrace.'); R('S3-DRS',S,3,83,21.5,0,'ห้องทำแผล คลินิกศัลยกรรม','ห้องทำแผล','Dressing Room, Surgery Clinic','Dressing Room','drop',['ทำแผล','ล้างแผล','ตัดไหม','dressing'],room_th='ถัดจากจุดวัดความดัน',room_en='Next to the blood pressure point.'); w('S3-OPDS','S3-BP','S3-DRS')
    P('S3-NK').update(name_th='ประตูไประเบียงทางเชื่อม ชั้น 3',short_th='ประตูไประเบียง',name_en='Door to the link terrace, Floor 3',short_en='Terrace door')
    # ตึกฉุกเฉิน ชั้น 1: ห้องน้ำอยู่ระหว่างหัวมุมกับ PMC ไม่ใช่ตรงมุมโถง และศูนย์ส่งต่ออยู่ในโถงรอ ข้างประตูห้องฉุกเฉิน คนละที่กับ PMC (ผู้ใช้ยืนยัน 1 ม.ค. 2570)
    cut(('E1-HD','E1-WC'),('E1-HB','E1-HD'),('E1-PMC','E1-HF')); J('E1-WJ','ER',1,-37,33,'หน้าทางเข้าห้องน้ำ ตึกฉุกเฉิน','หน้าห้องน้ำ','By the toilets, Emergency Building','By the toilets'); to('E1-WC',-37,35.5,180); w('E1-HF','E1-WJ','E1-PMC'); w('E1-WJ','E1-WC'); P('E1-WC').update(room_th='ก่อนถึง PMC มีห้องน้ำผู้พิการ',room_en='Just before PMC. An accessible toilet is available.')
    P('E1-HD').update(name_th='หัวมุมทางเดิน ข้างศูนย์ส่งต่อ',short_th='หัวมุมข้างศูนย์ส่งต่อ',name_en='Corridor corner by the Referral Center',short_en='Corner by Referral')
    say=P('E1-REF').get('say',[]); N[:]=[q for q in N if q['id']!='E1-REF']; R('E1-REF','ER',1,-54,42,90,'ศูนย์ประสานส่งต่อ','ศูนย์ส่งต่อ','Referral Center','Referral Center','desk',say,room_th='ในโถงรอตึกฉุกเฉิน ข้างประตูห้องฉุกเฉิน',room_en='In the Emergency waiting hall, beside the Emergency Department door.'); w('E1-HB','E1-REF','E1-HD')
    P('E1-ER').update(room_th='ประตูห้องฉุกเฉินอยู่ด้านในของโถง ข้างศูนย์ส่งต่อ',room_en='The Emergency Department door is further inside the hall, beside the Referral Center.')
    R('E1-OBS','ER',1,-24,44.5,180,'ห้องสังเกตอาการ ตึกฉุกเฉิน','ห้องสังเกตอาการ','Observation Room, Emergency Building','Observation Room','bed',['สังเกตอาการ','observation'],room_th='สุดโถงลิฟต์ โปรดแจ้งเจ้าหน้าที่ก่อนเข้า',room_en='At the end of the lift hall. Please tell the staff before you go in.'); w('E1-K','E1-OBS')
def shop(G):   # ระเบียงร้านสวัสดิการ สาขา 2 มีบันไดลงโถงตึก 40 ปี ชั้น 1 ฝั่งอายุรกรรม 2 (ผู้ใช้ยืนยัน พร้อมรูป 2 ม.ค. 2570) บันได 7 ขั้น ใต้ระเบียงเป็นที่กั้น เดินไม่ได้ (ผู้ใช้วาดบนแผนที่)
    P,n,w=[G[k] for k in('P','n','w')]
    def to(i,x,y): q=P(i); q['x'],q['y']=x,y
    def J(i,b,x,y,th,sth,en,sen): n(i,b,1,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    J('N-SV','N',109,-31,'หัวมุมระเบียงร้านสวัสดิการ สาขา 2','หัวมุมระเบียงร้าน','Veranda corner, Welfare Shop Branch 2','Shop veranda corner')
    J('N-SD','N',109,-38,'หัวบันไดหน้าตัวร้านสวัสดิการ สาขา 2','หัวบันไดข้างร้าน','Top of the steps, Branch 2 straight ahead','Top of the shop steps')
    J('Y1-BJ','Y40',101,-38,'หน้าหน่วยบริการให้เลือด ตึก 40 ปี','หน้าหน่วยให้เลือด','By the Blood Transfusion Unit','By Blood Transfusion')
    n('Y1-BL','Y40',1,'poi',(101,-32),'หน่วยบริการให้เลือด','หน่วยให้เลือด','Blood Transfusion Unit','Blood Transfusion',180,180,icon='desk',say=['ให้เลือด','หน่วยให้เลือด','เติมเลือด','รับเลือด','transfusion'],room_th='โถงเดียวกับอายุรกรรม 2',room_en='Same hall as Medicine 2'); to('Y1-BL',101,-32)
    q=P('N-SH2'); q['door_heading']=q['sign_heading']=0; q.update(room_th='ตัวร้านอยู่ตรงแนวทางเดินอายุรกรรม 2 ตึก 40 ปี พอดี',room_en='The shop is straight in line with the Medicine 2 corridor.')
    w('N-SH2','N-SV','N-SD'); w('N-SD','Y1-BJ',step=7); w('Y1-BJ','Y1-EJ'); w('Y1-BJ','Y1-BL')

def upper(G):   # ทางเดินชั้น 2 หลังสิริเวชรักษ์ถึงวันน่าน ชั้น 3 อาคารรังสี และห้องพิเศษประชารักษ์ (รูปหน้างาน 1 ม.ค. 2570 20.31-20.40 น.)
    N,E,P,n,w,v=[G[k] for k in('N','E','P','n','w','v')]
    def to(i,x,y): q=P(i); q['x'],q['y']=x,y
    def J(i,b,f,x,y,th,sth,en,sen): n(i,b,f,'junction',(x,y),th,sth,en,sen); to(i,x,y)
    def R(i,b,f,x,y,h,th,sth,en,sen,ic,say,**k): n(i,b,f,'poi',(x,y),th,sth,en,sen,h,h,icon=ic,say=say,**k); to(i,x,y)
    def ST(i,b,f,x,y,h,th,sth,en,sen): n(i,b,f,'stairs',(x,y),th,sth,en,sen,h,h); to(i,x,y)
    cut=lambda *p:E.__setitem__(slice(None),[e for e in E if (e['from'],e['to']) not in p and (e['to'],e['from']) not in p])
    # ทางเดินชั้น 2 เส้นนี้รถเข็นผ่านได้ตลอด (ผู้ใช้ยืนยัน 1 ม.ค. 2570)
    # สิริเวชรักษ์ ชั้น 2: ระเบียงข้างตึกต่อไประเบียงหลังตึก แล้วขึ้นสะพานหลังคาโค้ง เลี้ยวขวาเข้าชยานันท์
    J('S2-NW','SIRI',2,70,5,'หัวมุมระเบียงหลังสิริเวชรักษ์ ชั้น 2','หัวมุมระเบียงหลังตึก','Rear balcony corner, Siriwetcharak, Floor 2','Rear balcony corner')
    J('S2-NE','SIRI',2,121,5,'สุดระเบียงหลังสิริเวชรักษ์ ชั้น 2','สุดระเบียงหลังตึก','End of the rear balcony, Floor 2','End of the rear balcony')
    J('N2-HA','N',2,121,-3,'หัวโค้งสะพานไปชยานันท์ ชั้น 2','หัวโค้งสะพาน','Bend in the bridge to Chayanan, Floor 2','Bend in the bridge')
    J('X2-SJ','CHA',2,131,-3,'หน้าบันไดชยานันท์ ชั้น 2','หน้าบันไดชยานันท์','By the Chayanan stairs, Floor 2','By the Chayanan stairs')
    J('X2-CJ','CHA',2,137,-3,'หน้าศูนย์ตรวจสุขภาพ ชั้น 2','หน้าศูนย์ตรวจสุขภาพ','Outside the Check Up Center','Outside the Check Up Center')
    J('X2-OJ','CHA',2,146,-3,'ทางเดินอาชีวเวชกรรม ชั้น 2','ทางเดินอาชีวเวชกรรม','Occupational Medicine corridor','Occupational Medicine corridor')
    w('S2-ND','S2-NW','S2-NE','N2-HA','X2-SJ','X2-CJ','X2-OJ')
    for f,a in((1,'H2-SJ'),(2,'X2-SJ')): ST(f'X{f}-ST','CHA',f,131,0,180,f'บันได ชยานันท์ ชั้น {f}','บันไดชยานันท์',f'Stairs, Chayanan Building, Floor {f}','the Chayanan stairs'); w(a,f'X{f}-ST')
    v('stairs','X1-ST','X2-ST')
    put(G,'H2-CHK','CHA',2,(137,-.5),180); P('H2-CHK').update(name_th='ศูนย์ตรวจสุขภาพ',short_th='ศูนย์ตรวจสุขภาพ',name_en='Check Up Center',short_en='Check Up Center',room_th='ผนังไม้ระแนงสีเขียว ป้าย Check Up Center ข้างบันได',room_en='Green slatted wall with the Check Up Center sign, beside the stairs.'); P('H2-CHK')['say']+=['คลินิกตรวจสุขภาพ','ศูนย์ตรวจสุขภาพ']; w('X2-CJ','H2-CHK')
    put(G,'H2-OCC','CHA',2,(146,-.5),180); P('H2-OCC').update(name_th='กลุ่มงานอาชีวเวชกรรม',short_th='อาชีวเวชกรรม',room_th='คลินิกโรคจากการทำงาน และคลินิกเวชกรรมสิ่งแวดล้อม อยู่สุดทางเดิน',room_en='The work-related disease and environmental medicine clinics are at the end of the corridor.'); P('H2-OCC')['say']+=['เวชกรรมสิ่งแวดล้อม','คลินิกโรคจากการทำงาน']; w('X2-OJ','H2-OCC')
    for i in('H2-PAL','H2-CAN'): P(i).update(at='X2-SJ',note_th='ถึงหน้าบันได ชั้น 2',note_en='to the stairs, Floor 2',room_th='ถามเจ้าหน้าที่ที่ศูนย์ตรวจสุขภาพ ข้างบันได',room_en='Please ask at the Check Up Center beside the stairs.'); P(i).pop('up',None)
    # พิทักษ์ไทย ชั้น 2 และทางเดินแคบข้างตึกไปเคมีบำบัด
    J('Q2-J','PHI',2,137,-12.5,'ปากทางเข้าพิทักษ์ไทย ชั้น 2','ปากทางพิทักษ์ไทย','Way into Phithak Thai, Floor 2','Way into Phithak Thai')
    J('Q2-SJ','PHI',2,142,-12.5,'หน้าบันไดพิทักษ์ไทย ชั้น 2','หน้าบันไดพิทักษ์ไทย','By the Phithak Thai stairs, Floor 2','By the Phithak Thai stairs')
    J('Q1-SJ','PHI',1,142,-12.5,'หน้าบันไดพิทักษ์ไทย ชั้น 1','หน้าบันไดพิทักษ์ไทย','By the Phithak Thai stairs, Floor 1','By the Phithak Thai stairs')
    J('Q2-AJ','PHI',2,147,-12.5,'หน้าห้องธุรการ พิทักษ์ไทย ชั้น 2','หน้าห้องธุรการ','Outside the office, Phithak Thai, Floor 2','Outside the office')
    J('Q2-NJ','PHI',2,154,-12.5,'ทางเดินการพยาบาลชุมชน','ทางเดินพยาบาลชุมชน','Community Nursing corridor','Community Nursing corridor')
    w('X2-CJ','Q2-J'); w('Q2-J','Q2-SJ','Q2-AJ','Q2-NJ'); w('H1-DOOR','Q1-SJ')
    for f in(1,2): ST(f'Q{f}-ST','PHI',f,142,-16,0,f'บันได พิทักษ์ไทย ชั้น {f}','บันไดพิทักษ์ไทย',f'Stairs, Phithak Thai Building, Floor {f}','the Phithak Thai stairs'); w(f'Q{f}-SJ',f'Q{f}-ST')
    v('stairs','Q1-ST','Q2-ST')
    R('Q2-EQ','PHI',2,147,-15.5,0,'จุดยืม-คืนอุปกรณ์เยี่ยมบ้าน','อุปกรณ์เยี่ยมบ้าน','Home-Visit Equipment Lending','Home-Visit Equipment','desk',['อุปกรณ์ใช้ที่บ้าน','อุปกรณ์เยี่ยมบ้าน','เยี่ยมบ้าน','ยืมคืนอุปกรณ์','home equipment'],room_th='ข้างหน้าต่างงานธุรการ ถัดจากบันได สำหรับผู้ป่วยที่ทีมเยี่ยมบ้านดูแล ถ้ายืมอุปกรณ์ทั่วไปให้ไปศูนย์ยืมอุปกรณ์ ข้างศูนย์การเรียนรู้',room_en='Beside the office window, just past the stairs. For home-visit patients. For other equipment, go to the Equipment Lending Center by the Learning Center.')
    R('Q2-CN','PHI',2,154,-15.5,0,'กลุ่มงานการพยาบาลชุมชน','พยาบาลชุมชน','Community Nursing','Community Nursing','desk',['พยาบาลชุมชน','การพยาบาลชุมชน','เยี่ยมบ้าน','community nursing','home visit'],room_th='ป้ายตัวอักษรสีทองแขวนเหนือทางเดิน',room_en='Gold letters on the sign above the corridor.')
    w('Q2-AJ','Q2-EQ'); w('Q2-NJ','Q2-CN')
    P('Y1-GER').update(at='Q2-NJ',note_th='ถึงชั้น 2 ของตึก',note_en='to Floor 2 of the building',room_th='ย้ายมาตึกพิทักษ์ไทย ชั้น 2 ถามห้องที่งานธุรการ',room_en='Moved to Phithak Thai, Floor 2. Please ask the office for the room.')
    # ราษฎร์อนุรักษ์ ชั้น 2: ป้ายหอผู้ป่วยเคมีบำบัดตรงหน้า เลี้ยวซ้ายแล้วเลี้ยวขวา ทางเดินตรงข้ามพื้นไม้ไปวันน่าน ชั้น 2
    X=133.8
    J('J2-J','RAT',2,137,-32,'หน้าป้ายหอผู้ป่วยเคมีบำบัด ชั้น 2','หน้าป้ายเคมีบำบัด','By the Chemotherapy Ward sign, Floor 2','By the Chemotherapy sign')
    J('J2-W','RAT',2,X,-32,'หัวมุมโถงเคมีบำบัด ชั้น 2','หัวมุมโถงเคมีบำบัด','Chemotherapy hall corner, Floor 2','Chemotherapy hall corner')
    J('J2-A','RAT',2,X,-35.5,'หน้าห้องให้ยาเคมีบำบัด ชั้น 2','หน้าห้องให้ยาเคมีบำบัด','Outside the day chemotherapy room','Outside day chemotherapy')
    J('J2-B','RAT',2,X,-41.5,'ทางเดินหอผู้ป่วยเคมีบำบัด ชั้น 2','ทางเดินเคมีบำบัด','Chemotherapy Ward corridor','Chemotherapy corridor')
    w('Q2-J','J2-J'); w('J2-J','J2-W','J2-A','J2-B','N2-C')
    put(G,'J2-CHEMO','RAT',2,(131,-35.5),270); P('J2-CHEMO').update(name_th='ห้องให้ยาเคมีบำบัดผู้ป่วยนอก',short_th='ให้ยาเคมีบำบัด',name_en='One Day Chemotherapy Room',short_en='One Day Chemotherapy',room_th='ประตูหมายเลข 1 กดปุ่มข้างประตูเพื่อเปิด โต๊ะติดต่ออยู่ข้างห้อง',room_en='Door number 1. Press the button beside it to open. The reception desk is next to the room.'); P('J2-CHEMO')['say']+=['ศูนย์เคมีบำบัด']; w('J2-A','J2-CHEMO')
    R('J2-CW','RAT',2,136.5,-41.5,90,'หอผู้ป่วยเคมีบำบัด','หอเคมีบำบัด','Chemotherapy Ward','Chemotherapy Ward','bed',['หอผู้ป่วยเคมีบำบัด','เคมีบำบัด','คีโม','chemotherapy ward'],room_th='ประตูฝั่งขวามือ ถ้ามาจากโต๊ะติดต่อ',room_en='The door is on the right when you come from the reception desk.'); w('J2-B','J2-CW')
    # อาคารรังสี ชั้น 3: เส้นสีบนผนังนำทาง แปลนชั้น 3 บอกช่องประตู
    N[:]=[q for q in N if q['id']!='H2-CATH']; E[:]=[e for e in E if 'H2-CATH' not in (e['from'],e['to'])]   # ย้ายมารังสี ชั้น 3 แล้ว (ผู้ใช้ยืนยัน 1 ม.ค. 2570)
    J('R3-N1','RAD',3,30,33,'หน้าห้องตรวจสมรรถภาพหัวใจ ชั้น 3','หน้าห้องตรวจหัวใจ','Outside the heart test room, Floor 3','Outside the heart test room'); J('R3-N2','RAD',3,25,33,'โถงรอตรวจหัวใจ ชั้น 3','โถงรอตรวจหัวใจ','Heart clinic waiting area, Floor 3','Heart waiting area')
    J('R3-N3','RAD',3,17,33,'หน้า CCU ชั้น 3','หน้า CCU','Outside the CCU, Floor 3','Outside the CCU'); J('R3-N4','RAD',3,14.5,33,'แยกห้องน้ำ อาคารรังสี ชั้น 3','แยกห้องน้ำ','Turn for the toilets, Radiology, Floor 3','Turn for the toilets')
    cut(('R3-CW','R3-SCOPE')); w('R3-SCOPE','R3-N1','R3-N2','R3-N3','R3-N4','R3-CW')
    put(G,'R3-ECHO','RAD',3,(30,35.5),180); P('R3-ECHO').update(name_th='ห้องตรวจสมรรถภาพหัวใจ (ECHO)',room_th='ป้ายห้องปฏิบัติการตรวจสมรรถภาพหัวใจ ก่อนถึงโถงรอ',room_en='Sign: Non-Invasive Cardiology Laboratory, just before the waiting area.'); P('R3-ECHO')['say']+=['สมรรถภาพหัวใจ','วิ่งสายพาน','ni','non-invasive cardiology']; w('R3-N1','R3-ECHO')
    R('R3-CATH','RAD',3,25,37.5,180,'ห้องตรวจสวนหัวใจและหลอดเลือด (Cath Lab)','ห้องสวนหัวใจ','Cardiac Catheterization Laboratory','Cardiac Cath Lab','pulse',['สวนหัวใจ','ห้องสวนหัวใจ','ฉีดสีหัวใจ','บอลลูนหัวใจ','cath lab','cardiac cath'],room_th='ย้ายมาจากตึกชยานันท์ ตามเส้นสีเขียวบนผนัง ประตูอยู่ในโถงรอ',room_en='Moved here from the Chayanan Building. Follow the green line on the wall. The door is in the waiting area.'); w('R3-N2','R3-CATH')
    R('R3-CCU','RAD',3,17,37.5,180,'หอผู้ป่วยวิกฤตหัวใจและหลอดเลือด (CCU)','CCU','Cardiac Care Unit (CCU)','CCU','bed',['ccu','ซีซียู','ไอซียูหัวใจ','วิกฤตหัวใจ','cardiac care unit'],room_th='ตามเส้นสีแดงบนผนัง ถัดจากโถงรอ',room_en='Follow the red line on the wall, just past the waiting area.'); w('R3-N3','R3-CCU')
    R('R3-WC','RAD',3,14.5,37.5,180,'ห้องน้ำ อาคารรังสี ชั้น 3','ห้องน้ำ','Toilets, Radiology, Floor 3','Toilets','wc',['ห้องน้ำ','สุขา','ส้วม','ห้องน้ำรถเข็น','toilet','restroom'],room_th='ข้าง CCU มีห้องน้ำผู้พิการ',room_en='Beside the CCU. An accessible toilet is available.'); w('R3-N4','R3-WC')
    # ประชารักษ์ ชั้น 2-5: ห้องพิเศษอยู่สุดทางเดินฝั่งบันไดขวา ชั้น 2 เห็นเลขห้อง ชั้น 3 เหมือนชั้น 2 และชั้น 4-5 เหมือนกัน (ผู้ใช้ยืนยัน)
    for f,a,b,wd in((2,201,204,'P2-SM'),(3,301,306,'P3-SF'),(4,401,405,'P4-OM'),(5,501,506,'P5-OF')):
        J(f'P{f}-KJ','PRA',f,101.5,-59,f'สุดทางเดินประชารักษ์ ชั้น {f}','สุดทางเดิน',f'End of the Pracharak corridor, Floor {f}','End of the corridor')
        nums=[str(r) for r in range(a,b+1)]
        R(f'P{f}-PV','PRA',f,101.5,-65,0,f'ห้องพิเศษ {a}–{b} ประชารักษ์',f'ห้องพิเศษ {a}–{b}',f'Private Rooms {a}–{b}, Pracharak',f'Private Rooms {a}–{b}','bed',['ห้องพิเศษ','ห้องพิเศษประชารักษ์','private room',*nums],room_th=f'ห้อง {a} อยู่ตรงหน้าสุดทางเดิน เลี้ยวซ้ายแล้วห้องถัดไปอยู่ขวามือ',room_en=f'Room {a} is straight ahead at the end of the corridor. Turn left for the other rooms, on the right.')
        w(f'P{f}-EJ',f'P{f}-KJ',f'P{f}-PV'); q=P(wd); q['say']=[t for t in q['say'] if t not in nums]; q.update(room_th=f'ห้องพิเศษ {a}–{b} อยู่สุดทางเดินอีกฝั่ง เลยบันไดขวา',room_en=f'Private rooms {a}–{b} are at the far end, past the right stairs.')
    for f,i in((4,'P4-OM'),(5,'P5-OF')):
        J(f'P{f}-WJ','PRA',f,77,-59,f'หน้าทางเข้าหอผู้ป่วยกระดูก ชั้น {f}','หน้าหอกระดูก',f'By the orthopedic ward entrance, Floor {f}','By the ward entrance')
        cut((f'P{f}-J',f'P{f}-SJ')); w(f'P{f}-J',f'P{f}-WJ',f'P{f}-SJ'); put(G,i,'PRA',f,(77,-61.5),0); w(f'P{f}-WJ',i)
def er(G):   # แปลนอาคารอุบัติเหตุฉุกเฉิน ชั้น 1-4: x = -72 + แนว A1, y = 24.7 + แนว 1A
    N,E,P,n,w,v=[G[k] for k in('N','E','P','n','w','v')]; B='ER'; OK=dict(note_th='ตำแหน่งจากแปลน',note_en='from the plan')
    def J(i,f,x,y,th,sth,en): n(i,B,f,'junction',(x,y),th,sth,en,en); q=P(i); q['x'],q['y']=x,y
    def R(i,f,x,y,h,th,sth,en,sen,ic,say,**k): n(i,B,f,'poi',(x,y),th,sth,en,sen,h,h,icon=ic,say=say,**k); q=P(i); q['x'],q['y']=x,y
    WC=['ห้องน้ำ','ห้องสุขา','สุขา','ส้วม','เข้าห้องน้ำ','toilet','restroom']
    E[:]=[e for e in E if {e['from'],e['to']}!={'E1-JE','E1-ER'}]
    # ชั้น 1: คนไข้เข้าประตูด้านถนน แล้วเดินอ้อมด้านหลังไปลิฟต์ ไม่ผ่านห้องตรวจ
    P('E1-ER').update(note_th='โถงรอ ประตูฝั่งจุดรับส่ง',note_en='waiting hall by the drop-off',say=[*P('E1-ER')['say'],'night opd'])
    J('E1-HB',1,-54,47,'โถงรอตึกฉุกเฉิน ด้านใน','โถงรอด้านใน','Emergency waiting hall'); J('E1-HD',1,-54,38,'หน้าห้องน้ำ ตึกฉุกเฉิน','หน้าห้องน้ำ','By the toilets'); J('E1-HE',1,-41,38,'ทางเดินไปลิฟต์ ตึกฉุกเฉิน','ทางเดินไปลิฟต์','Corridor to the lifts'); J('E1-HF',1,-41,33,'หัวมุมทางเดินไปลิฟต์','หัวมุมทางเดิน','Corridor corner'); J('E1-HA',1,-64,43,'หน้าห้องยา ตึกฉุกเฉิน','หน้าห้องยา','By the Emergency pharmacy')
    R('E1-PH',1,-61.5,43,0,'ห้องยา ตึกฉุกเฉิน','ห้องยาฉุกเฉิน','Pharmacy, Emergency Building','Emergency Pharmacy','pill',['ห้องยาฉุกเฉิน','รับยาฉุกเฉิน']); R('E1-FIN',1,-67,43,0,'การเงิน ตึกฉุกเฉิน','การเงินฉุกเฉิน','Cashier, Emergency Building','Emergency Cashier','baht',['การเงินฉุกเฉิน','จ่ายเงินฉุกเฉิน'])
    R('E1-WC',1,-54,36,270,'ห้องน้ำ ตึกฉุกเฉิน ชั้น 1','ห้องน้ำ','Toilets, Emergency Building, Floor 1','Toilets','wc',WC,svc='WC')
    w('E1-ER','E1-HB','E1-HD','E1-HE','E1-HF'); w('E1-ER','E1-HA','E1-PH'); w('E1-HA','E1-FIN'); w('E1-HD','E1-WC')
    # บันไดหลัก ข้างโถงลิฟต์ ประตูอยู่คนละด้านในแต่ละชั้น
    for f,x,y,h in((1,-21.5,42,90),(2,-19,44.5,0),(3,-19,44.5,0),(4,-21.5,36,90)):
        n(f'E{f}-ST',B,f,'stairs',(x,y),f'บันได ตึกฉุกเฉิน ชั้น {f}','บันไดฉุกเฉิน',f'Stairs, Emergency Building, Floor {f}','the stairs',h,0); q=P(f'E{f}-ST'); q['x'],q['y'],q['short_th']=x,y,'บันได'
    G['v']('stairs',*[f'E{f}-ST' for f in range(1,5)])   # แปลนชั้น 1-4 มีบันไดหอเดียวกันข้างโถงลิฟต์
    J('E1-K',1,-24,42,'หน้าบันได ตึกฉุกเฉิน','หน้าบันได','By the stairs'); E[:]=[e for e in E if {e['from'],e['to']}!={'E1-LIFT','E1-JE'}]; w('E1-LIFT','E1-K'); w('E1-K','E1-ST'); N[:]=[q for q in N if q['id']!='E1-JE']
    # PMC และศูนย์ส่งต่อ อยู่ห้องประชุมข้างลิฟต์ในแปลน (ผู้ใช้ยืนยัน 31 ธ.ค. 2569 10.27 น.) ใช้ประตูฝั่งทางเชื่อม
    put(G,'E1-PMC',B,1,(-32.5,33),180); q=P('E1-REF'); q['at']='E1-PMC'; [q.pop(k,None) for k in('note_th','note_en','up')]; w('E1-J','E1-PMC','E1-HF')   # คนไข้เดินทางนี้ ไม่ผ่านห้อง ER รถเข็นและเตียงผ่านได้ (ผู้ใช้วาดเส้นฟ้า 31 ธ.ค. 2569 10.37 น.)
    J('E4-K',4,-24,36,'หน้าบันได ตึกฉุกเฉิน ชั้น 4','หน้าบันได','By the stairs'); E[:]=[e for e in E if {e['from'],e['to']}!={'E4-J','E4-HUB'}]; w('E4-J','E4-K','E4-HUB'); w('E4-K','E4-ST')
    # ชั้น 2: หอวิกฤต พาไปถึงประตูทางเข้าผู้ป่วย/ญาติ
    J('E2-A',2,-24,44.5,'ทางเดินหน้าหอวิกฤต ชั้น 2','ทางเดินชั้น 2','Floor 2 corridor'); J('E2-B',2,-38,44.5,'โถงพักคอย ชั้น 2 ตึกฉุกเฉิน','โถงพักคอย','Floor 2 waiting hall'); J('E2-C',2,-38,41,'โถงพักคอย ชั้น 2 ด้านใน','โถงพักคอยด้านใน','Floor 2 waiting hall, inner side')
    put(G,'E2-NICU',B,2,(-23,44.5),180); put(G,'E2-ICU',B,2,(-47.5,41),180); put(G,'E2-BURN',B,2,(-66.5,41),180)
    P('E2-NICU')['x']=-24; P('E2-A')['x']=-26
    R('E2-WC',2,-35.5,41,90,'ห้องน้ำ ตึกฉุกเฉิน ชั้น 2','ห้องน้ำ','Toilets, Emergency Building, Floor 2','Toilets','wc',WC,svc='WC')
    w('E2-HUB','E2-NICU','E2-A','E2-B','E2-C','E2-ICU','E2-BURN'); w('E2-NICU','E2-ST'); w('E2-C','E2-WC')
    # ชั้น 3
    J('E3-A',3,-24,44.5,'ทางเดินชั้น 3 ตึกฉุกเฉิน','ทางเดินชั้น 3','Floor 3 corridor'); put(G,'E3-TR',B,3,(-32,44.5),180); J('E3-B',3,-39,44.5,'โถงพักคอย ชั้น 3 ตึกฉุกเฉิน','โถงพักคอย','Floor 3 waiting hall')
    R('E3-WC',3,-39,39,270,'ห้องน้ำ ตึกฉุกเฉิน ชั้น 3','ห้องน้ำ','Toilets, Emergency Building, Floor 3','Toilets','wc',WC,svc='WC'); R('E3-MT',3,-56.5,44.5,0,'ห้องประชุม ชั้น 3 ตึกฉุกเฉิน','ห้องประชุม','Meeting Rooms, Emergency Building, Floor 3','Meeting Rooms','desk',['ห้องประชุมตึกฉุกเฉิน','ประชุม'],**OK)
    w('E3-HUB','E3-A','E3-TR','E3-B','E3-MT'); w('E3-A','E3-ST'); w('E3-B','E3-WC')
    # ชั้น 4: ออกประตูโถงลิฟต์ด้านทางเชื่อม แล้วไปทางตะวันตก
    J('E4-A',4,-35.5,33,'ทางเดินชั้น 4 ตึกฉุกเฉิน','ทางเดินชั้น 4','Floor 4 corridor'); R('E4-WC',4,-35.5,39,90,'ห้องน้ำ ตึกฉุกเฉิน ชั้น 4','ห้องน้ำ','Toilets, Emergency Building, Floor 4','Toilets','wc',WC,svc='WC'); put(G,'E4-MSO',B,4,(-35.5,45),270)
    w('E4-J','E4-A','E4-WC','E4-MSO')
    for i,t,e in(('E2-ICU','ไอซียูศัลยกรรม','Surgical ICU'),('E2-NICU','ไอซียูประสาท','Neuro ICU'),('E2-BURN','หน่วยไฟไหม้','Burn Unit'),('E3-TR','หออุบัติเหตุ','Trauma Ward'),('E1-PH','ห้องยา','Pharmacy'),('E1-FIN','การเงิน','Cashier')): P(i).update(short_th=t,short_en=e)
    for i in('E1-LIFT','E2-HUB','E3-HUB','E4-HUB'): q=P(i); q.update(type='junction',short_th='โถงลิฟต์',short_en='Lift hall'); [q.pop(k,None) for k in('hub','icon','door_heading')]
    for f in(1,2,3,4): P(f'E{f}-LF').update(short_th='ลิฟต์',short_en='the lift')
ERH={'1':[[-69,41.3,16.6,9.2,'โถงรอฉุกเฉิน','Waiting hall',47.2],[-56,34.9,3.2,6.6],[-25.8,35,4.2,7.8]],'2':[[-50,34.9,15.8,6.3,'โถงพักคอย','Waiting hall',38],[-42,41,7.8,5],[-25.8,35,4.2,7.8]],
 '3':[[-40.3,34.9,10.9,8.2,'โถงพักคอย','Waiting hall',37.5],[-71,42.9,53,3.2],[-25.8,35,4.2,7.8]],'4':[[-25.8,35,4.2,7.8]]}
# โถงโล่งตามแปลน [x,y,กว้าง,ลึก,ไทย,อังกฤษ,ตำแหน่งป้าย y] และช่องเปิดกลางตึก
HALLS={'2':[[77.7,18.4,33,12,'โถงผู้ป่วยนอก ชั้น 2','Floor 2 hall',26.6],[83.7,12.4,12,6.2],[92.8,7,2.9,5.6],[77.7,30.3,20.4,15.3],[98,42.4,15.7,3.2],[110.5,18.4,3.2,27.2],[78.6,45.5,4.9,8.6],[110.7,24.5,6.5,5.9]],
 '3':[[77.7,15.5,30.2,15,'โถงผู้ป่วยนอก ชั้น 3','Floor 3 hall',21.5],[107.8,24.5,9.4,5.9],[77.7,30.4,20.3,14.4],[111,18,2.7,6.8],[70,4.4,7.6,23]],
 '4':[[77.7,24.4,39.4,6.1],[77.7,30.4,20.4,15],[77.7,42.4,36,5.6],[111.1,18,2.6,6.6]],
 '5':[[77.7,24.4,39.4,11.8],[77.7,36,20.7,9.8],[77.7,45.6,5.8,2.8],[113.6,14,2.6,10.6]]}
WELLS={f:[[84.6,31.4,10.2,10.1]] for f in '2345'}
RECT={'IM':(-55.1,-33.9,-11.6,-15.1),'OR':(3.8,-55.1,56.5,-17.6),'Y40':(70.3,-40.4,106.4,-22.4),'PRA':(70.2,-74.5,106.1,-56.6),'NAN':(68.6,-92.8,103.2,-82.8),'WAN':(131.7,-94.4,149.8,-58.6),'NUT':(-2.3,-99.9,63.3,-81.3),'PHA':(.5,-78.4,25.8,-53.4),
 'DEN':(33.1,-76.7,61.6,-62.4),'CHA':(125.1,-10.6,158.5,14.3),'RAT':(124.6,-48.1,164.3,-30.2),'PHI':(140.2,-28.9,177.3,-11.3),'LAU':(70.2,-131,85.3,-114.4),'SHP':(112,-41.7,118.8,-32.3)}
EXTRA={'OR':[(22.6,-17.8,46,-11.9)],'Y40':[(81.4,-43.2,91.4,-40.2),(94,-45,97.8,-40.2)],'PRA':[(78.2,-56.8,91.6,-54.1),(94.2,-56.8,106.1,-51.5)],'NAN':[(80.4,-97,97.8,-92.6)],'WAN':[(126.9,-87.7,131.9,-81.6),(128.6,-79.2,131.9,-65.8)],'PHI':[(137.6,-19.6,140.4,-11.3)]}
def rc(r): return [round(r[0],1),round(r[1],1),round(r[2]-r[0],1),round(r[3]-r[1],1)]
def shape(blds):
    for b in blds:
        i=b['id']
        if i=='ER':
            b['plates']={'*':[[-73,34.2,55.6,33.4],[-42.6,24.2,25.2,10.3]]}; b['halls']=ERH
            for k in b['blocks']:
                if k[1]==30.8: k[1],k[3]=34.2,33.4
            for k in b['parts']:
                if k[:2]==[-71.6,30]: k[1]=34.2
        if i not in RECT: continue
        rs=[rc(RECT[i])]+[rc(r) for r in EXTRA.get(i,[])]; b['plates']={'*':rs}
        fl=b['floors']; b['blocks']=[[*r,0,3 if i=='OR' and not k else fl] for k,r in enumerate(rs)]
        if i=='OR': b['blocks'].append([31.8,-55.1,24.7,37.5,3,4])
def front_yard(N,E,w,n):   # ผู้ใช้ยืนยัน 2 ม.ค. 2570 15.15 น.: หน้า รพ. เดินทะลุได้ตลอดแนว รถเข็นผ่านได้ แต่ไม่แนะนำ เพราะไม่มีหลังคา แดดร้อน และลานหน้าห้องฉุกเฉินเป็นลานโล่ง เดินเข้าตึกฉุกเฉินได้เลย
    next(e for e in E if e['id']=='E-B__O-RF').update(sun=True,extra=60)   # sun = กลางแจ้งยาว บอกผู้ใช้ในรายการทาง และให้ทางในร่มมาก่อน
    w('E-B','E-DROP',outdoor=True); next(e for e in E if e['id']=='E-B__E-DROP')['wide']=6   # wide = ครึ่งความกว้างที่เดินได้ (ม.) ใช้ใน walk.py
    # ทางลาดมีราวจับหน้าอาคารรังสี เริ่มที่มุมตึกฝั่งสิริเวชรักษ์ ขึ้นไปถึงประตูป้ายเลข 1 ใต้กันสาด (รูปหน้างาน 2 ม.ค. 2570 14.51 น.)
    n('R1-RP','O',1,'junction',(59,64),'เชิงทางลาดหน้าอาคารรังสี','เชิงทางลาดหน้ารังสี','Foot of the Radiology ramp','Foot of the ramp'); next(q for q in N if q['id']=='R1-RP').update(x=59,y=64)
    E[:]=[e for e in E if e['id']!='O-LN__N-LN']; w('O-LN','R1-RP','N-LN',outdoor=True); w('R1-RP','R1-OUT',outdoor=True); next(e for e in E if e['id']=='R1-RP__N-LN').update(wheelchair_ok=False,extra=25)   # ถนนช่วงหลังยังมีรถวิ่ง
def strips(N,E,blds,ids,wd):   # พื้นทางเดินตามเส้นทางจริง
    Q={q['id']:q for q in N}; out={}
    for e in E:
        p,q=Q[e['from']],Q[e['to']]
        if e['kind']!='walk' or p.get('floor')!=q.get('floor') or not {p['building'],q['building']}&ids: continue
        if min(abs(p['x']-q['x']),abs(p['y']-q['y']))>.2:
            d=max(1,int(e['distance_m']/2)); r=[[p['x']+(q['x']-p['x'])*k/d-wd,p['y']+(q['y']-p['y'])*k/d-wd,2*wd,2*wd] for k in range(d+1)]
        else: r=[[min(p['x'],q['x'])-wd,min(p['y'],q['y'])-wd,abs(p['x']-q['x'])+2*wd,abs(p['y']-q['y'])+2*wd]]
        out.setdefault(str(p['floor']),[]).extend([[round(v,1) for v in k] for k in r])
    return out
import unicodedata
def tw(t): return 1.8*sum(1 for c in t if unicodedata.category(c) not in('Mn','Cf'))
def labels(N,blds):   # เลือกตำแหน่งป้ายชื่อให้ทับกันน้อยที่สุด ทีละชั้นของแต่ละตึก
    C=[(0,-2.9,'middle'),(0,4.9,'middle'),(2.7,.9,'start'),(-2.7,.9,'end'),(2.3,-1.7,'start'),(2.3,3.6,'start'),(-2.3,-1.7,'end'),(-2.3,3.6,'end'),(-1.6,-2.9,'start'),(1.6,-2.9,'end'),(-1.6,4.9,'start'),(1.6,4.9,'end')]
    hid={b['id'] for b in blds if b.get('hidden')}; H={b['id']:b.get('halls',{}) for b in blds}; PL={b['id']:b['plates'] for b in blds}
    G={}
    for q in N:
        if q.get('x') is None or q.get('at') or q['type'] not in('poi','lift','stairs','entry') or q['building'] in hid or (q.get('when') and all(a for a,_ in q['when'])): continue
        G.setdefault((q['building'],q['floor']),[]).append(q)
    left=[]
    for (b,f),qs in G.items():
        pl=PL[b].get(str(f)) or PL[b]['*']; x0=min(p[0] for p in pl); x1=max(p[0]+p[2] for p in pl)
        def box(q,l):
            w=tw(q['short_th']); x=q['x']+l[0]; y=q['y']+l[1]; a=l[2] if len(l)>2 else 'middle'; s=x-(w/2 if a=='middle' else w if a=='end' else 0); return (s,y-2.7,s+w,y+.7)
        ov=lambda a,b:max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
        icon={q['id']:(q['x']-2,q['y']-2,q['x']+2,q['y']+2) for q in qs}
        fixed=[]
        for h in H[b].get(str(f),[]):
            if len(h)>4: w=tw(h[4])*.85; cx=h[0]+h[2]/2; y=h[6] if len(h)>6 else h[1]+h[3]/2; fixed.append((cx-w/2,y-2.3,cx+w/2,y+.6))
        L={q['id']:tuple(q.get('lab') or (0,-2.9 if q.get('door_heading') in(0,90) else 4.9)) for q in qs}
        def cost(q,l):
            bx=box(q,l); c=sum(ov(bx,box(o,L[o['id']]))*2+ov(bx,icon[o['id']])*2 for o in qs if o is not q)+sum(ov(bx,z)*2 for z in fixed)
            return c+4*max(0,x0-bx[0])+4*max(0,bx[2]-x1)+C.index(l)*.02 if l in C else c+4*max(0,x0-bx[0])+4*max(0,bx[2]-x1)
        for _ in range(6):
            for q in qs:
                now=cost(q,L[q['id']])
                if now<.3: continue
                m=min(C,key=lambda l:cost(q,l))
                if cost(q,m)<now-.05: L[q['id']]=m
        for q in qs:
            q['lab']=[x for x in L[q['id']]]
            c=cost(q,L[q['id']])
            if c>3: left.append((q['id'],round(c,1)))
    print('ป้ายยังทับ',left)
