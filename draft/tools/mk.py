# ร่าง map.json จากแปลนจริง: อาคารรังสี = พิกเซลบนแปลน 110 dpi, สิริเวชรักษ์ = แนวเสา
import json,math
K=25.4/110*400/1000
def px(x,y): return round((x-588)*K,1),round((y-244)*K,1)
def I(q): return round(q[0]),round(q[1])   # ปัดเป็นเมตรเต็ม ละเอียดพอเมื่อเทียบกับความคลาดเคลื่อนของแบบ
X1,YA=71.7,6.4                       # สิริเวชรักษ์: เสาต้นแรก (แนว 1) และแนว A
def gr(c,r): return round(X1+6*(c-1),1),round(YA+6*r,1)   # c = เลขแนวเสา, r: A=0
N=[];E=[];mk=[0]
def n(id,b,f,t,xy,th,sth,en,sen,h=None,sign=None,**k):
    mk[0]+=1; d=dict(id=id,name_th=th,short_th=sth,name_en=en,short_en=sen,floor=f,building=b,type=t,x=I(xy)[0],y=I(xy)[1])
    if h is not None: d['door_heading']=h
    if sign is not None: d['qr']=True; d['sign_heading']=sign
    d.update(k); d['checkpoint_img']=None; d['mark']=mk[0]; N.append(d)
def sv(id,svc,at,th,en,when=None,**k):   # ห้องที่อยู่ ณ จุดหนึ่งในช่วงหนึ่ง
    d=dict(id=id,svc=svc,at=at,name_th=th,short_th=k.pop('short_th',th),name_en=en,short_en=k.pop('short_en',en),type='poi'); 
    if when: d['when']=when
    d.update(k); N.append(d)
OLD=lambda e:[[None,e],['back',None]]
NEW=lambda e:[[e,'back']]
def P(i): return next(q for q in N if q['id']==i)
def w(*ids,**k):
    for a,b in zip(ids,ids[1:]):
        p,q=P(a),P(b); dx,dy=q['x']-p['x'],q['y']-p['y']; assert k.pop('diag',0) or min(abs(dx),abs(dy))<.15,(a,b,dx,dy)
        E.append(dict(id=f'{a}__{b}',**{'from':a,'to':b},kind='walk',distance_m=round(math.hypot(dx,dy),1),heading_deg=round(math.degrees(math.atan2(dx,-dy)))%360,wheelchair_ok=not k.get('step'),closed=False,instruction_th=None,**k))
def v(kind,*ids):
    lift=kind=='lift'
    for i,a in enumerate(ids):
        for b in ids[i+1:]:   # ทุกคู่ชั้นตรงถึงกัน: ขึ้นชั้นเดียวเดินได้ หลายชั้นให้ใช้ลิฟต์
            df=abs(P(a)['floor']-P(b)['floor'])
            E.append(dict(id=f'{a}__{b}',**{'from':a,'to':b},kind=kind,distance_m=0,cost_m=22+2*df if lift else 14 if df==1 else 34*df,seconds=60+8*(df-1) if lift else 28*df,heading_deg=None,wheelchair_ok=lift,closed=False,instruction_th=None))
R='RAD';S='SIRI'; near='ตำแหน่งคร่าวๆ';nen='rough position'; lob='ถึงหน้าลิฟต์';len_='to the lift lobby'
# ---------- อาคารรังสี ชั้น 1
n('R1-MAIN',R,1,'entry',px(977,888),'ทางเข้าหน้าอาคารรังสี','ทางเข้า','Radiology Building Front Entrance','Entrance',180,270,view=90,icon='door',svc='ENTRY',say=['ทางเข้าตึกรังสี','ทางออก','กลับบ้าน','exit','way out'])
n('R1-OUT',R,1,'junction',(36,64),'หน้าอาคารรังสี','หน้าอาคารรังสี','Outside Radiology','Outside Radiology')
n('R1-J1',R,1,'junction',px(1084,888),'โถงต้อนรับ อาคารรังสี','โถงต้อนรับ','Reception hall','Reception hall')
n('R1-DESK',R,1,'poi',px(1084,850),'โถงต้อนรับ อาคารรังสี','โถงต้อนรับ','Reception Hall, Radiology','Reception Hall',270,270,icon='desk',hub=True)
n('R1-BLOOD',R,1,'poi',px(1084,740),'เจาะเลือดผู้ใช้รถเข็น','เจาะเลือดรถเข็น','Blood Draw, Wheelchair or Stretcher','Wheelchair Blood Draw',90,90,icon='tube',open={'12345':['06:30','08:30']},room_th='สำหรับรถเข็นนั่งและเปลนอน จันทร์–ศุกร์ 06.30–08.30 น.',room_en='For wheelchairs and stretchers, Mon–Fri 06:30–08:30.',note_th='อยู่ในโถงนี้',note_en='in this hall',next=[],say=['เจาะเลือดรถเข็น','เจาะเลือดพิเศษ','เจาะเลือดเปลนอน'])
n('R1-JC',R,1,'junction',px(1084,605),'โถงกลาง อาคารรังสี','โถงกลาง','Central hall','Central hall')
n('R1-E',R,1,'junction',px(1176,605),'ประตูข้าง อาคารรังสี','ประตูข้าง','Side door, Radiology','Side door',sign=0,view=90)
n('N-D','N',1,'junction',(62,33),'ถนนระหว่างตึก','ถนนระหว่างตึก','Driveway between the buildings','Driveway')
n('R1-EX','N',1,'junction',px(1328,605),'หน้าประตู 5 สิริเวชรักษ์','หน้าประตู 5','Outside Door 5, Siriwetcharak','Outside Door 5')
n('R1-JS',R,1,'junction',px(1084,575),'หน้าบันได ชั้น 1','หน้าบันได','By the stairs','By the stairs')
n('R1-ST',R,1,'stairs',px(1122,575),'บันได ชั้น 1','บันได','Stairs, Floor 1','Stairs',90,0)
n('R1-LIFT',R,1,'lift',px(1084,530),'ลิฟต์ อาคารรังสี ชั้น 1','ลิฟต์','Lifts, Radiology Building, Floor 1','the lifts',270,270)
n('R1-MAM',R,1,'poi',px(1084,440),'แมมโมแกรม','แมมโมแกรม','Mammogram','Mammogram',270,270,icon='xray',say=['ตรวจเต้านม','เต้านม','mammo'])
n('R1-MRI',R,1,'poi',px(1084,405),'ห้องตรวจ MRI','เอ็มอาร์ไอ','MRI','MRI',0,90,icon='xray',say=['mri','เอ็มอาร์ไอ','คลื่นแม่เหล็ก'])
n('R1-JR',R,1,'junction',px(987,605),'โถงพักคอย ชั้น 1','โถงพักคอย','Waiting hall','Waiting hall')
n('R1-REG',R,1,'poi',px(987,640),'ลงทะเบียนเอกซเรย์','ลงทะเบียน','X-ray Registration','X-ray Registration',180,180,icon='desk',next=['R1-XR'],say=['ลงทะเบียนรังสี','นัดเอกซเรย์','นัดอัลตราซาวด์','นัด ct'])
n('R1-US',R,1,'poi',px(987,437),'อัลตราซาวด์','อัลตราซาวด์','Ultrasound','Ultrasound',270,270,icon='xray',say=['ultrasound','อัลตร้าซาวด์','อัลตราซาวน์','ซาวด์'])
n('R1-JW',R,1,'junction',px(908,605),'มุมที่พักคอย ชั้น 1','มุมที่พักคอย','Waiting area corner','Waiting corner')
n('R1-WC',R,1,'poi',px(652,605),'ห้องน้ำ อาคารรังสี ชั้น 1','ห้องน้ำ','Toilets, Radiology, Floor 1','Toilets',180,180,icon='wc',svc='WC',say=['ห้องน้ำรังสี','ห้องน้ำ','ห้องสุขา','สุขา','ส้วม','เข้าห้องน้ำ','ปวดฉี่','ปวดเยี่ยว','ฉี่','เยี่ยว','toilet','restroom','bathroom','washroom'])
n('R1-JX',R,1,'junction',px(908,769),'หน้าทางเดินเอกซเรย์','ทางเดินเอกซเรย์','X-ray corridor','X-ray corridor')
n('R1-XR',R,1,'poi',px(847,769),'เอกซเรย์','เอกซเรย์','X-ray','X-ray',180,180,icon='xray',next=['S1-FIN'],say=['เอ็กซเรย์','เอกซ์เรย์','เอ็กซ์เรย์','xray','x-ray','ฉายเอกซ','ถ่ายฟิล์ม','ฟิล์มปอด','รังสี','radiology','x ray'])
n('R1-DENT',R,1,'poi',px(793,769),'เอกซเรย์ฟัน','เอกซเรย์ฟัน','Dental X-ray','Dental X-ray',0,0,icon='tooth',say=['dental x-ray'])
n('R1-BMD',R,1,'poi',px(745,769),'ตรวจมวลกระดูก','มวลกระดูก','Bone Density','Bone Density',0,0,icon='xray',say=['bone density','กระดูกพรุน'])
n('R1-CT',R,1,'poi',px(690,769),'ห้องตรวจ CT','ซีทีสแกน','CT Scan','CT Scan',180,180,icon='xray',say=['ct','ซีที','ซีทีสแกน','ct scan'])
n('R1-FLU',R,1,'poi',px(640,769),'ฟลูออโรสโคปี','ฟลูออโร','Fluoroscopy','Fluoroscopy',0,0,icon='xray',say=['กลืนแป้ง','สวนแป้ง'])
w('R1-OUT','R1-MAIN','R1-J1','R1-DESK','R1-BLOOD','R1-JC','R1-JS','R1-LIFT','R1-MAM','R1-MRI'); w('R1-JS','R1-ST'); w('R1-JC','R1-E'); w('R1-E','N-D','R1-EX',outdoor=True); n('R1-CW',R,1,'junction',(0,33),'ปากทางเชื่อมไปตึกฉุกเฉิน','ทางเชื่อมตึกฉุกเฉิน','Link to Emergency','Link to Emergency',sign=0,view=270); w('R1-JC','R1-JR','R1-JW','R1-WC','R1-CW'); w('R1-JR','R1-REG'); w('R1-JR','R1-US'); w('R1-JW','R1-JX','R1-XR','R1-DENT','R1-BMD','R1-CT','R1-FLU')
# ---------- อาคารรังสี ชั้น 3
n('R3-LIFT',R,3,'lift',px(1084,530),'ลิฟต์ อาคารรังสี ชั้น 3','ลิฟต์','Lifts, Radiology Building, Floor 3','the lifts',270,270)
n('R3-JS',R,3,'junction',px(1084,575),'หน้าบันได ชั้น 3','หน้าบันได','By the stairs','By the stairs')
n('R3-ST',R,3,'stairs',px(1122,575),'บันได ชั้น 3','บันได','Stairs, Floor 3','Stairs',90,0)
n('R3-JC',R,3,'junction',px(1084,605),'โถงกลาง ชั้น 3','โถงกลาง','Central hall','Central hall')
n('R3-SCOPE',R,3,'poi',px(1002,605),'ศูนย์ส่องกล้อง','ส่องกล้อง','Endoscopy Center','Endoscopy',0,0,icon='eye',say=['ส่องกล้อง','ส่องกระเพาะ','ส่องลำไส้','endoscopy','scope'])
n('R3-E',R,3,'junction',px(1176,605),'ปากทางเชื่อม ชั้น 3','ทางเชื่อม','Link bridge, Floor 3','Link bridge',sign=0,view=90)
n('R3-EX',R,3,'junction',px(1328,605),'ปลายทางเชื่อม ชั้น 3','ปลายทางเชื่อม','Far end of link, Floor 3','Far end of link')
w('R3-LIFT','R3-JS','R3-JC','R3-SCOPE'); w('R3-JS','R3-ST'); w('R3-JC','R3-E','R3-EX')
# ---------- อาคารรังสี ชั้น 4
n('R4-LIFT',R,4,'lift',px(1084,530),'ลิฟต์ อาคารรังสี ชั้น 4','ลิฟต์','Lifts, Radiology Building, Floor 4','the lifts',270,270)
n('R4-ST',R,4,'stairs',px(1117,530),'บันได ชั้น 4','บันได','Stairs, Floor 4','Stairs',90,0)
n('R4-JB',R,4,'junction',px(1117,605),'โถงกลาง ชั้น 4','โถงกลาง','Central hall','Central hall')
n('R4-JS',R,4,'junction',px(1065,605),'หน้าห้องแล็บ ชั้น 4','หน้าห้องแล็บ','By the laboratory','By the laboratory')
n('R4-LAB',R,4,'poi',px(990,605),'ห้องเจาะเลือด','เจาะเลือด','Blood Draw, Laboratory','Blood Draw',180,180,icon='tube',room_th='จันทร์–เสาร์ เริ่ม 06.30 น. อาทิตย์และวันหยุด เริ่ม 08.30 น.',room_en='From 06:30 Mon–Sat, 08:30 Sundays and holidays.',next=['R1-XR','S1-MED'],say=['เจาะเลือด','ตรวจเลือด','เอาเลือด','ห้องเลือด','ห้องแล็บ','ห้องแลบ','แล็บ','แลบ','lab','ห้องปฏิบัติการ','ส่งเลือด','เทคนิคการแพทย์','blood test','blood','laboratory'])
n('R4-DONOR',R,4,'poi',px(1084,505),'บริจาคเลือด','บริจาคเลือด','Blood Donation','Blood Donation',0,0,icon='drop',say=['บริจาคโลหิต','ธนาคารเลือด','blood donation','donate blood'])
n('R4-JM',R,4,'junction',px(1065,728),'ทางเดินหน้าห้องประชุม','ทางเดินห้องประชุม','Conference corridor','Conference corridor')
n('R4-WC',R,4,'poi',px(1065,752),'ห้องน้ำ อาคารรังสี ชั้น 4','ห้องน้ำ','Toilets, Radiology, Floor 4','Toilets',90,90,icon='wc')
n('R4-MEET',R,4,'poi',px(880,728),'ห้องประชุมบุญยงค์ วงศ์รักมิตร','ห้องประชุมบุญยงค์','Boonyong Conference Room','Conference Room',180,180,icon='desk',say=['ห้องประชุมบุญยงค์','บุญยงค์'])
n('R4-E',R,4,'junction',px(1176,605),'ปากทางเชื่อม ชั้น 4','ทางเชื่อม','Link bridge, Floor 4','Link bridge',sign=0,view=90)
n('R4-EX',R,4,'junction',px(1328,605),'ปลายทางเชื่อม ชั้น 4','ปลายทางเชื่อม','Far end of link, Floor 4','Far end of link')
w('R4-LIFT','R4-ST','R4-JB','R4-JS','R4-LAB'); w('R4-DONOR','R4-LIFT'); w('R4-JB','R4-E','R4-EX'); w('R4-JS','R4-JM','R4-WC'); w('R4-JM','R4-MEET')
v('lift','R1-LIFT','R3-LIFT','R4-LIFT'); v('stairs','R1-ST','R3-ST','R4-ST')
# ---------- สิริเวชรักษ์ ชั้น 1 (แนวเสา)
Y=33.3
def s(x,y): return round(x,1),round(y,1)
def lobby(f):
    n(f'S{f}-W',S,f,'junction',s(X1,px(0,605)[1]),f'ประตูฝั่งทางเชื่อม ชั้น {f}','ประตูทางเชื่อม',f'Link door, Floor {f}','Link door',**({'sign':0,'view':90} if f in(1,4,5) else {}))
    n(f'S{f}-LIFT',S,f,'lift',s(X1+3,px(0,605)[1]),f'ลิฟต์ สิริเวชรักษ์ ชั้น {f}','ลิฟต์',f'Lifts, Siriwetcharak Building, Floor {f}','the lifts',0,180)
    w(f'S{f}-W',f'S{f}-LIFT')
