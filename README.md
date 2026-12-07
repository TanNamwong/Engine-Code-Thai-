# Engine Code Thai — V2.1.0

เว็บแอปค้นหารหัส OBD-II ภาษาไทย พร้อมคลังข้อมูลจาก PDF ที่ผู้ใช้ให้มา และเครื่องมือจัดเก็บประวัติรถ/ผลตรวจสอบ

## วิธีติดตั้งบน GitHub Pages
1. แตกไฟล์ ZIP นี้
2. อัปโหลดไฟล์ทั้งหมด (ไม่มีโฟลเดอร์) ไปไว้ที่ root ของ repository
3. เปิด Settings → Pages แล้วเลือก branch และโฟลเดอร์ root ตามการตั้งค่า repository
4. เปิด URL GitHub Pages ผ่าน HTTPS และรอให้แอปโหลดข้อมูลครั้งแรก

## ฟีเจอร์
- ค้นหาและจัดหมวดหมู่รหัส P-Code/U-Code
- รายการโปรดและประวัติการเปิดรหัส
- ตรวจสอบอัปเดตผ่าน Service Worker เมื่อออนไลน์
- เพิ่มข้อมูลรถส่วนตัว (ยี่ห้อ รุ่น ปี เครื่องยนต์ ทะเบียน)
- บันทึกวันที่ เลขไมล์ รหัส OBD-II อาการ ระดับที่ผู้ใช้ประเมิน และการดำเนินการ
- ลบรถ/บันทึก และส่งออกประวัติเป็น CSV
- PWA และแคชไฟล์เพื่อใช้งานออฟไลน์หลังเปิดใช้งานครั้งแรก

## ข้อมูลและข้อจำกัด
- ข้อมูลรหัสมาจากเอกสาร PDF ที่แนบ ไม่ได้เป็นฐานข้อมูลเฉพาะผู้ผลิตรถยนต์
- การเลือกยี่ห้อ/รุ่นเป็นข้อมูลประจำรถที่ผู้ใช้กรอก ยังไม่มีการจับคู่รหัสเฉพาะยี่ห้อหรือขั้นตอนซ่อมจากผู้ผลิต
- ระดับในแบบบันทึกเป็นเพียงการจัดประเภทที่ผู้ใช้เลือก ไม่ใช่คำแนะนำให้ขับต่อหรือการประเมินความปลอดภัย
- บันทึกรถและผลตรวจเก็บใน localStorage ของเบราว์เซอร์เครื่องนั้น ไม่ได้ซิงก์ข้ามอุปกรณ์ ควรส่งออก CSV สำรองก่อนล้างข้อมูลเว็บไซต์
- หากต้องการเผยแพร่เวอร์ชันใหม่ ให้เปลี่ยน APP_VERSION และ CACHE ใน sw.js ทุกครั้ง แล้วอัปโหลดไฟล์ใหม่ทับของเดิม

## ไฟล์หลัก
- `index.html` หน้าจอและเมนู
- `app.js` การทำงานของแอป
- `codes.json` ฐานข้อมูลรหัส
- `styles.css` รูปแบบหน้าจอ
- `sw.js` ระบบออฟไลน์และอัปเดต
- `manifest.webmanifest` ข้อมูล PWA


## การตรวจสอบข้อมูล V9
- ตรวจเทียบจำนวนหน้าของ PDF ต้นฉบับและรายการ DTC ที่อ่านได้จากบรรทัดรหัส
- กรองรหัสที่ถูกกล่าวถึงในเนื้อหาอธิบาย ไม่ให้นับเป็นรายการรหัส
- ตัดรายการที่มีรหัสแต่ไม่มีคำอธิบายใน PDF ออกจากคลังค้นหา
- ปรับการเว้นวรรคภาษาไทยที่เกิดจากการถอดข้อความ PDF และตรวจภาพหน้าต้นฉบับสำหรับ P0014
- คลังนี้คงเฉพาะรหัสที่พบในเอกสารต้นฉบับ ไม่เติมคำแปลจากแหล่งอื่นโดยอัตโนมัติ


