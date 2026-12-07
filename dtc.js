// รายการ oem: {code,make,model,years:[2024],text,source} ต้องตรงยี่ห้อ รุ่น และปีเท่านั้น
let KB={codes:{},oem:[]};
fetch("dtc-knowledge.json").then(r=>r.json()).then(d=>KB=d).catch(()=>{});
function analyzeOemDtc(){
 const val=i=>$("#"+i).value.trim(),code=val("oemDtc").toUpperCase(),out=$("#oemResult"),e=escapeHTML;
 if(!/^[PBCU][0-9A-F]{4}$/.test(code)){out.innerHTML='<div class="empty">กรอกรหัสให้ถูกต้อง เช่น P0014</div>';return;}
 const make=val("oemMake"),model=val("oemModel"),year=Number(val("oemYear"))>2400?Number(val("oemYear"))-543:Number(val("oemYear"));
 const k=KB.codes[code],pdf=DB.codes.find(x=>x.code===code);
 const oem=KB.oem.find(o=>o.code===code&&o.make===make&&o.model===model&&o.years.includes(year)&&o.source);
 const sys={P:"ระบบส่งกำลัง (เครื่องยนต์/เกียร์)",B:"ระบบตัวถัง",C:"ระบบแชสซี",U:"ระบบสื่อสารเครือข่าย"}[code[0]];
 const none="ยังไม่มีข้อมูลเฉพาะรหัสนี้ในคลัง";
 const list=a=>a?"<ul>"+a.map(x=>"<li>"+e(x)+"</li>").join("")+"</ul>":"<p>"+none+"</p>";
 const sec=(t,h)=>`<section class="dtc-sec"><h3>${t}</h3>${h}</section>`,p=t=>"<p>"+e(t)+"</p>";
 out.innerHTML=`<article class="oem-result-card">`+
 sec("🚨 รหัสที่ตรวจพบ",p(code+" · "+dtcClass(code).label)+p([make,model,year||""].filter(Boolean).join(" ")||"ไม่ได้ระบุรถ"))+
 sec("📖 ความหมายรหัสมาตรฐาน",(code[1]==="1"?p("เป็นช่วงรหัสที่ผู้ผลิตกำหนด จึงไม่มีความหมายมาตรฐานกลาง"):k?p(k.standard):p(none))+(pdf&&code[1]!=="1"?p("คำแปลจาก PDF (หน้า "+pdf.page+"): "+pdf.description):"")+(k?.pdfNote?`<p class="caution">⚠️ ${e(k.pdfNote)}</p>`:""))+
 sec("🏭 ความหมายเฉพาะผู้ผลิต",oem?p(oem.text)+p("เอกสาร: "+oem.source):p("ไม่มีเอกสารยืนยันสำหรับรถที่ระบุ"))+
 sec("⚙️ ระบบหรือวงจรที่เกี่ยวข้อง",p(k?k.system:sys+" (ระบุได้เพียงระดับหมวดรหัส)"))+
 sec("🩺 อาการที่อาจพบ",list(k?.symptoms))+
 sec("🧩 สาเหตุที่เป็นไปได้",list(k?.causes))+
 sec("🧰 แนวทางตรวจสอบเบื้องต้น",list(k?.checks||["บันทึกรหัสทั้งหมดและ Freeze Frame","จดอาการและเงื่อนไขที่เกิด","ใช้คู่มือซ่อมที่ตรงรุ่นและปี หรือให้ช่างตรวจ"]))+
 sec("📚 เอกสารอ้างอิงและความน่าเชื่อถือ",p(k?k.level:pdf?"ต่ำ: มีเฉพาะคำแปลจาก PDF ที่ยังไม่ได้ตรวจทาน":"ไม่มีข้อมูลอ้างอิง")+(k?.refs||[]).map(u=>`<p><a href="${e(u)}" target="_blank" rel="noopener">${e(new URL(u).hostname)}</a></p>`).join(""))+
 `<p class="caution">⚠️ รหัสเพียงอย่างเดียวยืนยันไม่ได้ว่าเซนเซอร์หรืออุปกรณ์ชิ้นใดเสีย ต้องตรวจวัดก่อนเปลี่ยนอะไหล่ หากไฟเครื่องกะพริบ ความร้อนสูง หรือไฟแรงดันน้ำมันเครื่องติด ให้จอดในที่ปลอดภัย ดับเครื่อง และขอความช่วยเหลือ</p></article>`;
}