yy=px(0,605)[1]; lobby(1)
n('S1-JP',S,1,'junction',s(80.7,yy),'หน้าโถงลิฟต์ ชั้น 1','หน้าโถงลิฟต์','Outside the lift lobby','Outside the lift lobby')
n('S1-PHARM',S,1,'poi',s(80.7,YA+15),'ห้องยา','ห้องยา','Pharmacy','Pharmacy',270,270,icon='pill',svc='PHARM',when=OLD('opd'),next=['S1-ENTRY'],say=['รับยา','เอายา','จ่ายยา','ห้องจ่ายยา','เภสัช','ซื้อยา','pharmacy','medicine','medication','drugstore'])
n('S1-FIN',S,1,'poi',s(80.7,YA+8.5),'การเงิน','การเงิน','Cashier','Cashier',270,270,icon='baht',svc='FIN',when=OLD('opd'),next=['S1-PHARM'],say=['จ่ายเงิน','ชำระเงิน','จ่ายตังค์','จ่ายตัง','จ่ายสตางค์','จ่ายค่ายา','ค่ารักษา','ใบเสร็จ','แคชเชียร์','cashier','payment','pay','billing','receipt'])
n('S1-JE',S,1,'junction',s(86,yy),'กลางโถงผู้ป่วยนอก','กลางโถง','Outpatient hall','Outpatient hall')
n('S1-SCR',S,1,'poi',s(86,YA+32),'จุดคัดกรอง','จุดคัดกรอง','Screening','Screening',90,90,icon='desk',svc='SCR',when=OLD('opd'),note_th=near,note_en=nen,next=['R4-LAB','S1-MED'],say=['คัดกรอง','โอพีดี','opd','ผู้ป่วยนอก','ซักประวัติ','วัดความดัน','screening','outpatient'])
n('S1-INFO',S,1,'poi',s(86,YA+36.5),'ประชาสัมพันธ์','ประชาสัมพันธ์','Information','Information',90,90,icon='desk',svc='INFO',when=OLD('opd'),say=['สอบถาม','ถามทาง','ลูกค้าสัมพันธ์','ศูนย์บริการลูกค้าสัมพันธ์','ร้องเรียน','information','customer service'],room_th='รวมศูนย์บริการลูกค้าสัมพันธ์ ใกล้ประตูหน้าตึก',room_en='Customer service is here too, near the front door.')
n('S1-ENTRY',S,1,'entry',s(86,YA+43),'ทางเข้าสิริเวชรักษ์','ทางเข้า','Siriwetcharak Entrance','Entrance',180,270,view=0,icon='door',svc='ENTRY',shut_only=True,when=OLD('opd'),say=['ประตูหน้า','หน้าโรงพยาบาล','ทางออกตึกสิริ','entrance'])
n('S1-JC',S,1,'junction',s(98.7,yy),'กลางตึก ชั้น 1','กลางตึก','Middle of the building','Middle of the building')
n('S1-WC',S,1,'poi',s(98.7,YA+7),'ห้องน้ำ สิริเวชรักษ์ ชั้น 1','ห้องน้ำ','Toilets, Siriwetcharak, Floor 1','Toilets',0,0,icon='wc',svc='WC',shut_only=True,when=OLD('opd'),say=['ห้องน้ำ','ห้องสุขา','สุขา','ส้วม','เข้าห้องน้ำ','ปวดฉี่','ปวดเยี่ยว','ฉี่','เยี่ยว','toilet','restroom','bathroom','washroom'])
n('S1-REC',S,1,'poi',s(100.5,yy),'ห้องบัตร','ห้องบัตร','Registration','Registration',0,0,icon='desk',svc='REC',when=OLD('opd'),say=['ทำบัตร','เวชระเบียน','ประวัติผู้ป่วย','medical records','records','registration'])
n('S1-JG',S,1,'junction',s(110,yy),'ฝั่งตะวันออก ชั้น 1','ฝั่งตะวันออก','East side','East side')
n('S1-MED',S,1,'poi',s(113.7,YA+15),'คลินิกอายุรกรรม 1 และ 4','อายุรกรรม','Internal Medicine 1 and 4','Internal Medicine',90,90,icon='desk',svc='MED',when=OLD('opd'),note_th=near,note_en=nen,next=['S1-FIN','S1-PHARM'],say=['อายุรกรรม','หมออายุรกรรม','เบาหวาน','ความดัน','internal medicine'])
n('S1-GP',S,1,'poi',s(86,15),'ตรวจโรคทั่วไป','โรคทั่วไป','General Practice','General Practice',0,0,icon='desk',svc='GP',when=OLD('opd'),note_th=near,note_en=nen,next=['S1-PHARM'],say=['gp','จีพี','โรคทั่วไป','ตรวจทั่วไป','general practice'],room_th='ห้องตรวจ 101\u2060–\u2060109',room_en='Exam rooms 101–109.')
SH=dict(shut=[['opd','back']])
n('S1-KIOSK',S,1,'poi',s(86,57),'ตู้กดบัตรคิว หน้าตึก','ตู้คิว','Queue Kiosk, Front','Queue Kiosk',90,90,icon='desk',room_th='มี 4 ตู้ เปิด 06.00 น.',room_en='4 kiosks, from 06:00.',next=['R4-LAB','S1-MED'],say=['ตู้คิว','บัตรคิว','กดบัตร','คีออส','kiosk'])
n('S1-OUT',S,1,'junction',(86,64),'หน้าสิริเวชรักษ์','หน้าสิริเวชรักษ์','Outside Siriwetcharak','Outside Siriwetcharak')
n('S1-XA',S,1,'junction',s(86,47),'โถงหน้าทางเข้า','โถงหน้าทางเข้า','Hall by the entrance','Hall by the entrance'); n('S1-XC',S,1,'junction',s(98.7,47),'โถงตรวจทั่วไป ทางไปโถงอายุรกรรม','ทางเชื่อม 2 โถง','General hall, way to the medicine hall','Link between the halls'); n('S1-XB',S,1,'junction',s(110,47),'โถงฝั่งอายุรกรรม ใกล้ประตูหน้า','โถงฝั่งอายุรกรรม','Internal Medicine hall','Internal Medicine hall')   # สองโถงเชื่อมกันตรงนี้ที่เดียว (ผู้ใช้วาดเส้นแดง 31 ธ.ค. 2569 03.30 น.)
w('S1-LIFT','S1-JP','S1-JE',**SH); w('S1-REC','S1-JC',**SH); w('S1-JP','S1-PHARM','S1-FIN',**SH); w('S1-JE','S1-SCR','S1-INFO','S1-XA','S1-ENTRY',**SH); w('S1-XA','S1-XC','S1-XB',**SH); w('S1-JC','S1-XC',**SH); w('S1-JC','S1-WC',**SH); pass; n('S1-GJ',S,1,'junction',s(90,15),'โถงหน้าห้องตรวจโรคทั่วไป','โถงหน้าห้องตรวจ','Hall by General Practice','Hall by General Practice')
# โถงโล่งหน้าห้องยา ระหว่างห้องยากับห้องน้ำ (ผู้ใช้วาดในภาพ 31 ธ.ค. 2569 03.19 น. ตรงกับแปลนที่เป็นพื้นที่นั่งรอ)
n('S1-HL',S,1,'junction',s(90,21),'โถงผู้ป่วยนอก ชั้น 1','โถง','Outpatient hall','Hall'); n('S1-JH',S,1,'junction',s(90,yy),'กลางโถงผู้ป่วยนอก ฝั่งห้องยา','กลางโถง','Outpatient hall, pharmacy side','Hall')
w('S1-GJ','S1-GP','S1-FIN',**SH); w('S1-GJ','S1-HL','S1-JH',**SH); w('S1-JE','S1-JH','S1-JC',**SH); w('S1-HL','S1-PHARM',**SH)
w('S1-ENTRY','S1-KIOSK','S1-OUT'); n('O-J','O',1,'junction',(67,64),'ลานหน้าโรงพยาบาล','ลานหน้า รพ.','Front yard','Front yard')
n('O-GATE','O',1,'entry',(67,78),'ประตูหน้าโรงพยาบาล','ประตูหน้า รพ.','Hospital Front Gate','Front Gate',0,view=0,icon='door',gate=True,say=['ประตูหน้า','หน้าโรงพยาบาล','ถนนวรวิชัย','ริมถนน','front gate'])
w('S1-OUT','O-J','R1-OUT',outdoor=True); w('O-J','O-GATE',outdoor=True)
# บันไดสิริเวชรักษ์ ชั้น 1-5 ตรงข้ามลิฟต์ (ผู้ใช้วาดในภาพ 31 ธ.ค. 2569 03.23 น. ตรงกับแปลน FL-1)
# ---------- สิริเวชรักษ์ ชั้น 2-5: ยังไม่มีแปลน พาไปถึงหน้าลิฟต์ก่อน
for f in (2,3,4,5):
    lobby(f); n(f'S{f}-HUB',S,f,'poi',s(80.7,yy),f'หน้าลิฟต์ ชั้น {f}',f'คลินิก ชั้น {f}' if f in(2,3) else f'ห้องต่างๆ ชั้น {f}',f'Lift lobby exit, Floor {f}',f'Floor {f}',90,None,icon='desk',hub=True,lobby=True); w(f'S{f}-LIFT',f'S{f}-HUB')
for f in range(1,6): n(f'S{f}-ST',S,f,'stairs',s(X1+3,yy+3),f'บันได สิริเวชรักษ์ ชั้น {f}','บันได',f'Stairs, Siriwetcharak Building, Floor {f}','the stairs',180,0); w(f'S{f}-LIFT',f'S{f}-ST')
v('stairs',*[f'S{f}-ST' for f in range(1,6)])
L_=dict(note_th=lob,note_en=len_)
def fl(f,id,svc,th,en,ic,say,when=None,room=None,ren=None,**k): sv(f'S{f}-{id}',svc,f'S{f}-HUB',th,en,when,icon=ic,say=say,**({'room_th':room,'room_en':ren} if room else {}),**{**L_,**k})
EYE=['หมอตา','ตรวจตา','จักษุ','eye']; EN=['หูคอจมูก','หมอหู','ear','nose','throat','ent']; KID=['คลินิกเด็ก','หมอเด็ก','กุมาร','เด็ก','pediatric','children']; OB=['สูตินรีเวช','สูติ','นรีเวช','ฝากครรภ์','ฝากท้อง','ตั้งครรภ์','women','antenatal']
MD=['อายุรกรรม','หมออายุรกรรม','เบาหวาน','ความดัน','internal medicine']; GPs=['gp','จีพี','โรคทั่วไป','ตรวจทั่วไป','general practice']; PH=['รับยา','เอายา','จ่ายยา','ห้องจ่ายยา','เภสัช','ซื้อยา','pharmacy','medicine','medication','drugstore']
fl(2,'EYE','EYE','คลินิกตา','Eye Clinic','eye',EYE)
fl(2,'ENT','ENT','คลินิกหู คอ จมูก','Ear, Nose and Throat','desk',EN,OLD('women'))
fl(2,'PED','PED','คลินิกเด็ก','Children Clinic','desk',KID,OLD('ped'))
fl(2,'OBG','OBG','สูติ-นรีเวช และฝากครรภ์','Women and Antenatal','desk',OB,OLD('women'))
fl(2,'PHARM','PH2','ห้องยา ชั้น 2','Pharmacy, Floor 2','pill',['ห้องยาชั้น 2'])
fl(2,'FIN','FIN2','การเงิน ชั้น 2','Cashier, Floor 2','baht',['การเงินชั้น 2'],OLD('opd'))
fl(3,'ORT','ORT','คลินิกกระดูกและข้อ','Orthopedics','desk',['กระดูก','ออร์โธ','หมอกระดูก','ปวดข้อ','ortho','bone'])
fl(3,'SUR','SUR','คลินิกศัลยกรรม','Surgery Clinic','desk',['ศัลยกรรม','ศัลย์','หมอผ่าตัด','surgery'])
fl(3,'URO','URO','คลินิกทางเดินปัสสาวะ','Urology Clinic','desk',['คลินิกปัสสาวะ','ทางเดินปัสสาวะ','ระบบปัสสาวะ','ศัลยกรรมทางเดินปัสสาวะ','ยูโร','ต่อมลูกหมาก','นิ่ว','หมอนิ่ว','urology','uro','prostate','kidney stone'],short_th='ปัสสาวะ')
fl(3,'ESWL','ESWL','สลายนิ่ว','Kidney Stone ESWL','desk',['สลายนิ่ว','eswl'])
for k,th,en,ic,say,ev in (('EYE','SMC ตา','SMC Eye','eye',['คลินิกพิเศษตา','smcตา','smceye','smcจักษุ','ตานอกเวลา','หมอตานอกเวลา'],None),('ENT','SMC หู คอ จมูก','SMC ENT','desk',['คลินิกพิเศษหูคอจมูก','smcหูคอจมูก','smcent','หูคอจมูกนอกเวลา'],'women'),('OBG','SMC สูติ-นรีเวช','SMC Women','desk',['คลินิกพิเศษสูติ','smcสูติ','smcนรีเวช','smcฝากครรภ์','smcob','smcgyne','สูตินอกเวลา','นรีเวชนอกเวลา'],'women'),('PED','SMC เด็ก','SMC Children','desk',['คลินิกพิเศษเด็ก','smcเด็ก','smcped','เด็กนอกเวลา','หมอเด็กนอกเวลา','คลินิกเด็กนอกเวลา'],'ped')):
    fl(2,'SMC'+k,'SMC'+k,th,en,ic,say,OLD(ev) if ev else None,'เปิด 16.30–20.00 น.','Open 16:30–20:00.',note_th='เปิด 16.30–20.00 น.',note_en='16:30–20:00',open=['16:30','20:00'])