## V9: สำรองและกู้คืนข้อมูล
- สำรองข้อมูลทั้งหมดเป็นไฟล์ JSON: รายการโปรด ประวัติการเปิดรหัส ข้อมูลรถ และประวัติการตรวจรถ
- นำเข้าไฟล์สำรอง พร้อมตรวจสอบโครงสร้างและความสัมพันธ์ของข้อมูลก่อนกู้คืน
- การนำเข้าจะแทนที่ข้อมูลเดิมในอุปกรณ์ โดยต้องยืนยันก่อน
- เพิ่มการจัดการข้อผิดพลาดของ localStorage
- ข้อมูลยังจัดเก็บภายในเบราว์เซอร์ ไม่ได้ส่งขึ้นเซิร์ฟเวอร์


## V9 — UI และไอคอน
- รวมการค้นหาไว้ในหน้าคลังรหัส ลดเมนูค้นหาที่ซ้ำกับหมวดรหัส
- ปรับเมนูด้านล่างเหลือ 5 ส่วน: หน้าหลัก, คลังรหัส, รายการโปรด, โรงรถ, เพิ่มเติม
- รวมบันทึกตรวจรถและสำรอง/กู้คืนไว้ในโรงรถ
- ปรับชุดอิโมจิและไอคอนให้สื่อความหมายสอดคล้องกันทั้งแอป
- ปรับ Service Worker cache เป็น V9 เพื่อรองรับการอัปเดต


## V9: Vehicle-aware DTC classification
- Added vehicle-context input (make, model, year, engine) and DTC classification.
- Distinguishes general/standardized code ranges from manufacturer-controlled ranges using the code family digit.
- Shows only the Thai description already present in the supplied PDF.
- Does not invent manufacturer-specific definitions; OEM-specific interpretation is explicitly marked as requiring manufacturer service information.
- Updated the home-screen/PWA identity with a custom automotive diagnostic icon.


## V9 — Thailand make/model directory and OEM-source separation
- Added a make directory covering a broad list of brands found in the Thai market; it is an index, not a definitive registration or current-sales registry.
- Added a Suzuki-focused official Thailand reference set for Swift, XL7, Fronx, e VITARA, Jimny, Carry, Ciaz, Celerio, Ertiga, SX4, APV and Grand Vitara where listed by Suzuki Thailand.
- Added official Thailand Owner Manual / aftersales links for Suzuki, Mitsubishi and Isuzu, and Toyota aftersales/T-Connect references.
- Added a Honda Thailand official site link but no unsupported claim that it contains public workshop repair manuals.
- Owner Manuals are clearly distinguished from technician Repair Manuals.
- OEM-specific DTC meanings and repair procedures are not fabricated; the app reports when exact model/year OEM data is not present.


## V10 — Suzuki XL7 variants
- Added a separate `XL7 (ไม่ Hybrid)` model entry for the non-hybrid Suzuki XL7.
- Kept `XL7 Hybrid` as a distinct entry; the two variants are not merged.
- Added a caution to confirm vehicle year and engine identification before applying model-specific repair information.

## V2.1.0
- แก้ JavaScript ที่หยุดทำงานจนข้อมูลไม่โหลด
- ไฟล์ทั้งหมดอยู่ชั้นเดียว
- ผลค้นหาแสดงใต้ช่องค้นหา แผงยี่ห้อรถพับเก็บได้
- ลบรุ่น XL7 Hybrid ที่ซ้ำ

## V2.2.0
- ข้อมูลรถละเอียด แม่แบบ Suzuki XL7 สองรุ่น และประวัติบำรุงรักษาแยกรายคัน

## V2.3.0
- ส่งออกประวัติบำรุงรักษาของรถที่เลือกเป็น CSV

## V2.4.0
- ผลวิเคราะห์ DTC แบ่งเป็นส่วน ข้อมูลละเอียดอยู่ใน dtc-knowledge.json (ตอนนี้มี P0014)

## V2.5.0
- ถอดปุ่มซ้ำ/ปุ่มที่กดแล้วไม่ทำงานจริง

## V2.6.0
- ธีมใหม่ ขาว เขียว เหลือง ชมพู ทอง (theme.css)
