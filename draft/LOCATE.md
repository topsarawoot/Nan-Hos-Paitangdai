# ตำแหน่งรายชั้นในกิ่ง nav-locate

งาน 1 และ 2 แยกจากการนำทางเดิม ใช้หน่วยเมตรบนแผนที่ x ไปขวา y ลง ทิศ 0 ขึ้นบน ห้ามใช้เป็นพิกัดโลก ไม่มีการเปลี่ยนโมเดล 3 มิติ

## สร้างพื้นที่เดิน

`python3 draft/tools/walk.py` อ่าน `draft/map.json` ผ่าน `Moves.apply` ของแอป ใช้เฉพาะวันย้ายที่ยืนยันแล้ว ทดสอบรอบย้ายด้วย `--preview --day 2027-02-02 --out /tmp/preview.json` รับ `--widths widths.json` เช่น `{"R1-OUT__R1-MAIN":2.2}` ระบุครึ่งความกว้างเป็นเมตรก่อนบวก 0.5 ม. ตัวเลขนี้เป็นตัวอย่าง ค่าตั้งต้นในอาคาร 1.5 ม. กลางแจ้ง 3 ม. ทั้งหมดเป็นค่าทดลอง

`walk.geojson` มีตาราง `segments[id] = [x1,y1,x2,y2,radius]` และ Polygon ตามชั้น รวมช่วงตรงที่ต่อกันและมีเงื่อนไขเดียวกัน ปลายแถบซ้อนกันได้ตรงมุมและทางแยก การซ้อนกันทางเรขาคณิตไม่ให้สิทธิ์ข้ามเส้น ต้องมีจุดเชื่อมร่วมกันด้วย เส้นเชื่อมต่างชั้นปรากฏทั้งสองชั้น ต้องยืนยันการเปลี่ยนชั้นด้วย setFloor

## คู่ขนานที่ต้องทวนกับสถานที่

รายงานจากความกว้างตั้งต้น ระยะคือช่องว่างระหว่างแนวกลางโดยประมาณ คู่ทับกันอาจอยู่คนละระดับ ตรวจหน้างานก่อนปรับความกว้าง สร้างรายงานใหม่ได้จาก stderr ของ walk.py

```text
floor 1  R1-JS__R1-ST  R1-JC__R1-E  gap 2.0 m < 4.0 m
floor 1  E-DROP__E1-ER  E1-HA__E1-FIN  gap 4.0 m < 5.5 m
floor 1  V1-LJ__V1-BJ  V1-HJ__V1-LIFT  gap 3.6 m < 4.0 m
floor 1  U1-DOOR__U1-SJ  N-UR__U2-RT  gap 3.2 m < 4.0 m
floor 1  N-UR__U2-RT  N-UC__U1-DOOR  gap 3.2 m < 4.0 m
floor 1  S1-DROP__S1-RP  S1-OUT__S1-OS  gap 5.0 m < 5.5 m
floor 2  V2-LJ__V2-BJ  V2-HJ__V2-LIFT  gap 3.6 m < 4.0 m
floor 2  E2-A__E2-B  E2-C__E2-WC  gap 3.5 m < 4.0 m
floor 3  R3-JS__R3-ST  R3-JC__R3-E  gap 2.0 m < 4.0 m
floor 3  V3-LJ__V3-BJ  V3-HJ__V3-LIFT  gap 3.6 m < 4.0 m
floor 4  V4-LJ__V4-BJ  V4-HJ__V4-LIFT  gap 3.6 m < 4.0 m
floor 4  R3-EX__S4-W  R4-EX__S5-W  gap 0 m < 4.0 m
floor 4  W4-C__E4-J  E4-K__E4-ST  gap 3.0 m < 4.0 m
```