fl(3,'SMC','SMC','คลินิกพิเศษ SMC สาขาอื่น','SMC, Other Specialties','desk',['smc','เอสเอ็มซี','คลินิกพิเศษ','คลินิกนอกเวลา','หมอนอกเวลา'],None,'ที่ OPD ศัลยกรรม เปิด 16.30–20.00 น.','At the Surgery Clinic, 16:30–20:00.',note_th='เปิด 16.30–20.00 น.',note_en='16:30–20:00',open=['16:30','20:00'])
fl(3,'STONE','STONE','คลินิกวิจัยนิ่ว','Stone Research Clinic','desk',['วิจัยนิ่ว'])
fl(2,'SSO','SSO','งานประกันสังคม','Social Security Desk','desk',['ประกันสังคม','ประกันสุขภาพ','สิทธิการรักษา','social security'])
fl(4,'ADM','ADM','กลุ่มอำนวยการ','Administration','desk',['อำนวยการ','ผู้อำนวยการ'])
fl(4,'MT4','MT4','ห้องประชุมนางพญาเสือโคร่ง','Meeting Room, Floor 4','desk',['นางพญาเสือโคร่ง'])
fl(5,'MT5','MT5','ห้องประชุม ชั้น 5','Meeting Rooms, Floor 5','desk',['พุทธมนต์โชติคุณ','เสี้ยวดอกขาว','ชมพูภูคา','ภูฟ้า'],OLD('ped'),shut_only=True)
fl(5,'HED','HED','สุขศึกษา','Health Education','desk',['เวชนิทัศน์'])
fl(5,'PED','PED','คลินิกเด็ก','Children Clinic','desk',KID,NEW('ped'),'ห้องพระครู','Phrakhru Room',next=['S5-PHARM'])
fl(5,'MED','MED','คลินิกอายุรกรรม 1 และ 4','Internal Medicine 1 and 4','desk',MD,NEW('opd'),'ห้องพระครู','Phrakhru Room',short_th='อายุรกรรม',next=['S5-PHARM'])
fl(5,'GP','GP','ตรวจโรคทั่วไป','General Practice','desk',GPs,NEW('opd'),'ห้องภูฟ้า','Phu Fa Room',next=['S5-PHARM'])
fl(5,'PHARM','PHARM','ห้องยา','Pharmacy','pill',PH,NEW('opd'),'ห้องชมพูภูคา','Chomphu Phu Kha Room')
fl(5,'OBG','OBG','สูติ-นรีเวช และฝากครรภ์','Women and Antenatal','desk',OB,NEW('women'),'ห้องเสี้ยวดอกขาว','Siao Dok Khao Room',next=['S5-PHARM'])
fl(5,'ENT','ENT','คลินิกหู คอ จมูก','Ear, Nose and Throat','desk',EN,NEW('women'),next=['S5-PHARM'])
HALL=dict(note_th='โถงต้อนรับ',note_en='reception hall')
sv('R1-SCR','SCR','R1-DESK','จุดคัดกรอง','Screening',NEW('opd'),icon='desk',next=['R4-LAB','S5-MED'],say=['คัดกรอง','โอพีดี','opd','ผู้ป่วยนอก','ซักประวัติ','วัดความดัน','screening','outpatient'],**HALL)
sv('R1-INFO','INFO','R1-DESK','ประชาสัมพันธ์','Information',NEW('opd'),icon='desk',say=['สอบถาม','ถามทาง','information'],**HALL)
sv('R1-REC','REC','R1-DESK','ห้องบัตร','Registration',NEW('opd'),icon='desk',next=['R4-LAB'],say=['ทำบัตร','เวชระเบียน','ประวัติผู้ป่วย','medical records','registration'],**HALL)
sv('R1-GPW','GPW','R1-DESK','ตรวจผู้ใช้รถเข็น','Wheelchair Patients Clinic',NEW('opd'),icon='desk',say=['ตรวจรถเข็น'],**HALL)
# ---------- ทางเชื่อมด้านหลัง ตึกฉุกเฉิน อายุรกรรม อาคารจอดรถ (ตำแหน่งจากรูปโมเดล)
n('W-C','W',1,'junction',(-10,33),'แยกทางเชื่อม','แยกทางเชื่อม','Link junction','Link junction')
n('W-X','W',1,'junction',(-10,-13),'แยกไปอาคารจอดรถ','แยกอาคารจอดรถ','Turn for the car park','Turn for the car park',sign=0,view=270)
n('W-N','W',1,'junction',(-10,-30),'หน้าตึกอายุรกรรม','หน้าตึกอายุรกรรม','By Internal Medicine','By Internal Medicine')
n('W-RD','W',1,'junction',(-10,16),'ทางเข้าจากถนนหน้าบุญยงค์','ทางเข้าหน้าบุญยงค์','Way in from the Boonyong road','Way in from the road')
n('E1-J','ER',1,'junction',(-24,33),'ประตูตึกฉุกเฉิน','ประตูตึกฉุกเฉิน','Emergency Building door','Emergency Building door')
n('E1-LIFT','ER',1,'poi',(-24,40),'โถงลิฟต์ ตึกฉุกเฉิน','โถงลิฟต์ฉุกเฉิน','Lift Hall, Emergency Building','Lift hall',270,270,icon='lift',hub=True)
n('E1-JE','ER',1,'junction',(-24,49),'ทางเดินในตึกฉุกเฉิน','ทางเดินฉุกเฉิน','Corridor, Emergency Building','Corridor')
n('E1-ER','ER',1,'poi',(-67,49),'ห้องฉุกเฉิน','ห้องฉุกเฉิน','Emergency Department','Emergency',90,90,icon='drop',note_th='โถงรอด้านทิศตะวันตก',note_en='west waiting hall',say=['อุบัติเหตุ','er'])
# ประตูฉุกเฉิน: แปลนทางเชื่อม (หัวข้อทางเข้าผู้ป่วย ER) และประกาศเปิดอาคาร 26 มิ.ย. 2566
n('E-GATE','F',1,'entry',(-94,78),'ประตู 1 (ทางเข้าฉุกเฉิน)','ประตู 1','Gate 1, Emergency entrance','Gate 1',0,view=0,icon='door',gate=True,say=['ประตู 1','ประตูหนึ่ง','gate 1','ประตูฉุกเฉิน','ทางเข้าฉุกเฉิน','ประตูห้องฉุกเฉิน','emergency gate'])
n('E-A','F',1,'junction',(-94,70),'ถนนเข้าตึกฉุกเฉิน','ถนนเข้าฉุกเฉิน','Emergency driveway','Emergency driveway')
n('E-W','F',1,'junction',(-94,49),'ทางลาดเข้าตึกฉุกเฉิน','ทางลาดฉุกเฉิน','Ramp to the Emergency Building','Emergency ramp')
n('E-SW','F',1,'junction',(-94,16),'หัวมุมถนนหน้าอาคารจอดรถ','หัวมุมอาคารจอดรถ','Road corner by the car park','Car park corner')
n('E-CP','F',1,'junction',(-79,16),'ถนนหน้าอาคารจอดรถ','ถนนหน้าอาคารจอดรถ','Road in front of the car park','Car park road')
n('E-B','F',1,'junction',(-79,70),'มุมหน้าตึกฉุกเฉิน','มุมตึกฉุกเฉิน','Corner of the Emergency Building','Emergency corner')
n('E-DROP','F',1,'junction',(-79,49),'จุดส่งผู้ป่วยฉุกเฉิน','จุดส่งผู้ป่วย','Emergency drop-off','Drop-off')
n('O-RF','O',1,'junction',(36,70),'ทางหน้าอาคารรังสี','ทางหน้ารังสี','Road by Radiology','Road by Radiology')
sv('E1-PMC','PMC','E1-LIFT','คลินิกพิเศษ PMC','PMC Premium Clinic',icon='desk',short_th='PMC',short_en='PMC',open={'12345':['08:30','16:30']},room_th='ห้องรับรอง PMC ชั้น 1 ตึกฉุกเฉิน จันทร์–ศุกร์ 08.30–16.30 น. โทร 054-719150',room_en='PMC lounge, Floor 1, Emergency Building. Mon–Fri 08:30–16:30. Tel 054-719150.',note_th='ถึงโถงลิฟต์',note_en='to the lift hall',say=['pmc','พีเอ็มซี','พรีเมียม','คลินิกพิเศษในเวลา','premium'])
n('I1-DOOR','IM',1,'poi',(-16,-30),'ตึกอายุรกรรม','ตึกอายุรกรรม','Internal Medicine Building','Internal Medicine',270,270,icon='bed',note_th='ถึงประตูตึก',note_en='to the entrance',say=['หอผู้ป่วยอายุรกรรม','medical ward'])
n('C1-DOOR','CAR',1,'poi',(-79,8),'อาคารจอดรถ','อาคารจอดรถ','Car Park','Car Park',0,0,icon='car',room_th='ชั้น 1–2 สำหรับผู้ป่วยและญาติ ชั้น 3–5 สำหรับบุคลากร จอดเกิน 10 ชั่วโมง คิด 200 บาทต่อครั้ง',room_en='Floors 1–2 for patients and relatives, Floors 3–5 for staff. Over 10 hours: 200 baht each time.',note_th='ถึงประตูตึก',note_en='to the entrance',say=['ที่จอดรถ','จอดรถ','ลานจอดรถ','parking','car park'])
w('R1-CW','W-C'); w('W-C','E1-J','E1-LIFT'); w('E1-LIFT','E1-JE'); w('E1-JE','E1-ER',cost_m=160); w('E-GATE','E-A','E-W','E-DROP','E1-ER',outdoor=True); w('E-W','E-SW','E-CP','C1-DOOR',outdoor=True); w('E-A','E-B','O-RF','R1-OUT',outdoor=True); w('W-C','W-RD','W-X','W-N','I1-DOOR'); n('E-BY','F',1,'junction',(-35,16),'ถนนหน้าบุญยงค์บริรักษ์','ถนนหน้าบุญยงค์','Road in front of Boonyong Borirak','Boonyong road'); n('B1-DOOR','F',1,'poi',(-35,10),'บุญยงค์บริรักษ์ และกาแฟบ้าน\u2060ลุง\u2060หมอ','บุญยงค์บริรักษ์','Boonyong Borirak and Ban Lung Mor Coffee','Boonyong Borirak',0,0,icon='door',room_th='ป้ายพิทักษ์ไทยข้างร้าน เป็นป้ายเก่าที่นำมาประดับ',room_en='The old Phithak Thai sign here is a decoration. This is the Boonyong Borirak building.',note_th='ถึงหน้าตึก',note_en='to the front',say=['บุญยงค์บริรักษ์','อาคารอนุรักษ์','บ้านลุงหมอ','กาแฟบ้านลุงหมอ','lung mor'])
w('E-BY','B1-DOOR',outdoor=True); w('E-BY','W-RD',outdoor=True)   # รถเข็นผ่านได้ (ผู้ใช้ยืนยัน 30 ธ.ค. 2569) ประตูกระจกหลังตึก ER เฉพาะเจ้าหน้าที่ คนไข้เข้าผ่าน ER เท่านั้น จึงไม่ต่อทาง
# ถนนรอบตึกฉุกเฉินไปอาคารจอดรถ: เห็นถนนจากรูปหน้าตึก ส่วนทางเข้าอาคารจอดรถยังไม่มีรูป
n('E-N','F',1,'junction',(-79,24),'มุมหลังตึกฉุกเฉิน','มุมหลังตึกฉุกเฉิน','Rear corner of the Emergency Building','Rear corner')
n('E-NE','F',1,'junction',(-63,16),'ถนนหลังตึกฉุกเฉิน','ถนนหลังฉุกเฉิน','Road behind the Emergency Building','Rear road')
w('E-DROP','E-N','E-CP','E-NE','E-BY',outdoor=True)
# ---------- ทางเดินกลางไปกลุ่มหอผู้ป่วย: ตำแหน่งจากรูปโมเดล ทางตามรูปหน้างาน 30 ธ.ค. 2569 (จุด 1 2 4 7) เส้นที่มี check คือยังไม่มีรูป
def j(id,xy,th,sth,en,h): n(id,'N',1,'junction',xy,th,sth,en,en,sign=h,view=h)
j('N-M',(62,15),'ปากทางเดินกลาง','ปากทางเดินกลาง','Start of the central walkway',0)
n('N-T','N',1,'junction',(62,11),'หัวบันไดทางเดินกลาง','หัวบันได','Top of the walkway steps','Top of the steps')
n('N-V','N',1,'junction',(68,11),'ระเบียงข้างสิริเวชรักษ์','ระเบียงสิริเวชรักษ์','Terrace by Siriwetcharak','Terrace')
def pp(id,b,xy,th,sth,en,sen,h,ic,say,**k): n(id,b,1,'poi',xy,th,sth,en,sen,h,h,icon=ic,say=say,**k)
pp('N-CAFE','N',(62,4),'กาแฟฮักน่าน','กาแฟฮักน่าน','Hug Nan Coffee','Hug Nan Coffee',90,'desk',['ร้านกาแฟ','กาแฟ','coffee','cafe'])
pp('N-SHOP','N',(62,-4),'ร้านค้าสวัสดิการ ข้างกาแฟฮักน่าน','ร้านค้าสวัสดิการ','Welfare Shop by Hug Nan Coffee','Welfare Shop',90,'desk',['ร้านค้า','สหกรณ์','มินิมาร์ท','ซื้อของ','shop'])
j('N-B',(62,-13),'แยกไปฉุกเฉิน อายุรกรรม และอาคารจอดรถ','แยกฉุกเฉิน อายุรกรรม','Turn for Emergency, Internal Medicine and the car park',0)
n('N-OS','N',1,'junction',(62,-20),'หน้าบันไดตึกผ่าตัด ชั้น 1','หน้าบันไดตึกผ่าตัด','By the Operating Theatre stairs','By the stairs')
j('N-O',(62,-23),'แยกไปตึกผ่าตัด','แยกตึกผ่าตัด','Turn for the Operating Theatre Building',0)
j('N-Y',(62,-37),'แยกไปตึก 40 ปี ประชารักษ์ วันน่าน','แยกตึก 40 ปี','Turn for the 40th Anniversary, Pracharak and Wan Nan buildings',0)
j('N-R',(77,-56),'ทางแยกหน้าประชารักษ์','หน้าประชารักษ์','Junction by Pracharak',0)
j('N-U',(66,-96),'แยกไปอาคารโภชนาการ','แยกโภชนาการ','Turn for the Nutrition Building',0)
def dr(id,b,xy,th,sth,en,h,ic,say): n(id,b,1,'poi',xy,th,sth,en,en,h,h,icon=ic,note_th='ถึงประตูตึก',note_en='to the entrance',say=say)
dr('O1-DOOR','OR',(53,-23),'ตึกผ่าตัด','ตึกผ่าตัด','Operating Theatre Building',270,'door',['อาคารผ่าตัด']); P('O1-DOOR').update(room_th='ลงทางลาดลายเหลืองดำ เข้าโถงใต้ตึก',room_en='Go down the yellow and black striped ramp into the hall.')
n('Y1-J','Y40',1,'junction',(77,-37),'โถงใต้ตึก 40 ปี','โถงตึก 40 ปี','Ground hall, 40th Anniversary Building','Ground hall')
for f in range(1,6): n(f'Y{f}-LIFT','Y40',f,'lift',(77,-41),f'ลิฟต์ ตึก 40 ปี ชั้น {f}','ลิฟต์ตึก 40 ปี',f'Lift, 40th Anniversary Building, Floor {f}','the lift',90,90)
for f in range(1,6): n(f'P{f}-LIFT','PRA',f,'lift',(77,-64),f'ลิฟต์ ประชารักษ์ ชั้น {f}','ลิฟต์ประชารักษ์',f'Lifts, Pracharak Building, Floor {f}','the lifts',270,270)
pp('Y1-MED2','Y40',(85,-37),'คลินิกอายุรกรรม 2 และโรคหัวใจ','อายุรกรรม 2','Internal Medicine 2 and Heart Clinic','Medicine 2',180,'desk',['อายุรกรรม 2','โรคหัวใจ','หมอหัวใจ','คลินิกหัวใจ','heart','cardiology'],room_th='เคาน์เตอร์ช่อง 1–2 พบเภสัชกรห้อง 6',room_en='Counters 1–2. Pharmacist in Room 6.')
sv('Y1-GER','Y1-GER','Y1-MED2','คลินิกผู้สูงอายุ','Geriatric Clinic',icon='desk',say=['ผู้สูงอายุ','คลินิกสูงวัย','คนแก่','geriatric','elderly'],room_th='อยู่ในโถงเดียวกับอายุรกรรม 2',room_en='In the same hall as Internal Medicine 2.')
dr('Y1-DOOR','Y40',(70,-37),'ตึก 40 ปี','ตึก 40 ปี','40th Anniversary Building',90,'bed',['อาคาร 40 ปี','40ปี','สี่สิบปี'])
dr('P1-DOOR','PRA',(77,-61),'ตึกประชารักษ์','ประชารักษ์','Pracharak Building',0,'bed',['ประชารักษ์'])
dr('V1-DOOR','WAN',(133,-56),'ตึกวันน่านสันติสุข','วันน่านสันติสุข','Wan Nan Santisuk Building',90,'bed',['วันน่าน','วนส'])
dr('U1-DOOR','NUT',(57,-96),'อาคารโภชนาการ','โภชนาการ','Nutrition Building',270,'door',['โรงอาหาร','โรงครัว'])
CK=dict()   # จุดที่ยังไม่ได้ตรวจให้ใส่ check=True (ผู้ใช้ยืนยันว่ารถเข็นผ่านได้ครบทุกจุด 31 ธ.ค. 2569)
w('N-D','N-M'); w('N-M','N-T',step=4); w('N-T','N-CAFE','N-SHOP','N-B','N-OS','N-O','N-Y','Y1-DOOR','Y1-J','Y1-LIFT','N-R','P1-DOOR','P1-LIFT'); w('Y1-J','Y1-MED2')
# ชั้น 3 เดินทะลุกัน ห้องผ่าตัด 40 ปี ประชารักษ์ (รูปหน้างาน 30 ธ.ค. 2569 21.46-21.49 น.)
n('O3-OR','OR',3,'poi',(54,-26),'ห้องผ่าตัด ชั้น 3','ห้องผ่าตัด','Operating Rooms, Floor 3','Operating Rooms',270,270,icon='door',note_th='ถึงหน้าประตู',note_en='to the door',say=['ห้องผ่าตัด','operating room'],room_th='ญาติรอที่ม้านั่งริมทางเดิน นอกเขตห้องผ่าตัด',room_en='Relatives wait on the corridor benches, outside the operating area.')
n('N3-O','N',3,'junction',(62,-26),'ทางเดินหน้าห้องผ่าตัด','หน้าห้องผ่าตัด','Corridor by the operating rooms','By the operating rooms')
n('N3-Y','N',3,'junction',(62,-37),'แยกไปตึก 40 ปี ชั้น 3','แยกตึก 40 ปี','Turn for the 40th Anniversary Building','40th Anniversary turn')
n('Y3-J','Y40',3,'junction',(77,-37),'โถงตึก 40 ปี ชั้น 3','โถงตึก 40 ปี','Hall, 40th Anniversary Building','Hall')
pp('Y3-PP','Y40',(82,-37),'หอผู้ป่วยหลังคลอด','หลังคลอด','Postpartum Ward','Postpartum',180,'bed',['หลังคลอด','postpartum'],room_th='มีห้องพิเศษ 301–304',room_en='Private rooms 301–304.'); N[-1]['floor']=3
n('N3-R','N',3,'junction',(77,-56),'แยกประชารักษ์ กับวันน่าน ชั้น 3','แยกไปวันน่าน','Turn for Wan Nan, Floor 3','Wan Nan turn')
n('N3-A','N',3,'junction',(108,-56),'โถงบันไดกลางทาง ชั้น 3','โถงบันได','Stair hall, Floor 3','Stair hall')
n('N3-B','N',3,'junction',(108,-61),'ทางเดินไปวันน่าน ชั้น 3','ทางเดินไปวันน่าน','Corridor to Wan Nan, Floor 3','Corridor to Wan Nan')
n('N3-C','N',3,'junction',(137,-61),'ที่นั่งพักหน้าวันน่าน ชั้น 3','ที่นั่งพักหน้าวันน่าน','Seating by Wan Nan, Floor 3','Seating by Wan Nan')
pp('V3-URO','WAN',(137,-91),'หอผู้ป่วยทางเดินปัสสาวะ','หอผู้ป่วยปัสสาวะ','Urology Ward','Urology Ward',0,'bed',['หอผู้ป่วยศัลยกรรมทางเดินปัสสาวะ','หอผู้ป่วยศัลยกรรมระบบทางเดินปัสสาวะ','หอผู้ป่วยยูโร','urology ward']); N[-1]['floor']=3
pp('P3-SF','PRA',(77,-71),'หอผู้ป่วยศัลยกรรมหญิง','ศัลยกรรมหญิง','Female Surgical Ward','Female Surgical',0,'bed',['ศัลยกรรมหญิง','ศัลย์หญิง','female surgical'],room_th='มีห้องพิเศษ 301–306',room_en='Private rooms 301–306.'); N[-1]['floor']=3
for f in (3,): n(f'Y{f}-JS','Y40',f,'junction',(72,-37),f'หน้าบันไดตึก 40 ปี ชั้น {f}','หน้าบันได 40 ปี','By the 40th Anniversary stairs','By the stairs')
# ลิฟต์วันน่าน ชั้น 1-5 ซ้ายมือเลยบันได (ผนังกระเบื้องน้ำตาลในรูปชั้น 3 ผู้ใช้ยืนยัน 30 ธ.ค. 2569)
for f in range(1,6):
    n(f'V{f}-LJ','WAN',f,'junction',(137,-81),f'หน้าลิฟต์วันน่าน ชั้น {f}','หน้าลิฟต์วันน่าน','By the Wan Nan lift','By the lift')
    n(f'V{f}-LIFT','WAN',f,'lift',(134,-81),f'ลิฟต์ วันน่าน ชั้น {f}','ลิฟต์วันน่าน',f'Lift, Wan Nan Building, Floor {f}','the lift',0,0); w(f'V{f}-LJ',f'V{f}-LIFT')
v('lift',*[f'V{f}-LIFT' for f in range(1,6)])
w('O3-OR','N3-O','N3-Y','Y3-JS','Y3-J','Y3-LIFT','N3-R','P3-LIFT'); w('Y3-J','Y3-PP'); n('V3-JS','WAN',3,'junction',(137,-66),'หน้าบันไดวันน่าน ชั้น 3','หน้าบันไดวันน่าน','By the Wan Nan stairs','By the stairs'); w('N3-R','N3-A','N3-B','N3-C','V3-JS','V3-LJ','V3-URO')
# ชั้น 2 และ 4 ผังทางเดินแบบเดียวกับชั้น 3 (ผู้ใช้ยืนยัน 30 ธ.ค. 2569) หน้าหน่วยในตึกผ่าตัดยังไม่มีรูป จึงใส่ check
for f in (2,4):
    n(f'N{f}-O','N',f,'junction',(62,-26),f'ทางเดินหน้าตึกผ่าตัด ชั้น {f}','หน้าตึกผ่าตัด','Corridor by the Operating Theatre Building','By the Operating Theatre Building')
    n(f'N{f}-Y','N',f,'junction',(62,-37),f'แยกไปตึก 40 ปี ชั้น {f}','แยกตึก 40 ปี','Turn for the 40th Anniversary Building','40th Anniversary turn')
    n(f'Y{f}-J','Y40',f,'junction',(77,-37),f'โถงตึก 40 ปี ชั้น {f}','โถงตึก 40 ปี','Hall, 40th Anniversary Building','Hall')
    n(f'N{f}-R','N',f,'junction',(77,-56),f'แยกประชารักษ์ กับวันน่าน ชั้น {f}','แยกไปวันน่าน',f'Turn for Wan Nan, Floor {f}','Wan Nan turn')
    n(f'N{f}-A','N',f,'junction',(108,-56),f'โถงบันไดกลางทาง ชั้น {f}','โถงบันได',f'Stair hall, Floor {f}','Stair hall')
    n(f'N{f}-B','N',f,'junction',(108,-61),f'ทางเดินไปวันน่าน ชั้น {f}','ทางเดินไปวันน่าน',f'Corridor to Wan Nan, Floor {f}','Corridor to Wan Nan')
    n(f'N{f}-C','N',f,'junction',(137,-61),f'ที่นั่งพักหน้าวันน่าน ชั้น {f}','ที่นั่งพักหน้าวันน่าน',f'Seating by Wan Nan, Floor {f}','Seating by Wan Nan')
    n(f'Y{f}-JS','Y40',f,'junction',(72,-37),f'หน้าบันไดตึก 40 ปี ชั้น {f}','หน้าบันได 40 ปี','By the 40th Anniversary stairs','By the stairs')
    if f==2: pp('Y2-LR','Y40',(80,-37),'ห้องคลอด','ห้องคลอด','Labor Room','Labor Room',180,'bed',['คลอด','labor','delivery'],note_th='ข้างบันได',note_en='next to the stairs'); N[-1]['floor']=2
    w(f'N{f}-O',f'N{f}-Y',f'Y{f}-JS',f'Y{f}-J',f'Y{f}-LIFT',f'N{f}-R',f'P{f}-LIFT'); w(f'N{f}-R',f'N{f}-A',f'N{f}-B',f'N{f}-C')
def un(id,b,f,xy,th,sth,en,h,ic,say): pp(id,b,xy,th,sth,en,en,h,ic,say); N[-1]['floor']=f
# ชั้น 2 หน้าตึกผ่าตัด (รูปหน้างาน 30 ธ.ค. 2569 22.07 น.): ประตูป้ายห้องผ่าตัด ชั้น 2 ไตเทียมและโรคไตอยู่ในประตูเดียวกัน (ผู้ใช้ยืนยัน)
un('O2-OR','OR',2,(54,-26),'ห้องผ่าตัด ชั้น 2','ห้องผ่าตัด','Operating Rooms, Floor 2',270,'door',['ห้องผ่าตัดชั้น 2','ห้องผ่าตัด','operating room'])
un('O2-HD','OR',2,(48,-26),'ไตเทียม (ฟอกเลือด)','ไตเทียม','Hemodialysis',0,'drop',['ฟอกไต','ล้างไต','ฟอกเลือด','ไตเทียม','dialysis'])
N[-1].update(room_th='แจ้งเจ้าหน้าที่ก่อนเข้า',room_en='Please tell the staff before you go in.')
un('D2-DENT','DEN',2,(62,-69),'คลินิกทันตกรรม','ทันตกรรม','Dental Clinic',0,'tooth',['ทันตกรรม','ทำฟัน','หมอฟัน','ถอนฟัน','ปวดฟัน','ขูดหินปูน','dental','dentist'])
sv('O2-KID','O2-KID','O2-HD','คลินิกโรคไต','Kidney Clinic',icon='desk',room_th='แจ้งเจ้าหน้าที่ก่อนเข้า',room_en='Please tell the staff before you go in.',say=['โรคไต','หมอไต','kidney','nephrology'])
# ชั้น 4 อาคารผ่าตัด (รูปหน้างานและป้ายหน้าลิฟต์ 30 ธ.ค. 2569 23.22-23.24 น.) ประตูทั้งสองหออยู่ขวามือเมื่อเข้าจากทางเดิน
un('O4-NICU','OR',4,(48,-26),'หอผู้ป่วยวิกฤตเด็กและทารกแรกเกิด (NICU)','NICU','Neonatal Intensive Care Unit (NICU)',0,'bed',['nicu','เอ็นไอซียู','ไอซียูเด็ก','ทารกวิกฤต','วิกฤตเด็ก'])
un('O4-SNB','OR',4,(43,-26),'หอผู้ป่วยทารกแรกเกิดป่วย','ทารกแรกเกิดป่วย','Sick Newborn Unit',0,'bed',['ทารกแรกเกิดป่วย','ทารกป่วย','เด็กแรกเกิด','sick newborn'])
un('V2-PAL','WAN',2,(137,-91),'หอผู้ป่วยชีวาภิบาล','หอผู้ป่วยชีวาภิบาล','Palliative Care Ward',0,'bed',['ชีวาภิบาล','สถานชีวาภิบาล','ชีวาบาล','palliative'])
sv('V2-CAPD','V2-CAPD','V2-PAL','ล้างไตทางหน้าท้อง (CAPD)','Peritoneal Dialysis (CAPD)',icon='drop',say=['ล้างไต','ล้างไตทางช่องท้อง','capd','ซีเอพีดี'])
un('V4-ENT','WAN',4,(137,-91),'หอผู้ป่วยหู คอ จมูก และตา','หอหูคอจมูก ตา','ENT and Eye Ward',0,'bed',['หอผู้ป่วยหูคอจมูก','หอผู้ป่วยตา','โสตศอนาสิก','ent ward'])
w('N2-O','O2-OR'); w('N2-Y','D2-DENT')
# บันไดข้างห้องผ่าตัด: รูปชั้น 2 และ 3 เห็นทั้งขึ้นและลง
for f in (2,3,4):
    n(f'N{f}-OS','N',f,'junction',(62,-22),f'หน้าบันไดตึกผ่าตัด ชั้น {f}','หน้าบันไดตึกผ่าตัด','By the Operating Theatre stairs','By the stairs')
    n(f'O{f}-ST','OR',f,'stairs',(56,-22),f'บันได ตึกผ่าตัด ชั้น {f}','บันไดตึกผ่าตัด',f'Stairs, Operating Theatre Building, Floor {f}','the stairs',270,0); w(f'N{f}-O',f'N{f}-OS',f'O{f}-ST')
# ชั้น 1 ผู้ใช้ยืนยันว่าบันไดถึง ตำแหน่งบนทางเดินกลางยังไม่มีรูป
n('O1-ST','OR',1,'stairs',(56,-20),'บันได ตึกผ่าตัด ชั้น 1','บันไดตึกผ่าตัด','Stairs, Operating Theatre Building, Floor 1','the stairs',270,0); w('N-OS','O1-ST')   # รูปหน้างาน 30 ธ.ค. 2569 23.20 น.: ซ้ายมือถัดจากแยกทางเชื่อม
# ทางเชื่อมตึกผ่าตัด กับสิริเวชรักษ์ ชั้น 2 และ 3 (รูปหน้างาน 30 ธ.ค. 2569 22.25 น. และผู้ใช้ยืนยัน) ช่วงในตึกสิริเวชรักษ์ยังไม่มีรูป
for f in (2,3):
    n(f'N{f}-SC','N',f,'junction',(62,12),f'หัวมุมทางเชื่อมสิริเวชรักษ์ ชั้น {f}','หัวมุมทางเชื่อม','Corner of the link to Siriwetcharak','Link corner')
    n(f'S{f}-ND',S,f,'junction',(70,12),f'ประตูทางเชื่อมตึกผ่าตัด ชั้น {f}','ประตูทางเชื่อม','Door to the Operating Theatre link','Link door')
    if f==2: n('N2-LB','N',2,'junction',(62,-13),'แยกทางเชื่อมไปอายุรกรรม ชั้น 2','แยกไปอายุรกรรม','Turn for Internal Medicine','Turn for Internal Medicine')
    w(f'N{f}-OS',*(['N2-LB'] if f==2 else []),f'N{f}-SC',f'S{f}-ND')   # รถเข็นผ่านได้ตลอด (ผู้ใช้ยืนยัน 30 ธ.ค. 2569)
# ทิศตามที่ผู้ใช้บอก: ชั้น 2 ออกลิฟต์ ขวา ขวา ตรงเล็กน้อย ซ้าย / ชั้น 3 ออกลิฟต์ ซ้าย ซ้าย ผ่านหน้า OPD ศัลย์ ซ้าย
n('S2-NJ',S,2,'junction',(72,12),'หัวมุมทางเดินด้านหลัง ชั้น 2','หัวมุมด้านหลัง','Rear corridor corner','Rear corner'); w('S2-ND','S2-NJ','S2-W')
# ชั้น 3 ทางขวาของลิฟต์เป็นกำแพง (ผู้ใช้ยืนยัน 30 ธ.ค. 2569) จึงเอาจุดนี้ออก ต้องอ้อมซ้ายไปออกประตูหลังลิฟต์
N[:]=[q for q in N if q['id']!='S3-W']; E[:]=[e for e in E if 'S3-W' not in (e['from'],e['to'])]
P('S2-W').update(name_th='ข้างลิฟต์ ชั้น 2',short_th='ข้างลิฟต์',name_en='Beside the lifts, Floor 2',short_en='Beside the lifts')
n('S3-NJ',S,3,'junction',(81,12),'ทางเดินด้านหลัง ชั้น 3','ทางเดินด้านหลัง','Rear corridor','Rear corridor')
n('S3-OPDS',S,3,'poi',(81,23),'หน้า OPD ศัลย์','OPD ศัลย์','Surgery Clinic area','Surgery Clinic',0,0,icon='desk',hub=True); w('S3-ND','S3-NJ','S3-OPDS','S3-HUB')
for q in N:
    if q['id'] in ('S3-SUR','S3-SMC'):
        q['at']='S3-OPDS'
        if q['id']=='S3-SUR': q['note_th'],q['note_en']='ถึงหน้า OPD','to the clinic front'
# ทางเชื่อมข้างห้องผ่าตัด ชั้น 2 ไปอายุรกรรม 7 ชั้น (รูปหน้างาน 30 ธ.ค. 2569 22.25-22.29 น.) มีแค่ชั้น 1 กับ 2 เส้นทางเหมือนกัน สุดทางเลี้ยวขวา
n('W2-X','W',2,'junction',(-10,-13),'สุดทางเชื่อม ชั้น 2','สุดทางเชื่อม','End of the link walkway','End of the link')
n('W2-N','W',2,'junction',(-10,-30),'หน้าตึกอายุรกรรม ชั้น 2','หน้าตึกอายุรกรรม','By Internal Medicine','By Internal Medicine')
n('I2-DOOR','IM',2,'junction',(-16,-30),'ประตูอายุรกรรม ชั้น 2','ประตูอายุรกรรม','Internal Medicine door, Floor 2','Internal Medicine door')
for f in range(1,8):
    n(f'I{f}-J','IM',f,'junction',(-23,-30),f'โถงลิฟต์อายุรกรรม ชั้น {f}','โถงลิฟต์อายุรกรรม','Internal Medicine lift hall','Lift hall')
    n(f'I{f}-LIFT','IM',f,'lift',(-23,-34),f'ลิฟต์ อายุรกรรม ชั้น {f}','ลิฟต์อายุรกรรม',f'Lift, Internal Medicine Building, Floor {f}','the lift',180,0); w(f'I{f}-J',f'I{f}-LIFT')
v('lift',*[f'I{f}-LIFT' for f in range(1,8)]); w('I1-DOOR','I1-J')
# บันไดอายุรกรรม ชั้น 1-7 ประตูเหล็กซ้ายมือตอนเข้าตึก (รูปชั้น 2 และผู้ใช้ยืนยัน 30 ธ.ค. 2569)
for f in range(1,8): n(f'I{f}-ST','IM',f,'stairs',(-23,-26),f'บันได อายุรกรรม ชั้น {f}','บันไดอายุรกรรม',f'Stairs, Internal Medicine Building, Floor {f}','the stairs',0,180); w(f'I{f}-J',f'I{f}-ST')
v('stairs',*[f'I{f}-ST' for f in range(1,8)])
un('I2-SM','IM',2,(-30,-30),'หอผู้ป่วยกึ่งวิกฤตอายุรกรรม','กึ่งวิกฤต','Semi Medical ICU',270,'bed',['กึ่งวิกฤต','กึ่งวิกฤติ','หลอดเลือดสมอง','โรคหลอดเลือดสมอง','สโตรก','stroke','semi icu'])
w('N2-LB','W2-X','W2-N','I2-DOOR','I2-J','I2-SM')
v('stairs','O1-ST','O2-ST','O3-ST','O4-ST')
n('O4-IN','OR',4,'junction',(53,-26),'ประตูทางเข้า NICU','ประตูทางเข้า NICU','Door to the NICU corridor','Door to the NICU corridor')
n('O1-J','OR',1,'junction',(37,-23),'โถงชั้น 1 ตึกผ่าตัด','โถงตึกผ่าตัด','Ground hall, Operating Theatre Building','Ground hall')
n('O4-J','OR',4,'junction',(37,-26),'สุดทางเดิน NICU','สุดทางเดิน NICU','End of the NICU corridor','End of the corridor')
# ลิฟต์และบันไดหน้าลิฟต์ของตึกผ่าตัด ขึ้นจากโถงชั้น 1 ไปชั้น 4 (ผู้ใช้ยืนยัน) ชั้น 3 เปิดเข้าเขตห้องผ่าตัด จึงไม่ให้แวะ
for f in (1,4):
    n(f'O{f}-LJ','OR',f,'junction',(37,-20),f'หน้าลิฟต์ตึกผ่าตัด ชั้น {f}','หน้าลิฟต์ตึกผ่าตัด','By the Operating Theatre lifts','By the lifts')
    n(f'O{f}-LIFT','OR',f,'lift',(34,-20),f'ลิฟต์ ตึกผ่าตัด ชั้น {f}','ลิฟต์ตึกผ่าตัด',f'Lift, Operating Theatre Building, Floor {f}','the lift',90,270)
    n(f'O{f}-IS','OR',f,'stairs',(40,-20),f'บันไดหน้าลิฟต์ ตึกผ่าตัด ชั้น {f}','บันได',f'Stairs by the lift, Operating Theatre Building, Floor {f}','the stairs by the lift',270,90)
    w(f'O{f}-J',f'O{f}-LJ',f'O{f}-LIFT',**(CK if f==1 else {})); w(f'O{f}-LJ',f'O{f}-IS',**(CK if f==1 else {}))
# ชั้น 2 คนไข้ฟอกไตขึ้นลิฟต์นี้จากโถงชั้น 1 ได้ (ผู้ใช้ยืนยัน 30 ธ.ค. 2569) ทางจากลิฟต์ไปไตเทียมวางตามแบบชั้น 4 ยังไม่มีรูป
n('O2-J','OR',2,'junction',(37,-26),'ทางเดินไตเทียม ชั้น 2','ทางเดินไตเทียม','Hemodialysis corridor','Hemodialysis corridor')
n('O2-LJ','OR',2,'junction',(37,-20),'หน้าลิฟต์ตึกผ่าตัด ชั้น 2','หน้าลิฟต์ตึกผ่าตัด','By the Operating Theatre lifts','By the lifts')
n('O2-LIFT','OR',2,'lift',(34,-20),'ลิฟต์ ตึกผ่าตัด ชั้น 2','ลิฟต์ตึกผ่าตัด','Lift, Operating Theatre Building, Floor 2','the lift',90,270)
w('O2-LIFT','O2-LJ','O2-J','O2-HD'); w('O2-OR','O2-HD',cost_m=60)   # cost สูงเพื่อไม่ให้คนอื่นตัดผ่าน
v('lift','O1-LIFT','O2-LIFT','O4-LIFT'); n('O2-IS','OR',2,'stairs',(40,-20),'บันไดหน้าลิฟต์ ตึกผ่าตัด ชั้น 2','บันได','Stairs by the lift, Operating Theatre Building, Floor 2','the stairs by the lift',270,90); w('O2-LJ','O2-IS'); v('stairs','O1-IS','O2-IS','O4-IS')   # ป้ายหน่วยไตเทียม ชั้น 2 ที่บันได (รูป 31 ธ.ค. 2569)
w('N4-O','O4-IN'); w('O4-IN','O4-NICU',cost_m=60)   # cost สูงเพื่อไม่ให้คนอื่นเดินตัดผ่านหน้า NICU
w('O4-NICU','O4-SNB','O4-J')
for f in (2,4): n(f'V{f}-JS','WAN',f,'junction',(137,-66),f'หน้าบันไดวันน่าน ชั้น {f}','หน้าบันไดวันน่าน','By the Wan Nan stairs','By the stairs')
w('N2-C','V2-JS','V2-LJ','V2-PAL'); w('N4-C','V4-JS','V4-LJ','V4-ENT')
# บันไดวันน่าน ชั้น 1-4 อยู่ขวามือตรงทางเข้าหอ (รูปชั้น 3 และผู้ใช้ยืนยัน 30 ธ.ค. 2569) ชั้น 1 ยังไม่มีรูป
n('V1-J','WAN',1,'junction',(137,-56),'หน้าตึกวันน่าน ชั้น 1','หน้าวันน่าน','Outside Wan Nan','Outside Wan Nan')
n('V1-JS','WAN',1,'junction',(137,-66),'หน้าบันไดวันน่าน ชั้น 1','หน้าบันไดวันน่าน','By the Wan Nan stairs','By the stairs')
for f in range(1,5): n(f'V{f}-ST','WAN',f,'stairs',(141,-66),f'บันไดหน้า วันน่าน ชั้น {f}','บันไดหน้าวันน่าน',f'Front Stairs, Wan Nan, Floor {f}','the front stairs',90,0)
w('V1-DOOR','V1-J','V1-JS','V1-ST'); w('V1-JS','V1-LJ')   # ชั้น 1 ประชารักษ์ วันน่าน และทางไปนันทะ รถเข็นผ่านได้ตลอด (ผู้ใช้ยืนยัน 30 ธ.ค. 2569)
for f in (2,3,4): w(f'V{f}-JS',f'V{f}-ST')
v('stairs',*[f'V{f}-ST' for f in range(1,5)])
# บันไดอีกตัวหลังลิฟต์วันน่าน ตรงข้ามประตูห้องตรวจจิตเวช ชั้น 1-4 (ผู้ใช้ยืนยัน 31 ธ.ค. 2569 ยังไม่มีรูป)
for f in range(1,5):
    n(f'V{f}-BJ','WAN',f,'junction',(137,-86),f'หน้าบันไดหลังลิฟต์วันน่าน ชั้น {f}','หน้าบันไดหลังลิฟต์','By the stairs behind the Wan Nan lift','By the stairs behind the lift')
    n(f'V{f}-BS','WAN',f,'stairs',(134,-86),f'บันไดหลังลิฟต์ วันน่าน ชั้น {f}','บันไดหลังลิฟต์วันน่าน',f'Stairs behind the lift, Wan Nan, Floor {f}','the stairs behind the lift',270,90); w(f'V{f}-LJ',f'V{f}-BJ',f'V{f}-BS')
v('stairs',*[f'V{f}-BS' for f in range(1,5)])
W5={2:'V2-PAL',3:'V3-URO',4:'V4-ENT'}
E[:]=[e for e in E if e['id'] not in [f'V{f}-LJ__{q}' for f,q in W5.items()]]
for f,q in W5.items(): w(f'V{f}-BJ',q)
# ชั้น 3 ศัลยกรรมหญิงไปห้องยาผู้ป่วยใน (รูปหน้างาน 30 ธ.ค. 2569 21.58-22.00 น. ตามเส้นเขียวบนพื้น)
n('P3-J','PRA',3,'junction',(77,-69),'หน้าหอศัลยกรรมหญิง ชั้น 3','หน้าหอศัลยกรรมหญิง','By the Female Surgical Ward','By the ward')
n('N3-W','N',3,'junction',(63,-69),'สุดทางเดินประชารักษ์ ชั้น 3','สุดทางเดินประชารักษ์','End of the Pracharak corridor','End of the corridor',sign=270,view=270)
n('N3-U','N',3,'junction',(63,-96),'ลานพื้นไม้หน้าอาคารโภชนาการ ชั้น 3','ลานพื้นไม้','Wooden deck, Floor 3','Wooden deck')
n('U3-J','NUT',3,'junction',(56,-96),'ทางเข้าอาคารโภชนาการ ชั้น 3','ทางเข้าโภชนาการ','Nutrition Building, Floor 3','Nutrition, Floor 3')
pp('U3-PH','NUT',(36,-96),'ห้องยาผู้ป่วยใน (รับยากลับบ้าน)','ห้องยาผู้ป่วยใน','Inpatient Pharmacy','Inpatient Pharmacy',0,'pill',['ห้องยาผู้ป่วยใน','ห้องจ่ายยาผู้ป่วยใน','รับยากลับบ้าน','ยากลับบ้าน','ห้องยาใน','inpatient pharmacy'],room_th='เสียบใบนำทางที่ช่อง แล้วนั่งรอเรียกชื่อ ห้องรอรับยาอยู่ติดกัน',room_en='Put your slip in the slot and wait for your name. The waiting room is next door.',next=['U3-PAY']); N[-1]['floor']=3
pp('U3-PAY','NUT',(26,-96),'ห้องชำระเงินผู้ป่วยใน','ชำระเงินผู้ป่วยใน','Inpatient Cashier','Inpatient Cashier',0,'baht',['ชำระเงินผู้ป่วยใน','การเงินผู้ป่วยใน','จ่ายเงินผู้ป่วยใน','ค่ารักษาผู้ป่วยใน','ประทับตราใบรับรองแพทย์','inpatient cashier'],room_th='มาหลังรับยาแล้ว สำหรับผู้ป่วยเบิกได้ หรือมีค่าใช้จ่ายเพิ่ม เช่น ค่าห้องพิเศษ และประทับตราใบรับรองแพทย์',room_en='Come after collecting medicine: for reimbursement, extra charges such as a private room, and to stamp medical certificates.'); N[-1]['floor']=3
w('P3-LIFT','P3-J','P3-SF'); n('P3-SJ','PRA',3,'junction',(70,-69),'หน้าบันไดประชารักษ์ ชั้น 3','หน้าบันไดซ้ายประชารักษ์','By the left Pracharak stairs','By the left stairs'); w('P3-J','P3-SJ','N3-W','N3-U','U3-J','U3-PH'); w('U3-PH','U3-PAY')
n('N3-N','N',3,'junction',(63,-102),'ทางเชื่อมไปนันทรัตนาคาร ชั้น 3','ทางเชื่อมนันทรัตนาคาร','Link to Nantharattanakhan','Link, Floor 3')
for f in (2,3,4):
    pp(f'T{f}-PRI','NAN',(74,-102),f'ห้องพิเศษนันทรัตนาคาร ชั้น\u00a0{f}','ห้องพิเศษนันทรัตนาคาร',f'Nantharattanakhan Private Rooms, Floor {f}',f'Private Rooms, Floor {f}',90,'bed',['นันทรัตนาคาร','นันทะ','ตึกพิเศษ','ห้องพิเศษ','private room'],room_th=f'ห้อง {f}01\u2060–\u2060{f}08'+(' เข้าประตูแล้วเจอห้อง 308 ก่อน ห้องอยู่ฝั่งขวา จุดพยาบาลอยู่ข้างลิฟต์' if f==3 else ''),room_en=f'Rooms {f}01–{f}08.'+(' Room 308 comes first, rooms on the right. The nurse station is by the lift.' if f==3 else '')); N[-1]['floor']=f
    n(f'T{f}-LIFT','NAN',f,'lift',(92,-102),f'ลิฟต์ นันทรัตนาคาร ชั้น {f}','ลิฟต์นันทรัตนาคาร',f'Lift, Nantharattanakhan, Floor {f}','the lift',0,0)
w('T2-PRI','T2-LIFT'); w('T4-PRI','T4-LIFT'); 
# ชั้น 1 หน้าตึกหันไปทางหลังโรงพยาบาล (ผู้ใช้แจ้ง 30 ธ.ค. 2569) ผังจากลิฟต์ถึงประตูยังไม่มีรูป
n('T1-LIFT','NAN',1,'lift',(92,-102),'ลิฟต์ นันทรัตนาคาร ชั้น 1','ลิฟต์นันทรัตนาคาร','Lift, Nantharattanakhan, Floor 1','the lift',0,0)
n('T1-J','NAN',1,'junction',(98,-102),'โถงนันทรัตนาคาร ชั้น 1','โถงชั้น 1','Ground hall, Nantharattanakhan','Ground hall')
n('T1-DOOR','NAN',1,'entry',(98,-108),'ประตูหน้านันทรัตนาคาร','หน้านันทรัตนาคาร','Nantharattanakhan Front Door','Nantharattanakhan Door',180,view=180,icon='door',gate=True,say=['หน้านันทะ','หน้าตึกนันทะ'])
# ประตู 4: วัดจากภาพแผนที่ที่ผู้ใช้ส่ง (มาตราส่วน 3.47 พิกเซลต่อเมตร) เทียบมุมตึกวันน่าน นันทรัตนาคารที่วัดได้ห่างจากร่างราว 7 เมตร
# ทิศ: ด้านบนของผัง (y ลดลง) ชี้ราว 42 องศาจากทิศเหนือไปทางตะวันออก
n('K-RD','K',1,'junction',(98,-120),'ถนนหลังนันทรัตนาคาร','ถนนหลังนันทะ','Road behind Nantharattanakhan','Rear road')
n('K-GATE','K',1,'entry',(140,-136),'ประตู 4 (ทางออกหลัง รพ.)','ประตู 4','Gate 4, rear exit','Gate 4',270,view=270,icon='door',gate=True,room_th='คนเดินเข้าออกได้ รถออกได้อย่างเดียว',room_en='Walk in or out here. Vehicles may only exit.',say=['ประตู 4','ประตูสี่','ทางออกหลัง','ประตูหลัง','หลังโรงพยาบาล','หลัง รพ','ประตูหลังโรงพยาบาล','ถนนวรนคร','gate 4','rear gate','back gate'])
w('T1-DOOR','K-RD',outdoor=True); # ผู้ใช้ยืนยัน: ตึกอยู่ตรงหมุด H ของประตู 4 ฝั่งเหนือของถนนทางออก ประตูตึกหันออกหาประตู 4
n('K-J','K',1,'junction',(128,-132),'ถนนก่อนถึงประตู 4','ก่อนถึงประตู 4','Road just before Gate 4','Before Gate 4')
pp('K-FOR','K',(119,-143),'อาคารสุขาวดี (นิติเวช)','อาคารสุขาวดี','Sukhawadi Building, Forensic Medicine','Sukhawadi',270,'door',['สุขาวดี','นิติเวช','ตึกสุขาวดี','forensic'],note_th='ข้างประตู 4',note_en='beside Gate 4')
w('K-RD','K-J',outdoor=True,diag=1)
w('K-J','K-GATE',outdoor=True,diag=1)
w('K-J','K-FOR',outdoor=True,diag=1)
w('K-GATE','K-FOR',outdoor=True,diag=1)
for f in range(1,5):   # บันไดอยู่ฝั่งถนน ถัดจากประตูหน้าก่อนถึงลิฟต์ (รูปชั้น 1 และผู้ใช้ยืนยันว่าขึ้นได้ชั้น 1-4 31 ธ.ค. 2569)
    n(f'T{f}-SJ','NAN',f,'junction',(95,-102),f'หน้าบันไดนันทรัตนาคาร ชั้น {f}','หน้าบันไดนันทรัตนาคาร','By the Nantharattanakhan stairs','By the stairs')
    n(f'T{f}-ST','NAN',f,'stairs',(95,-105),f'บันได นันทรัตนาคาร ชั้น {f}','บันไดนันทรัตนาคาร',f'Stairs, Nantharattanakhan, Floor {f}','the stairs',0,180); w(f'T{f}-LIFT',f'T{f}-SJ',f'T{f}-ST')
v('stairs',*[f'T{f}-ST' for f in range(1,5)])
w('T1-SJ','T1-J','T1-DOOR'); v('lift','T1-LIFT','T2-LIFT','T3-LIFT','T4-LIFT')
# นันทรัตนาคาร ชั้น 1 2 4 เชื่อมกับประชารักษ์แบบชั้น 3 (ผู้ใช้ยืนยัน 30 ธ.ค. 2569) ชั้น 1 ยังไม่มีรูป จึงใส่ check
for f in (1,2,4):
    x=66 if f==1 else 63   # ชั้น 1 ทางเดินพื้นเทาอยู่ระหว่างทันตกรรมกับประชารักษ์ (รูป 31 ธ.ค. 2569)
    n(f'P{f}-J','PRA',f,'junction',(77,-69),f'หน้าลิฟต์ประชารักษ์ ชั้น {f}','หน้าลิฟต์ประชารักษ์',f'By the Pracharak lifts, Floor {f}','By the lifts')
    n(f'N{f}-W','N',f,'junction',(x,-69),f'สุดทางเดินประชารักษ์ ชั้น {f}','สุดทางเดินประชารักษ์','End of the Pracharak corridor','End of the corridor')
    n(f'N{f}-N','N',f,'junction',(x,-102),f'ทางเชื่อมไปนันทรัตนาคาร ชั้น {f}','ทางเชื่อมนันทรัตนาคาร',f'Link to Nantharattanakhan, Floor {f}','Link')
w('P1-LIFT','P1-J'); w('N1-W','N-U','N1-N','T1-LIFT')   # ชั้น 1 ผนังประชารักษ์ทึบ ไม่มีทางออกข้าง ต้องอ้อมหน้าตึก
P('N1-W')['y']=-80; P('N1-W').update(name_th='ทางเดินข้างประชารักษ์ ชั้น 1',short_th='ทางเดินข้างประชารักษ์',name_en='Walkway beside Pracharak',short_en='Walkway beside Pracharak')
P('N1-N').update(name_th='หัวทางลาดขึ้นนันทรัตนาคาร ชั้น 1',short_th='หัวทางลาดนันทรัตนาคาร',name_en='Top of the ramp to Nantharattanakhan',short_en='Top of the ramp')
for f in (2,4,5): n(f'P{f}-SJ','PRA',f,'junction',(70,-69),f'หน้าบันไดประชารักษ์ ชั้น {f}','หน้าบันไดซ้ายประชารักษ์','By the left Pracharak stairs','By the left stairs')
n('P5-J','PRA',5,'junction',(77,-69),'หน้าลิฟต์ประชารักษ์ ชั้น 5','หน้าลิฟต์ประชารักษ์','By the Pracharak lifts, Floor 5','By the lifts'); w('P5-LIFT','P5-J','P5-SJ')
# บันได (รูปหน้างานและผู้ใช้ยืนยัน 30 ธ.ค. 2569): ประชารักษ์ ชั้น 2-5 ซ้ายของหอศัลยกรรมหญิง, 40 ปี ชั้น 2-4 ข้างห้องคลอด
for f in range(2,6): n(f'P{f}-ST','PRA',f,'stairs',(70,-73),f'บันไดซ้าย ประชารักษ์ ชั้น {f}','บันไดซ้าย',f'Left Stairs, Pracharak, Floor {f}','the left stairs',0,270); w(f'P{f}-SJ',f'P{f}-ST')
for f in range(2,5): n(f'Y{f}-ST','Y40',f,'stairs',(72,-33),f'บันไดทางเข้า ตึก 40 ปี ชั้น {f}','บันไดทางเข้า',f'Entrance Stairs, 40th Anniversary Building, Floor {f}','the entrance stairs',180,90); w(f'Y{f}-JS',f'Y{f}-ST')
v('stairs',*[f'P{f}-ST' for f in range(2,6)]); v('stairs',*[f'Y{f}-ST' for f in range(2,5)])
for f in (2,4): w(f'P{f}-LIFT',f'P{f}-J',f'P{f}-SJ',f'N{f}-W',f'N{f}-N',f'T{f}-PRI')
w('N3-U','N3-N','T3-PRI','T3-LIFT')
v('lift',*[f'Y{f}-LIFT' for f in range(1,6)]); v('lift',*[f'P{f}-LIFT' for f in range(1,6)])
w('R1-EX','N-V','N-T')   # ทางรถเข็นเลี่ยงบันได 4 ขั้น จากประตู 5 ถึงกาแฟฮักน่าน (ผู้ใช้ยืนยันว่ามี 30 ธ.ค. 2569) แนวทางวางตามแปลน ยังไม่มีรูป
w('N-B','W-X'); w('N-O','O1-DOOR'); w('O1-DOOR','O1-J',**CK); n('N-RV','N',1,'junction',(125,-56),'แยกหน้าวันน่าน ไปราษฎร์อนุรักษ์และพิทักษ์ไทย','แยกหน้าวันน่าน','Turn by Wan Nan for Rat Anurak and Phithak Thai','Turn by Wan Nan'); w('N-R','N-RV','V1-DOOR'); w('N-U','U1-DOOR',**CK)
def wd(id,at,up,th,en,ic='bed',say=(),**k): sv(id,id,at,th,en,None,icon=ic,up=up,say=list(say),**k)
wd('Y4-GYN','Y4-LIFT',4,'หอผู้ป่วยนรีเวชกรรม','Gynecology Ward','bed',['หอผู้ป่วยนรีเวช','หอผู้ป่วยสูตินรีเวช','gynecology ward'],note_th='ถึงหน้าลิฟต์',note_en='to the lift',room_th='มีห้องพิเศษ 401–405',room_en='Private rooms 401–405.')
wd('Y5-PED','Y5-LIFT',5,'หอผู้ป่วยเด็ก','Children Ward','bed',['ตึกเด็ก','หอผู้ป่วยกุมาร','กุมารเวชกรรม','children ward'],note_th='ถึงหน้าลิฟต์',note_en='to the lift',room_th='มีห้องพิเศษ 501–506',room_en='Private rooms 501–506.')
wd('P4-OM','P4-LIFT',4,'หอผู้ป่วยกระดูกชาย','Male Orthopedic Ward','bed',['ศัลยกรรมกระดูกชาย','กระดูกชาย','ออร์โธชาย','male orthopedic'],note_th='ถึงหน้าลิฟต์',note_en='to the lift',room_th='มีห้องพิเศษ 401–405',room_en='Private rooms 401–405.')
wd('P5-OF','P5-LIFT',5,'หอผู้ป่วยกระดูกหญิง','Female Orthopedic Ward','bed',['ศัลยกรรมกระดูกหญิง','กระดูกหญิง','ออร์โธหญิง','female orthopedic'],note_th='ถึงหน้าลิฟต์',note_en='to the lift',room_th='มีห้องพิเศษ 501–506',room_en='Private rooms 501–506.')
wd('V5-PSY','V5-LIFT',5,'หอผู้ป่วยจิตเวช','Psychiatric Ward','bed',['หอผู้ป่วยจิตเวช','psychiatric ward'],note_th='ถึงหน้าลิฟต์',note_en='to the lift')
# รายชื่อหอตามป้ายหน้าลิฟต์อายุรกรรม
wd('I1-ICU','I1-LIFT',1,'หอผู้ป่วยวิกฤตอายุรกรรม (ICU)','Medical ICU','bed',['icu อายุรกรรม','micu','ไอซียูอายุรกรรม','medical icu'],note_th='ถึงหน้าลิฟต์',note_en='to the lift')
wd('I3-F','I3-LIFT',3,'หอผู้ป่วยอายุรกรรมหญิง','Female Medical Ward','bed',['อายุรกรรมหญิง','female medical'],note_th='ถึงหน้าลิฟต์',note_en='to the lift')
for f in (4,5): wd(f'I{f}-M',f'I{f}-LIFT',f,f'หอผู้ป่วยอายุรกรรมชาย ชั้น {f}',f'Male Medical Ward, Floor {f}','bed',['อายุรกรรมชาย','male medical'],note_th='ถึงหน้าลิฟต์',note_en='to the lift')
for f in (6,7): wd(f'I{f}-P',f'I{f}-LIFT',f,f'หอผู้ป่วยพิเศษอายุรกรรม ชั้น {f}',f'Private Medical Ward, Floor {f}','bed',['ห้องพิเศษอายุรกรรม','พิเศษอายุรกรรม','private ward'],note_th='ถึงหน้าลิฟต์',note_en='to the lift')
# รายชื่อตามป้ายหน้าลิฟต์ตึกฉุกเฉิน
EL=dict(note_th='ถึงโถงลิฟต์',note_en='to the lift hall')
wd('E1-REF','E1-LIFT',1,'ศูนย์ประสานส่งต่อ','Referral Center','desk',['ส่งต่อ','ใบส่งตัว','refer','referral'],**EL)
wd('E2-ICU','E2-HUB',2,'หอผู้ป่วยวิกฤตศัลยกรรม (SICU)','Surgical ICU','bed',['icu ศัลยกรรม','ไอซียูศัลยกรรม','sicu','surgical icu'],**EL)
wd('E2-BURN','E2-HUB',2,'หน่วยไฟไหม้ น้ำร้อนลวก','Burn Unit','bed',['ไฟไหม้น้ำร้อนลวก','แผลไฟไหม้','burn'],**EL)
wd('E2-NICU','E2-HUB',2,'หอผู้ป่วยวิกฤตศัลยกรรมประสาท (Neuro-ICU)','Neurosurgical ICU','bed',['ศัลยกรรมประสาท','ไอซียูประสาท','neuro icu','neuro-icu'],**EL)
wd('E3-TR','E3-HUB',3,'หอผู้ป่วยอุบัติเหตุ','Trauma Ward','bed',['trauma'],**EL)
wd('E4-CONF','E4-HUB',4,'ห้องประชุม ตึกฉุกเฉิน','Conference Room, Emergency Building','desk',['conference room'],**EL)
wd('E4-MSO','E4-HUB',4,'องค์กรแพทย์','Medical Service Organization','desk',['mso','ห้องทำงานแพทย์'],**EL)
v('lift',*[f'S{f}-LIFT' for f in range(1,6)])
w('R1-EX','S1-W',outdoor=True); w('R3-EX','S4-W'); w('R4-EX','S5-W')
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); import campus as C
link=[px(1177,0)[0],px(0,578)[1],round((1328-1177)*K+.3,1),4.9]
main=[-.5,31.2,51.6,30.6]; wing=[28.2,-.9,23,32.8]; bump=[50.6,23.7,4,22.6]
LAB={**{f'P{f}-ES':(2.8,-.4,'start') for f in range(1,6)},'P3-SF':(2.8,.9,'start'),**{f'P{f}-ST':(-1,-2.9,'start') for f in range(2,6)},'Y2-LR':(2.8,.9,'start'),'K-FOR':(0,-2.8),**{f'Y{f}-LIFT':(-6.6,-2.9,'start') for f in range(1,6)},**{f'Y{f}-ES':(.2,-2.9,'start') for f in range(1,6)},**{f'P{f}-LIFT':(2.8,2,'start') for f in range(1,6)},**{f'T{f}-PRI':(6,5.4) for f in (2,3,4)},'O3-OR':(-2.8,.9,'end'),'E1-LIFT':(-3,7,'end'),'E-GATE':(2.8,.9,'start'),'R1-FLU':(-1,-2.8),'R1-BMD':(1,-2.8),'R1-DENT':(2.8,.9,'start'),'R1-REG':(2.8,.9,'start'),'R1-US':(-2.6,.9,'end'),'R1-MAM':(0,-2.6),'R1-MRI':(0,-2.6),'R1-LIFT':(2.8,.2,'start'),'R1-ST':(2.8,.9,'start'),
 'R4-LIFT':(-2.8,.9,'end'),'R4-DONOR':(2.8,.4,'start'),'R4-ST':(2.8,.9,'start'),'R1-WC':(2.8,.9,'start'),'S1-FIN':(0,-2.7),'S1-PHARM':(0,4.6),'R1-DESK':(2.8,.9,'start'),'S1-KIOSK':(2.8,.9,'start'),'S1-SCR':(2.8,.9,'start'),'S1-INFO':(2.8,.9,'start'),'S1-REC':(2.8,-.4,'start'),'S1-LIFT':(0,-2.8),'S1-MED':(0,4.6),'S1-GP':(0,4.6)}
for q in N:
    if q['id'] in LAB: q['lab']=list(LAB[q['id']])
# เลขห้องพิเศษ ค้นด้วยเลขห้องได้ เลขซ้ำกันหลายตึก แอปให้เลือกตึก
pp('P2-SM','PRA',(77,-71),'หอผู้ป่วยศัลยกรรมชาย','ศัลยกรรมชาย','Male Surgical Ward','Male Surgical',0,'bed',['ศัลยกรรมชาย','ศัลย์ชาย','male surgical'],room_th='มีห้องพิเศษ 201–204',room_en='Private rooms 201–204.'); N[-1]['floor']=2; w('P2-J','P2-SM')
# บันไดขวา ประชารักษ์ ชั้น 1-5 อยู่หลังลิฟต์ตัวขวา (ผู้ใช้แจ้ง 30 ธ.ค. 2569) ยังไม่มีรูปบันได
for f in range(1,6):
    n(f'P{f}-EJ','PRA',f,'junction',(86,-69),f'หน้าบันไดขวาประชารักษ์ ชั้น {f}','หน้าบันไดขวาประชารักษ์','By the right Pracharak stairs','By the right stairs')
    n(f'P{f}-ES','PRA',f,'stairs',(86,-66),f'บันไดขวา ประชารักษ์ ชั้น {f}','บันไดขวา',f'Right Stairs, Pracharak, Floor {f}','the right stairs',180,270)
    w(f'P{f}-J',f'P{f}-EJ',f'P{f}-ES')
v('stairs',*[f'P{f}-ES' for f in range(1,6)])
# บันไดหลังลิฟต์ ตึก 40 ปี ชั้น 1-5 (ผู้ใช้แจ้ง 30 ธ.ค. 2569) ยังไม่มีรูปบันได
n('Y5-J','Y40',5,'junction',(77,-37),'โถงตึก 40 ปี ชั้น 5','โถงตึก 40 ปี','Hall, 40th Anniversary Building','Hall'); w('Y5-LIFT','Y5-J')
for f in range(1,6):
    n(f'Y{f}-EJ','Y40',f,'junction',(89,-37),f'หน้าบันไดหลังลิฟต์ ตึก 40 ปี ชั้น {f}','หน้าบันไดหลังลิฟต์','By the stairs behind the lift','By the stairs behind the lift')
    n(f'Y{f}-ES','Y40',f,'stairs',(89,-41),f'บันไดหลังลิฟต์ ตึก 40 ปี ชั้น {f}','บันไดหลังลิฟต์',f'Stairs Behind the Lift, 40th Anniversary Building, Floor {f}','the stairs behind the lift',0,270)
    w('Y2-J','Y2-LR') if f==2 else 0; w({1:'Y1-MED2',2:'Y2-LR',3:'Y3-PP'}.get(f,f'Y{f}-J'),f'Y{f}-EJ',f'Y{f}-ES')
v('stairs',*[f'Y{f}-ES' for f in range(1,6)])
# ---------- ทางเชื่อม รังสี - ฉุกเฉิน - อายุรกรรม ชั้น 1-4 เส้นทางเดียวกัน (รูปหน้างาน 30 ธ.ค. 2569 22.30-22.32 น. และผู้ใช้ยืนยัน)
# ประตูอาคารรังสี ชั้น 2 (ศูนย์ผ่าตัด) เข้าไม่ได้ จึงไม่ต่อทาง ตำแหน่งโถงลิฟต์และทางเดินในตึกจากแปลน
for f in (2,3,4):
    n(f'W{f}-C','W',f,'junction',(-10,33),f'แยกตึกฉุกเฉินและอาคารรังสี ชั้น {f}','แยกฉุกเฉิน รังสี','Turn for Emergency and Radiology','Turn for Emergency')
    n(f'E{f}-J','ER',f,'junction',(-24,33),f'ประตูตึกฉุกเฉิน ชั้น {f}','ประตูตึกฉุกเฉิน','Emergency Building door','Emergency Building door')
    n(f'E{f}-HUB','ER',f,'poi',(-24,40),f'โถงลิฟต์ ตึกฉุกเฉิน ชั้น {f}','โถงลิฟต์ฉุกเฉิน',f'Lift Hall, Emergency Building, Floor {f}','Lift hall',270,270,icon='desk',hub=True)
    w(f'W{f}-C',f'E{f}-J',f'E{f}-HUB')
for f in range(1,5):
    n(f'E{f}-LF','ER',f,'lift',(-28,40),f'ลิฟต์ ตึกฉุกเฉิน ชั้น {f}','ลิฟต์ฉุกเฉิน',f'Lift, Emergency Building, Floor {f}','the lift',90,270); w('E1-LIFT' if f==1 else f'E{f}-HUB',f'E{f}-LF')
v('lift',*[f'E{f}-LF' for f in range(1,5)])
w('W2-X','W2-C')
for f in (3,4):
    n(f'W{f}-N','W',f,'junction',(-10,-30),f'หน้าตึกอายุรกรรม ชั้น {f}','หน้าตึกอายุรกรรม','By Internal Medicine','By Internal Medicine')
    n(f'I{f}-DOOR','IM',f,'junction',(-16,-30),f'ประตูอายุรกรรม ชั้น {f}','ประตูอายุรกรรม',f'Internal Medicine door, Floor {f}','Internal Medicine door')
    n(f'R{f}-CW','RAD',f,'junction',(0,33),f'ประตูทางเชื่อมไปตึกฉุกเฉิน ชั้น {f}','ประตูทางเชื่อม','Door to the Emergency link','Link door')
    w(f'W{f}-C',f'W{f}-N',f'I{f}-DOOR',f'I{f}-J'); w(f'W{f}-C',f'R{f}-CW')
w('R3-CW','R3-SCOPE')
n('R4-JW','RAD',4,'junction',(7,33),'หัวมุมทางเชื่อม ชั้น 4','หัวมุมทางเชื่อม','Link corner','Link corner')
n('R4-JH','RAD',4,'junction',(7,45),'สุดทางเดินหน้าห้องประชุม ชั้น 4','สุดทางเดินห้องประชุม','End of the meeting room corridor','End of corridor')
w('R4-CW','R4-JW','R4-JH','R4-MEET')
# ศูนย์ผ่าตัด อาคารรังสี เข้าได้ทางประตูห้องผ่าตัด ชั้น 3 อาคารผ่าตัดเท่านั้น (ผู้ใช้ยืนยัน 30 ธ.ค. 2569)
sv('O3-SC','O3-SC','O3-OR','ศูนย์ผ่าตัด อาคารรังสี','Surgery Center, Radiology Building',icon='door',short_th='ศูนย์ผ่าตัด',say=['ศูนย์ผ่าตัด','ผ่าตัดอาคารรังสี','ห้องผ่าตัดอาคารรังสี','surgery center'],note_th='เข้าทางห้องผ่าตัด ชั้น 3',note_en='enter via Operating Rooms, Floor 3',room_th='เข้าทางนี้ทางเดียว ติดต่อเจ้าหน้าที่หน้าห้องก่อน',room_en='This is the only way in. Please speak to the staff at the door first.')
# ประตู 5 (รูปหน้างาน 30 ธ.ค. 2569 23.18-23.19 น.): ออกประตูแล้วเลี้ยวซ้ายไปหน้าตึก จุดจอดรับส่งและทางลาด เลี้ยวขวาไปทางเชื่อมและกาแฟฮักน่าน
P('S1-W').update(type='entry',name_th='ประตู 5 สิริเวชรักษ์',short_th='ประตู 5',name_en='Door 5, Siriwetcharak',short_en='Door 5',icon='door',say=['ประตู 5','ประตูห้า','door 5'])
n('S1-FW','N',1,'junction',(68,57),'หัวมุมหน้าสิริเวชรักษ์','หัวมุมหน้าตึก','Front corner of Siriwetcharak','Front corner')
n('S1-DROP',S,1,'poi',(75,57),'จุดจอดรับส่งผู้ป่วย','จุดรับส่ง','Patient Drop-off','Drop-off',180,180,icon='car',note_th='หน้าสิริเวชรักษ์ มีทางลาด',note_en='front of Siriwetcharak, with a ramp',say=['จุดรับส่ง','รับส่งผู้ป่วย','จอดรับส่ง','จอดส่ง','ทางลาด','drop off','drop-off'])
n('S1-RP','O',1,'junction',(75,64),'ทางลาดหน้าสิริเวชรักษ์','ทางลาดหน้าตึก','Ramp in front of Siriwetcharak','Front ramp')
E[:]=[e for e in E if {e['from'],e['to']}!={'S1-OUT','O-J'}]
w('R1-EX','S1-FW','S1-DROP','S1-KIOSK'); w('S1-DROP','S1-RP',outdoor=True); w('S1-OUT','S1-RP','O-J',outdoor=True)
# ทางเดินหลังสิริเวชรักษ์ ไปชยานันท์และพิทักษ์ไทย (ผู้ใช้แจ้งและรูป 30 ธ.ค. 2569 23.20 น.) รูปเห็นถึงสุดระเบียงหลังตึก ช่วงต่อจากนั้นวางตามรูปโมเดล
n('N-RW','N',1,'junction',(68,5),'หัวมุมระเบียงหลังสิริเวชรักษ์','ระเบียงหลังตึก','Rear terrace corner, Siriwetcharak','Rear terrace')
n('S1-RE','N',1,'junction',(125,5),'สุดระเบียงหลังสิริเวชรักษ์','สุดระเบียงหลัง','End of the rear terrace','End of rear terrace')
n('N-HW','N',1,'junction',(125,-14),'ทางเดินหน้าพิทักษ์ไทย','หน้าพิทักษ์ไทย','Walkway by Phithak Thai','By Phithak Thai')
dr('H1-DOOR','PHI',(134,-14),'ตึกพิทักษ์ไทย','พิทักษ์ไทย','Phithak Thai Building',90,'door',['พิทักษ์ไทย','phithak thai'])
w('N-V','N-RW')
# ประตู 3 หลังตึก ฝั่งอายุรกรรม: ตำแหน่งจากแปลนชั้น 1 และรูป 31 ธ.ค. 2569 01.42 น. (ผู้ใช้ยืนยันว่าคนไข้เข้าได้)
n('N-R3','N',1,'junction',(110,5),'หน้าประตู 3 หลังสิริเวชรักษ์','หน้าประตู 3','Outside Door 3, rear of Siriwetcharak','Outside Door 3')
n('S1-D3','SIRI',1,'entry',(110,8),'ประตู 3 สิริเวชรักษ์ (ด้านหลัง)','ประตู 3','Siriwetcharak Door 3, rear','Door 3',180,view=180,icon='door',say=['ประตู 3','ประตูสาม','ประตูหลังสิริเวช','door 3'])
n('S1-JM','SIRI',1,'junction',(110,21),'หน้าคลินิกอายุรกรรม','หน้าอายุรกรรม','By Internal Medicine','By Internal Medicine')
n('N-R1','N',1,'junction',(90,5),'หน้าประตูหลังสิริเวชรักษ์ ใกล้กาแฟฮักน่าน','หน้าประตูหลัง','Outside the rear door near Hug Nan Coffee','Outside the rear door')
n('S1-DG','SIRI',1,'entry',(90,8),'ประตูหลังสิริเวชรักษ์ ฝั่งตรวจโรคทั่วไป','ประตูหลัง','Siriwetcharak rear door, General Practice side','Rear door',180,view=180,icon='door',say=['ประตูหลังสิริเวช','ประตูหลัง','rear door'])
w('N-R1','S1-DG'); w('S1-DG','S1-GJ',**SH)
P('S1-DG').update(room_th='ขวามือเมื่อเดินจากกาแฟฮักน่าน ก่อนถึงห้องน้ำ',room_en='On the right coming from Hug Nan Coffee, before the toilets.')   # ผู้ใช้ชี้จุดในรูป 31 ธ.ค. 2569
n('N-RT','N',1,'junction',(99,5),'หน้าห้องน้ำหลังสิริเวชรักษ์','หน้าห้องน้ำ','Outside the toilets, rear of Siriwetcharak','Outside the toilets')
pp('N-WC','N',(99,7),'ห้องน้ำ หลังสิริเวชรักษ์','ห้องน้ำ หลังสิริเวช','Toilets, rear of Siriwetcharak','Rear toilets',180,'wc',['ห้องน้ำ','ห้องสุขา','สุขา','ส้วม','ห้องน้ำรถเข็น','ห้องน้ำคนพิการ','toilet','restroom','accessible toilet'],room_th='มีห้องน้ำรถเข็น',room_en='Wheelchair toilet available.')
w('N-RT','N-WC')
w('N-RW','N-R1','N-RT','N-R3','S1-RE'); w('N-R3','S1-D3'); w('S1-D3','S1-JM','S1-MED',**SH); w('S1-JM','S1-JG',**SH); # ชยานันท์ ถึงก่อนพิทักษ์ไทย อยู่ขวามือ (ผู้ใช้ยืนยัน 30 ธ.ค. 2569) ระยะยังเป็นค่าประมาณ
n('N-HC','N',1,'junction',(125,-3),'ทางเดินหน้าชยานันท์','หน้าชยานันท์','Walkway by Chayanan','By Chayanan')
dr('H2-DOOR','CHA',(131,-3),'ตึกชยานันท์','ชยานันท์','Chayanan Building',90,'door',['ชยานันท์','ชยานันต์','chayanan'])
w('S1-RE','N-HC','N-HW'); w('N-HW','H1-DOOR'); w('N-HC','H2-DOOR')
# ตรวจหัวใจ ECHO อยู่ชั้น 3 อาคารรังสี (ผู้ใช้ยืนยัน 30 ธ.ค. 2569 ป้ายสิริเวชรักษ์เขียนชั้น 1 เป็นของเก่า)
sv('R3-ECHO','R3-ECHO','R3-LIFT','ตรวจหัวใจ (ECHO)','Heart Ultrasound (Echo)',icon='desk',short_th='ตรวจหัวใจ ECHO',say=['echo','เอคโค่','เอ็คโค่','เอคโค','ตรวจหัวใจ','คลื่นเสียงหัวใจ','หัวใจ'],note_th='ถึงหน้าลิฟต์',note_en='to the lift lobby')
# ทางเดินตรงด้านซ้ายของสิริเวชรักษ์ (เมื่อหันหน้าออกจากตึก) ทะลุทางเดินด้านหลัง ผ่านชยานันท์ พิทักษ์ไทย ราษฎร์อนุรักษ์ ถึงวันน่าน ตามลำดับ
# (ผู้ใช้แจ้ง 30 ธ.ค. 2569 23.43 น.) แนวและระยะวัดจากเส้นแดงที่ผู้ใช้ขีดบน Google Maps (7.5 พิกเซลต่อเมตร เทียบขนาดตึกสิริเวชรักษ์) ยังไม่มีรูปหน้างาน จึงให้ทางไปวันน่านที่ตรวจแล้วมาก่อน (cost)
n('O-AMZ','O',1,'entry',(125,78),'ทางเข้าข้าง Café Amazon','ทางเข้าข้างอเมซอน','Entrance beside Café Amazon','Café Amazon entrance',0,view=0,icon='door',gate=True,room_th='คนเดินเข้าออกได้ รถออกได้อย่างเดียว',room_en='Walk in or out here. Vehicles may only exit.',say=['อเมซอน','คาเฟ่อเมซอน','ทางเข้าอเมซอน','cafe amazon','amazon'])
n('S1-EF','O',1,'junction',(125,57),'หลังตู้ ATM ต้นทางเดินไปชยานันท์','หลังตู้ ATM','Behind the ATMs, start of the Chayanan walkway','Behind the ATMs')
n('S1-ATM',S,1,'poi',(117,57),'ตู้ ATM หน้าสิริเวชรักษ์','ตู้ ATM','ATMs, front of Siriwetcharak','ATM',180,180,icon='baht',say=['atm','เอทีเอ็ม','กดเงิน','ตู้กดเงิน','ถอนเงิน'])   # ผู้ใช้แจ้งว่าทางเดินเริ่มหลัง ATM ตำแหน่งวัดจากหมุดใน Google Maps
n('N-HJ','N',1,'junction',(125,-39),'แยกไปราษฎร์อนุรักษ์และคลินิกรักษ์ปอด','แยกราษฎร์อนุรักษ์','Turn for Rat Anurak and the chest clinic','Turn for Rat Anurak')
# ทางเข้าราษฎร์อนุรักษ์อยู่ด้านข้าง: เลี้ยวที่ป้ายคลินิกรักษ์ปอด เดินเลียบตึก แล้วเข้าทางซ้าย (รูป 31 ธ.ค. 2569 01.40 น.)
n('N-SJ2','N',1,'junction',(125,-41),'หน้าร้านสวัสดิการ สาขา 2','หน้าร้านสวัสดิการ สาขา 2','Outside the welfare shop, Branch 2','Outside Branch 2')
n('J1-T','N',1,'junction',(141,-39),'ทางเดินข้างราษฎร์อนุรักษ์','ข้างราษฎร์อนุรักษ์','Walkway beside Rat Anurak','Beside Rat Anurak')
dr('J1-DOOR','RAT',(141,-42),'ตึกราษฎร์อนุรักษ์','ราษฎร์อนุรักษ์','Rat Anurak Building',0,'door',['ราษฎร์อนุรักษ์','ราษฎรอนุรักษ์','ราษอนุรักษ์'])
# ทางเดินรถเข็นผ่านได้ตลอดจากหลัง ATM ถึงวันน่าน คนเดินเข้าทาง Café Amazon ได้ รถออกอย่างเดียว ราษฎร์อนุรักษ์อยู่ขวา (ผู้ใช้ยืนยัน 31 ธ.ค. 2569) หน้าประตูทั้ง 3 ตึก ชั้น 1 รถเข็นเข้าได้
w('O-AMZ','S1-EF',outdoor=True); n('S1-FX','SIRI',1,'junction',(110,57),'หน้าประตูหน้า ฝั่งตู้ ATM','หน้าประตูฝั่ง ATM','Outside the front door, ATM side','Outside the ATM-side door')
n('S1-DF','SIRI',1,'entry',(110,52),'ประตูหน้าสิริเวชรักษ์ ฝั่งตู้ ATM','ประตูหน้า ฝั่ง ATM','Siriwetcharak front door, ATM side','Front door, ATM side',0,view=0,icon='door',say=['ประตูฝั่งตู้ atm','ประตูหน้าสิริเวช'])   # ผู้ใช้วาดในภาพ 31 ธ.ค. 2569 ตำแหน่งตามแปลน FL-1
w('S1-FX','S1-DF'); w('S1-DF','S1-XB','S1-JG',**SH)
w('S1-KIOSK','S1-FX','S1-ATM','S1-EF','S1-RE'); n('N-XJ','N',1,'junction',(125,-20),'แยกไปตึกผ่าตัดและอาคารรังสี','แยกตึกผ่าตัด','Turn for the Operating Theatre and Radiology buildings','Turn for the Operating Theatre',sign=0,view=0)
w('N-OS','N-XJ')   # ทางเดินหลังคาเขียว สุดทางเจอบันไดตึกผ่าตัด ต้นทางเป็นทางลาด (รูป 30 ธ.ค. 20.43 น. และ 31 ธ.ค. 01.41 น.)
E[:]=[e for e in E if e['id']!='N-HC__N-HW']; w('N-HC','N-HW')
n('N-XB','N',1,'junction',(125,-24),'หน้าศาลาพุทธมนต์โชติคุณ','หน้าศาลาพุทธมนต์','Outside the Buddhist pavilion','Outside the pavilion')
pp('N-BUD','N',(129,-24),'ศาลาพุทธมนต์โชติคุณ (หอพระ)','ศาลาพุทธมนต์โชติคุณ','Buddhist Pavilion','Buddhist Pavilion',90,'desk',['หอพระ','ศาลาพระ','ไหว้พระ','ห้องพระ','ทำบุญ','ตักบาตร','ศาลาพุทธมนต์','buddha','temple'])
# ลำดับจากร้านสวัสดิการลงมา: ราษฎร์อนุรักษ์ ศาลาพระ แยกตึกผ่าตัด พิทักษ์ไทย ชยานันท์ (รูป 31 ธ.ค. 01.41-01.42 น.)
# ผู้ใช้ยืนยัน 2 ม.ค. 2570: เดินจากพิทักษ์ไทย ร้านสาขา 2 อยู่ซ้าย ใกล้ทางเลี้ยวขวาเข้าราษฎร์อนุรักษ์ ตำแหน่งตามที่ผู้ใช้วาดบนแผนที่ 02.07 น.
w('N-HW','N-XJ','N-XB','N-HJ','N-SJ2','N-RV'); w('N-XB','N-BUD'); w('N-HJ','J1-T','J1-DOOR')
# คลินิกในตึกเดิม: กายภาพ ชั้น 1 ทันตกรรม ผู้ใช้ยืนยัน ที่เหลือผู้ใช้บอกว่า "น่าจะถูกต้อง" (31 ธ.ค. 2569) ต้องยืนยันกับหน่วยงานก่อนใช้จริง
pp('D1-PT','DEN',(56,-69),'กายภาพบำบัด','กายภาพบำบัด','Physical Therapy','Physical Therapy',270,'desk',['กายภาพ','กายภาพบำบัด','ทำกายภาพ','กิจกรรมบำบัด','physical therapy','occupational therapy'],note_th='ถึงหน้าตึก',note_en='to the front')
# หน้าทันตกรรม -> ข้างประชารักษ์ -> โภชนาการ นันทรัตนาคาร และถนนหลัง (รูปหน้างาน 31 ธ.ค. 2569 01.28-01.34 น.)
n('N-DJ','N',1,'junction',(62,-69),'หน้าตึกทันตกรรม','หน้าทันตกรรม','Outside the Dental Building','Outside Dental')
n('N-G','N',1,'junction',(66,-69),'เชิงทางลาดหน้าทันตกรรม','เชิงทางลาด','Foot of the ramp by Dental','Foot of the ramp')
n('D1-H','DEN',1,'junction',(59,-69),'โถงกายภาพบำบัด ทันตกรรม ชั้น 1','โถงกายภาพบำบัด','Physical Therapy hall','Physical Therapy hall')
# บันไดขึ้นทันตกรรมชั้น 2 อยู่หลังป้ายทันตกรรม (ผู้ใช้ยืนยัน 31 ธ.ค. 2569) ตำแหน่งบนชั้น 2 ยังไม่มีรูป
n('D1-SJ','DEN',1,'junction',(59,-73),'หลังป้ายทันตกรรม','หลังป้ายทันตกรรม','Behind the Dental sign wall','Behind the Dental sign')
for f in (1,2): n(f'D{f}-ST','DEN',f,'stairs',(62,-73),f'บันได ทันตกรรม ชั้น {f}','บันไดทันตกรรม',f'Stairs, Dental Building, Floor {f}','the stairs',90 if f==1 else 0,270 if f==1 else 180)
w('D1-H','D1-SJ','D1-ST'); w('D2-ST','D2-DENT'); v('stairs','D1-ST','D2-ST')
w('N-Y','N-DJ','D1-H','D1-PT'); w('N-DJ','N-G','N1-W'); w('N-G','P1-J')   # ทางเดินพื้นขาวใต้ประชารักษ์ ลิฟต์ 2 ตัวและบันไดอยู่ขวามือ
# ต่อจากบันไดประชารักษ์: ทางลาด ทางตรงไปนันทะ ลานกว้าง และหลังศูนย์การเรียนรู้ (รูปและคำบอกของผู้ใช้ 31 ธ.ค. 2569 01.36-01.37 น.)
def gj(i,xy,th,sth,en,sen): n(i,'N',1,'junction',xy,th,sth,en,sen)
gj('G-R',(109,-69),'หัวทางลาดท้ายตึกประชารักษ์','หัวทางลาดประชารักษ์','Top of the ramp behind Pracharak','Top of the ramp')
gj('G-M',(109,-81),'หัวบันไดลงลานกว้าง','หัวบันไดลงลาน','Steps down to the courtyard','Courtyard steps')
gj('G-Y',(120,-81),'ลานกว้างหน้าวันน่าน','ลานกว้าง','Courtyard by Wan Nan','Courtyard')
gj('G-V',(129,-81),'หน้ากลุ่มงานจิตเวช วันน่าน','หน้ากลุ่มงานจิตเวช','Outside Psychiatry, Wan Nan','Outside Psychiatry')
gj('G-L',(109,-95),'แยกหลังศูนย์การเรียนรู้','แยกศูนย์การเรียนรู้','Turn by the Learning Center','Learning Center turn')
gj('G-C',(120,-95),'ทางเดินหลังศูนย์การเรียนรู้','หลังศูนย์การเรียนรู้','Path by the Learning Center','Path by the Learning Center')
gj('G-W',(129,-95),'มุมตึกวันน่าน','มุมตึกวันน่าน','Corner of Wan Nan','Corner of Wan Nan')
gj('G-T',(109,-108),'เชิงทางลาดหน้านันทรัตนาคาร','เชิงทางลาดนันทรัตนาคาร','Foot of the ramp to Nantharattanakhan','Foot of the ramp')
gj('N-VF',(129,-56),'หน้าทางเข้าวันน่าน ฝั่งลานกว้าง','หน้าทางเข้าวันน่าน','Near the Wan Nan entrance','Near Wan Nan')
pp('L-LC','LEA',(120,-98),'ศูนย์การเรียนรู้','ศูนย์การเรียนรู้','Learning Center','Learning Center',0,'desk',['ศูนย์การเรียนรู้','ศูนย์เรียนรู้','learning center'])
pp('V1-PSY','WAN',(141,-81),'คลินิกจิตเวช','คลินิกจิตเวช','Psychiatry Clinic','Psychiatry Clinic',90,'desk',['จิตเวช','จิตแพทย์','หมอจิตเวช','สุขภาพจิต','ยาเสพติด','เลิกยา','psychiatry'],room_th='ป้ายกลุ่มงานจิตเวชและยาเสพติด อยู่โถงเดียวกับลิฟต์วันน่าน',room_en='Same hall as the Wan Nan lift.')
w('P1-EJ','G-R','G-M','G-L','G-T','T1-DOOR'); w('G-M','G-Y',step=3); w('G-Y','G-V'); w('G-L','G-C','G-W','G-V'); w('G-C','L-LC'); w('G-V','V1-LIFT'); w('V1-LJ','V1-PSY')
E[:]=[e for e in E if e['id']!='N-RV__V1-DOOR']; w('N-RV','N-VF','V1-DOOR'); w('N-VF','G-V'); E[-1]['wheelchair_ok']=False
# ร้านสวัสดิการ 2 แห่งกลางโรงพยาบาล (รูป 31 ธ.ค. 2569 01.39 น.) ต่างจากร้านข้างกาแฟฮักน่านบนทางเดินกลาง
gj('N-SJ',(125,-59),'หน้าร้านสวัสดิการ หน้าวันน่าน','หน้าร้านสวัสดิการ','Outside the welfare shop','Outside the shop')
SH=['ร้านค้า','ร้านค้าสวัสดิการ','ร้านสวัสดิการ','สหกรณ์','มินิมาร์ท','ซื้อของ','shop']
pp('N-SH1','N',(122,-59),'ร้านค้าสวัสดิการ หน้าวันน่าน','ร้านสวัสดิการ หน้าวันน่าน','Welfare Shop by Wan Nan','Shop by Wan Nan',270,'desk',SH+['อุปกรณ์การแพทย์'])
pp('N-SH2','N',(121,-41),'ร้านค้าสวัสดิการ สาขา 2','ร้านสวัสดิการ สาขา 2','Welfare Shop, Branch 2','Shop, Branch 2',270,'desk',SH+['ข้าวกล่อง','เครื่องดื่ม','ร้านค้าสวัสดิการ สาขา 2','ร้านสวัสดิการ สาขา 2','สหกรณ์ สาขา 2'])
# บันไดกลางทาง ข้างร้านสวัสดิการหน้าวันน่าน ขึ้นได้ชั้น 1-4 (ผู้ใช้ยืนยัน 31 ธ.ค. 2569) ชั้น 3 เห็นในรูป 30 ธ.ค. 21.50 น.
gj('N1-A',(108,-56),'โถงบันไดกลางทาง ชั้น 1','โถงบันได','Stair hall, Floor 1','Stair hall')
for f in range(1,5): n(f'N{f}-AS','N',f,'stairs',(108,-53),f'บันไดกลางทาง ข้างร้านสวัสดิการ ชั้น {f}','บันไดกลางทาง',f'Stairs by the welfare shop, Floor {f}','the middle stairs',180,0); w(f'N{f}-A',f'N{f}-AS')
v('stairs',*[f'N{f}-AS' for f in range(1,5)])
E[:]=[e for e in E if e['id']!='N-R__N-RV']; w('N-R','N1-A','N-RV')
P('N-SHOP')['say']=SH; w('N-RV','N-SJ','N-SH1'); w('N-SJ2','N-SH2')   # ผู้ใช้ยืนยัน 31 ธ.ค. 2569: รถเข็นผ่านจากลานกว้างไปทางเข้าหลักวันน่านไม่ได้
n('U1-SJ','NUT',1,'junction',(32,-96),'หน้าบันไดโภชนาการ ชั้น 1','หน้าบันไดโภชนาการ','By the Nutrition Building stairs','By the stairs')
n('U3-SJ','NUT',3,'junction',(32,-96),'หน้าบันไดโภชนาการ ชั้น 3','หน้าบันไดโภชนาการ','By the Nutrition Building stairs','By the stairs')
n('U2-SJ','NUT',2,'junction',(32,-96),'หน้าบันไดโภชนาการ ชั้น 2','หน้าบันไดโภชนาการ','By the Nutrition Building stairs','By the stairs')
for f in (1,2,3): n(f'U{f}-ST','NUT',f,'stairs',(32,-99),f'บันได โภชนาการ ชั้น {f}','บันไดโภชนาการ',f'Stairs, Nutrition Building, Floor {f}','the stairs',0,180); w(f'U{f}-SJ',f'U{f}-ST')
w('U1-DOOR','U1-SJ'); v('stairs','U1-ST','U2-ST','U3-ST'); E[:]=[e for e in E if e['id']!='U3-PH__U3-PAY']; w('U3-PH','U3-SJ','U3-PAY')
pp('U2-NU','NUT',(36,-96),'กลุ่มงานโภชนศาสตร์','โภชนศาสตร์','Nutrition Department','Nutrition Dept.',0,'desk',['โภชนศาสตร์','โภชนาการ','นักโภชนาการ','nutrition'],note_th=near,note_en=nen); N[-1]['floor']=2
# ทางลาดยาวซ้ายมือก่อนเข้าใต้ตึก ขึ้นถึงโภชนาการชั้น 2 (รูปและผู้ใช้ยืนยัน 31 ธ.ค. 2569) ความยาวและปลายทางยังประมาณ
n('N-UR','N',1,'junction',(66,-91),'เชิงทางลาดขึ้นโภชนาการ ชั้น 2','เชิงทางลาดโภชนาการ','Foot of the ramp to Nutrition, Floor 2','Foot of the Nutrition ramp')
n('U2-RT','NUT',2,'junction',(36,-91),'หัวทางลาดโภชนาการ ชั้น 2','หัวทางลาดโภชนาการ','Top of the Nutrition ramp','Top of the ramp')
E[:]=[e for e in E if e['id']!='N1-W__N-U']; w('N1-W','N-UR','N-U'); w('N-UR','U2-RT',ramp=1); w('U2-RT','U2-NU','U2-SJ')
n('K-RW','K',1,'junction',(66,-117),'ถนนหลังอาคารโภชนาการ','ถนนหลังโภชนาการ','Road behind the Nutrition Building','Rear road')
w('N-U','K-RW',outdoor=True); w('K-RW','K-RD',outdoor=True,diag=1)
pp('K-EQ','K',(131,-125),'ศูนย์ยืมอุปกรณ์','ศูนย์ยืมอุปกรณ์','Equipment Lending Center','Equipment Lending',150,'desk',['ยืมอุปกรณ์','ยืมรถเข็น','ยืมเตียง','ยืมไม้เท้า','คืนอุปกรณ์','equipment'],note_th='ก่อนถึงประตู 4',note_en='just before Gate 4')
w('K-J','K-EQ',outdoor=True,diag=1)
for f in (2,3,4): P(f'T{f}-PRI')['say']+=['สงฆ์อาพาธ','ตึกสงฆ์']
ASK=dict(note_th='ถึงประตูตึก',note_en='to the entrance',room_th='ถามเจ้าหน้าที่ที่ตึกอีกครั้ง',room_en='Please check with the staff at the building.')
n('J1-H','RAT',1,'junction',(141,-44),'โถงราษฎร์อนุรักษ์ ชั้น 1','โถงราษฎร์อนุรักษ์','Rat Anurak hall','Rat Anurak hall')
n('J1-HW','RAT',1,'junction',(135,-44),'ทางไปห้องน้ำ ราษฎร์อนุรักษ์','ทางไปห้องน้ำ','Corridor to the toilets','To the toilets')
n('J1-HE','RAT',1,'junction',(151,-44),'หน้างานกายอุปกรณ์','หน้างานกายอุปกรณ์','Outside Prosthetics and Orthotics','Outside Prosthetics')
pp('J1-REH','RAT',(141,-47),'คลินิกฟื้นฟู','คลินิกฟื้นฟู','Rehabilitation Clinic','Rehabilitation Clinic',0,'desk',['ฟื้นฟู','คลินิกฟื้นฟู','เวชศาสตร์ฟื้นฟู','เวชกรรมฟื้นฟู','ตรวจเส้นประสาท','emg','rehabilitation','rehab'],room_th='มี SMC เวชศาสตร์ฟื้นฟู ฝังเข็ม และตรวจเส้นประสาทกล้ามเนื้อที่นี่ด้วย',room_en='SMC rehabilitation, acupuncture and nerve tests are here too.')
pp('J1-PO','RAT',(151,-47),'งานกายอุปกรณ์','กายอุปกรณ์','Prosthetics and Orthotics','Prosthetics',0,'desk',['กายอุปกรณ์','ขาเทียม','แขนเทียม','prosthetics','orthotics'])
pp('J1-WC','RAT',(135,-50),'ห้องน้ำ ราษฎร์อนุรักษ์','ห้องน้ำ','Toilets, Rat Anurak','Toilets',0,'wc',['ห้องน้ำ','สุขา','toilet'])
n('J1-RL','RAT',1,'junction',(154,-44),'ทางเดินเส้นสีแดง ราษฎร์อนุรักษ์','ทางเดินเส้นสีแดง','Red line corridor, Rat Anurak','Red line corridor')
w('J1-DOOR','J1-H','J1-REH'); w('J1-H','J1-HW','J1-WC'); w('J1-H','J1-HE','J1-RL'); w('J1-HE','J1-PO')
wd('J1-ACU','J1-REH',1,'คลินิกฝังเข็ม','Acupuncture Clinic','desk',['ฝังเข็ม','acupuncture'],room_th='ติดต่อที่คลินิกฟื้นฟู',room_en='Ask at the Rehabilitation Clinic.')
wd('J2-CHEMO','J1-DOOR',2,'เคมีบำบัด','Chemotherapy Unit','drop',['คีโม','ให้คีโม','เคมีบำบัด','chemo'],**{**ASK,'room_th':'ผู้ใช้รถเข็นโปรดแจ้งเจ้าหน้าที่','room_en':'Wheelchair users, please ask the staff at the building.'})
pp('H1-TB','RAT',(162,-44),'คลินิกรักษ์ปอด (วัณโรค)','คลินิกรักษ์ปอด','Chest Clinic (TB)','Chest Clinic',90,'desk',['วัณโรค','รักษ์ปอด','คลินิกทีบี','tb','ปอด'],note_th='นอกตึกเล็กน้อย',note_en='just outside the building',room_th='เดินตามเส้นสีแดงบนพื้น',room_en='Follow the red line on the floor.')   # สุดเส้นสีแดง นอกตึกราษฎร์อนุรักษ์เล็กน้อย (ผู้ใช้ยืนยัน 31 ธ.ค. 2569) ระยะยังประมาณ
w('J1-RL','H1-TB')
# ชยานันท์ ชั้น 1: ห้องสวนหัวใจสุดทาง บันไดขึ้นชยานันท์บนอยู่ขวามือตอนเข้า (รูป 31 ธ.ค. 2569 01.42 น.)
n('H2-SJ','CHA',1,'junction',(135,-3),'หน้าบันไดชยานันท์','หน้าบันไดชยานันท์','By the Chayanan stairs','By the Chayanan stairs')
pp('H2-CATH','CHA',(150,-3),'หน่วยตรวจสวนหัวใจและหลอดเลือด','ห้องสวนหัวใจ','Cardiac Catheterization Laboratory','Cardiac Cath Lab',90,'pulse',['สวนหัวใจ','ห้องสวนหัวใจ','ฉีดสีหัวใจ','บอลลูนหัวใจ','cath lab','cardiac cath'])
w('H2-DOOR','H2-SJ','H2-CATH')
UPC=dict(note_th='ถึงหน้าบันได',note_en='to the stairs',room_th='บันไดขวามือ ป้ายชยานันท์บน ผู้ใช้รถเข็นโปรดแจ้งเจ้าหน้าที่',room_en='Stairs on the right, sign Chayanan upstairs. Wheelchair users, please ask the staff.')
wd('H2-CHK','H2-SJ',2,'คลินิกตรวจสุขภาพ','Health Checkup Clinic','desk',['ตรวจสุขภาพ','ตรวจสุขภาพประจำปี','ใบรับรองสุขภาพ','checkup','health check'],**UPC)
wd('H2-PAL','H2-SJ',2,'คลินิกบริบาลบรรเทา','Palliative Care Clinic','desk',['บริบาลบรรเทา','บริบาล','palliative clinic'],**UPC)
wd('H2-CAN','H2-SJ',2,'คลินิกกัญชาทางการแพทย์','Medical Cannabis Clinic','desk',['กัญชา','กัญชาทางการแพทย์','cannabis'],**UPC)
wd('H2-OCC','H2-SJ',2,'อาชีวเวชกรรม','Occupational Medicine','desk',['โรคจากการทำงาน','อาชีวเวช','อาชีวเวชกรรม','occupational'],**UPC)
def rooms(i,lo,hi): q=P(i); q['say']=list(q.get('say',[]))+[str(r) for r in range(lo,hi+1)]
for i,lo,hi in (('Y3-PP',301,304),('Y4-GYN',401,405),('Y5-PED',501,506),('S1-GP',101,109),('P2-SM',201,204),('P3-SF',301,306),('P4-OM',401,405),('P5-OF',501,506),('T2-PRI',201,208),('T3-PRI',301,308),('T4-PRI',401,408)): rooms(i,lo,hi)
P4=[[61,-71,8,4],[61,-104,4,36],[61,-104,9,4]]
P3=[[60,-55,4,18],[55,-24,9,4],[60,-39,4,19],[53,-28,8,4],[63,-39,7,4],[75,-61,4,14],[77,-58,29,4],[106,-63,4,7],[106,-63,33,4],[106,-58,4,7]]
P4=P3+P4
P5=P4+[[60,-24,4,38],[60,10,9,4]]
LAB.update({'O2-IS':(-2,-3.2,'end'),**{f'T{f}-LIFT':(0,5.2) for f in range(1,5)},**{f'T{f}-ST':(-2.6,-.6,'end') for f in range(1,5)},**{f'U{f}-ST':(-2.6,.9,'end') for f in (1,2,3)},**{f'D{f}-ST':(2.6,.9,'start') for f in (1,2)},'O-AMZ':(-3,.9,'end'),'S1-W':(-2.8,5,'start'),'S1-DROP':(0,-2.8),**{f'I{f}-ST':(-2.8,.9,'end') for f in range(1,8)},'I2-SM':(-2.8,.9,'end'),'I1-DOOR':(1.6,8.8,'end'),'S3-OPDS':(2.8,.9,'start'),**{f'E{f}-LF':(-2.8,.9,'end') for f in (1,2,3,4)},**{f'E{f}-HUB':(4.5,5.4,'end') for f in (2,3,4)},**{f'I{f}-LIFT':(2,-2.9,'end') for f in range(1,8)},'P2-SM':(2.8,.9,'start'),'O2-OR':(1,4.7,'end'),'O4-NICU':(-1.8,-2.9,'start'),'O4-SNB':(1.8,-2.9,'end'),'O1-LIFT':(-2.8,.9,'end'),'O2-LIFT':(-2.8,.9,'end'),'O2-HD':(0,-2.9),'O4-LIFT':(-2.8,.9,'end'),'O1-IS':(2.6,.9,'start'),'O4-IS':(2.6,.9,'start'),'O1-DOOR':(0,-2.9,'end'),**{f'O{f}-ST':(-2.8,.9,'end') for f in (1,2,3,4)},'Y1-DOOR':(-2,8.2,'start'),'Y3-PP':(2.8,.9,'start'),**{f'Y{f}-ST':(-1.5,4.2,'start') for f in (2,3,4)},**{f'V{f}-LIFT':(5.6,.9,'start') for f in range(1,6)}})
for q in N:
    if q['id'] in LAB: q['lab']=list(LAB[q['id']])
LAB.update({'O1-ST':(-2.6,5,'end'),'O4-ST':(-2.6,7.4,'end'),'O2-ST':(-2.6,7.4,'end')})
LAB.update({f'N{f}-AS':(0,5.2) for f in range(1,5)}); LAB['N-SH1']=(0,-2.9); LAB['V1-LIFT']=(-2.4,5.2,'start'); LAB['V1-PSY']=(0,-2.9); LAB['S1-D3']=(2.8,.9,'start'); LAB['S1-DG']=(-2.8,.4,'end'); LAB.update({f'S{f}-ST':(2.6,2.2,'start') for f in range(1,6)}); LAB['S1-W']=(0,-2.9); LAB['S1-LIFT']=(2.6,-.6,'start'); LAB['S1-DF']=(0,4.9); LAB['S1-GP']=(-2.6,.9,'end'); LAB['S1-FIN']=(-2.6,.9,'end'); LAB.update({'J1-WC':(0,-2.9),'J1-REH':(0,-2.9),'J1-PO':(0,5.2),'J1-DOOR':(0,5.2),'H1-DOOR':(2.8,.9,'start')}); LAB.update({f'V{f}-BS':(-2.4,-3,'start') for f in (1,)})
for q in N:
    if q['id'] in ('S1-LIFT','S1-W','S1-ST','S2-ST','S3-ST','S4-ST','S5-ST','S1-DF','S1-DG','S1-GP','S1-FIN','S1-D3','H1-DOOR','J1-WC','J1-REH','J1-PO','J1-DOOR','V1-PSY','V1-BS','N-SH1','N1-AS','N2-AS','N3-AS','N4-AS','V1-LIFT','O1-ST','O2-ST','O4-ST'): q['lab']=list(LAB[q['id']])
import geo; geo.fit(globals()); geo.front_yard(N,E,w,n)
m=dict(away=[dict(id='AWAY-TTM',type='poi',name_th='แพทย์แผนไทย',short_th='แพทย์แผนไทย',name_en='Thai Traditional Medicine',short_en='Thai Traditional Medicine',to_th=' รพ.น่าน 2 ',to_en='Nan Hospital 2',say=['แผนไทย','แพทย์แผนไทย','นวดแผนไทย','นวดไทย','ส่งเสริมสุขภาพแผนไทย','thai massage','thai traditional medicine'])],version='real-draft-1',demo=True,draft=True,tag_th=' (ฉบับร่าง)',tag_en=' (draft)',title_th='ฉบับร่างจากแปลนจริง ยังไม่ได้วัดหน้างาน ห้ามใช้กับผู้ป่วย',default_start='S1-ENTRY',walk_mps=.9,wheel_mps=.7,hot=['R4-LAB','R1-XR','S1-MED','S1-PHARM','S1-FIN','S1-WC'],hot_from=['S1-ENTRY','O-GATE','E-GATE'],step_m=.6,lines=[],stroll=['O-GATE','Y1-DOOR'],
 events=[
  dict(id='ped',name_th='คลินิกเด็กขึ้นชั้น 5',name_en='Children Clinic moves to Floor 5',on='2027-01-18',ok=False),
  dict(id='opd',name_th='อายุรกรรม โรคทั่วไป ห้องบัตร ห้องยา และจุดคัด\u2060กรองย้าย',name_en='Medicine, GP, screening, registration and pharmacy move',on='2027-01-25',ok=False),
  dict(id='women',name_th='สูติ-นรีเวช และหู คอ จมูก ขึ้นชั้น 5',name_en='Women and ENT clinics move to Floor 5',on='2027-02-01',ok=False,note_th='เอกสารไม่ตรงกัน แผน 11 ธ.ค. ให้สูติ-นรีเวชย้าย 25 ม.ค. และหู คอ จมูกไม่ย้าย บันทึก 17 ธ.ค. ให้ย้ายทั้งคู่ 1 ก.พ.',note_en='The two plans disagree on this date'),
  dict(id='back',name_th='ย้ายกลับหลังปรับปรุงเสร็จ',name_en='Return after the works',on=None,ok=False)],
 ask=[[['เยี่ยมไข้','เยี่ยมผู้ป่วย','เยี่ยมญาติ','=หอผู้ป่วย','=ไปหอผู้ป่วย','visit patient','=ward'],['I1-DOOR','Y1-DOOR','P1-DOOR','V1-DOOR']],[['ตรวจปัสสาวะ','ตรวจฉี่','เก็บปัสสาวะ','เก็บฉี่','ส่งปัสสาวะ','ส่งฉี่','urine'],['R4-LAB','S1-WC','S3-URO']],[['ปัสสาวะ'],['S3-URO','S1-WC','R4-LAB']]],
 buildings=[
  dict(id=S,sign='สิริเวชรักษ์',icon='desk',name_th='อาคารสิริเวชรักษ์',short_th='สิริเวชรักษ์',note_th='ผู้ป่วยนอก',name_en='Siriwetcharak Building',short_en='Siriwetcharak',note_en='Outpatient',floors=5,plates={'*':[[68.7,3.4,54,51]],'1':[[68.7,3.4,54,51],[68.7,54,54,8.4],[69,62.2,9.6,2.9],[79,62.2,8,2.6]]},**C.SIRI),
  dict(id=R,sign='รังสี',icon='xray',name_th='อาคารรังสี',short_th='อาคารรังสี',note_th='รัตนนันทเวช',name_en='Radiology Building',short_en='Radiology',note_en='Rattananantawet',floors=5,plates={'*':[main,wing,bump,link],'1':[main,wing,bump],'4':[[-.5,31.2,51.6,28],wing,bump,link]},**C.RAD),
  dict(id='W',hidden=True,name_th='ทางเชื่อมหลังตึก',short_th='ทางเชื่อมหลังตึก',name_en='Rear link walkways',short_en='Rear walkways',floors=4,levels=[0,4.9,9.6,13.8],plates={'*':[[-12,-32,4,67],[-8,-15,69,4]],'2':[[-12,-32,4,67],[-12,-15,73,4],[-18,31,18,5]],'3':[[-12,-32,4,67],[-18,31,18,5]],'4':[[-12,-32,4,67],[-18,31,18,5]]}),
  dict(id='O',hidden=True,name_th='หน้าโรงพยาบาล',short_th='หน้าโรงพยาบาล',name_en='Hospital front',short_en='Hospital front',floors=1,plates={'*':[[38,60,48,8],[62,60,10,20],[-73,67.6,111,5.4],[123,5,4,75],[84,55,43,4]]}),
  dict(id='F',hidden=True,name_th='หน้าตึกฉุกเฉิน',short_th='หน้าตึกฉุกเฉิน',name_en='Emergency front',short_en='Emergency front',floors=1,plates={'*':[[-97,67,24,6],[-97,13,6,67],[-97,46,24,6],[-86,46,13,27],[-82,13,6,39],[-97,13,87,6],[-38,7,6,9]]}),
  dict(id='K',hidden=True,name_th='หลังโรงพยาบาล',short_th='หลังโรงพยาบาล',name_en='Rear of the hospital',short_en='Rear of the hospital',floors=1,plates={'*':[[64,-123,37,8],[95,-123,6,14],[95,-152,60,35]]}),
  dict(id='N',hidden=True,name_th='ทางเดินกลาง',short_th='ทางเดินกลาง',name_en='Central walkway',short_en='Central walkway',floors=1,plates={'*':[[56,15,12,21],[119,-61,8,4],[106,-58,4,7],[119,-48,6,4],[123,-41,20,4],[60,-22,67,4],[60,-71,4,88],[60,-71,9,4],[64,-119,4,50],[104,-71,7,4],[107,-110,4,41],[107,-97,24,4],[107,-83,24,4],[127,-97,4,43],[102,-110,9,4],[64,-104,6,4],[63,9,7,4],[66,3,4,56],[66,55,4,4],[123,-58,4,65],[66,3,61,4],[123,-16,12,4],[123,-26,8,4],[123,-5,9,4],[53,-25,8,4],[63,-39,7,4],[75,-61,4,14],[78,-58,54,4],[57,-98,9,4]],'2':P5+[[60,-71,4,18]],'3':P5,'4':P4},levels=[0,3.8,7.5,11.2]),
  *C.CTX,*C.FUT],
 links=C.LINKS,site=C.SITE,
 nodes=N,edges=E)
B={b['id']:b for b in m['buildings']}; geo.shape(m['buildings'])
B[S]['plates'].update({f:[[68.7,3.4,54,51],[71,54,19.6,8.4]] for f in '2345'}); B[S]['halls']={**B[S]['halls'],**geo.HALLS}; B[S]['wells']=geo.WELLS
for i,wd in(('N',2),('W',2),('K',3)):
    st=geo.strips(N,E,m['buildings'],{i},wd); B[i]['plates']={'*':st.get('1',[]),**{f:r for f,r in st.items() if f!='1'}}
geo.labels(N,m['buildings'])
m['geo']={k:json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','geo.json')))[k] for k in ('lat0','lon0','bearing','kx','ky')}   # ค่าแปลง GPS เป็นตำแหน่งบนแผนที่ ใช้ใน js/gps.js
json.dump(m,open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','map.json'),'w'),ensure_ascii=False,indent=1)
print(len(N),'nodes',len(E),'edges',sum(1 for q in N if q.get('qr')),'signs', 'link len',round((1328-1177)*K,1))
