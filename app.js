const APP_VERSION="2.6.0";
let DB={codes:[],overview:[],protocol:""},activeGroup="P",activePage="home",searchTimer,swRegistration=null,updateDismissed=false;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function readLocalJSON(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||"null");return value??fallback;}catch(e){return fallback;}}
const saved=new Set(readLocalJSON("ect_saved",[]));let recent=readLocalJSON("ect_recent",[]);let activeSub="ALL",savedTab="saved";
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

let VEHICLE_CATALOG={brands:[]};
async function initOemCatalog(){
 const make=$("#oemMake");if(!make)return;
 try{const r=await fetch("vehicle-catalog.json");VEHICLE_CATALOG=await r.json();}
 catch(e){make.innerHTML='<option value="">โหลดรายชื่อยี่ห้อไม่สำเร็จ</option>';return;}
 make.innerHTML='<option value="">เลือกยี่ห้อรถ</option>'+VEHICLE_CATALOG.brands.map(b=>`<option value="${escapeHTML(b.name)}">${escapeHTML(b.name)}</option>`).join("");
 make.addEventListener("change",renderOemBrand);
 $("#oemAnalyze").addEventListener("click",()=>analyzeOemDtc());
 $("#oemDtc").addEventListener("keydown",e=>{if(e.key==="Enter")analyzeOemDtc();});
}
function renderOemBrand(){
 const b=VEHICLE_CATALOG.brands.find(x=>x.name===$("#oemMake").value);
 const dl=$("#oemModelOptions");dl.innerHTML=(b?.models||[]).map(m=>`<option value="${escapeHTML(m)}">`).join("");
 const links=$("#oemLinks");
 if(!b){links.innerHTML="<span>เลือกยี่ห้อเพื่อแสดงช่องทางทางการ</span>";return;}
 const refs=[];
 if(b.oem?.url)refs.push(`<a href="${b.oem.url}" target="_blank" rel="noopener">🌐 ${escapeHTML(b.oem.label||"เว็บไซต์ผู้ผลิต")}</a>`);
 if(b.oem?.manual)refs.push(`<a href="${b.oem.manual}" target="_blank" rel="noopener">📘 คู่มือ/เช็กระยะ</a>`);
 if(b.oem?.service)refs.push(`<a href="${b.oem.service}" target="_blank" rel="noopener">🧰 พอร์ทัลบริการ</a>`);
 links.innerHTML=refs.length?refs.join(""):"<span>ยังไม่มีลิงก์เอกสารซ่อม OEM ที่ยืนยันได้ในคลังนี้</span>";
}
function dtcClass(code){
 const family=code[0],digit=code[1];
 if(digit==="1")return {label:"ช่วงรหัสที่ผู้ผลิตกำหนด",detail:"ความหมายอาจแตกต่างตามผู้ผลิต รุ่น ปี และ ECU ต้องใช้ข้อมูล OEM ตรงรถ"};
 if(digit==="0"||digit==="2")return {label:"ช่วงรหัสมาตรฐาน/ทั่วไป",detail:"เป็นช่วงรหัสที่กำหนดในมาตรฐาน แต่ขั้นตอนตรวจและเงื่อนไขการตั้งรหัสยังขึ้นกับรถ"};
 return {label:"ช่วงรหัสสงวน/ต้องยืนยัน",detail:"ไม่ควรสรุปว่าเป็นรหัสทั่วไปหรือเฉพาะผู้ผลิตโดยไม่ตรวจเอกสารมาตรฐานและผู้ผลิต"};
}
async function init(){try{const r=await fetch("codes.json");DB=await r.json();}catch(e){$("#codeList").innerHTML='<div class="empty">ไม่สามารถโหลดฐานข้อมูลได้ กรุณารีเฟรชหน้า</div>';return}
$("#pCount").textContent=DB.codes.filter(x=>x.code.startsWith("P")).length.toLocaleString()+" รหัส";
$("#uCount").textContent=DB.codes.filter(x=>x.code.startsWith("U")).length.toLocaleString()+" รหัส";
$("#totalCount").textContent=DB.codes.length.toLocaleString();$("#protocolText").textContent=DB.protocol;
$("#overviewCards").innerHTML=DB.overview.map(x=>`<article class="overview-item"><span class="overview-icon">${x.icon}</span><div><b>${escapeHTML(x.title)}</b><p>${escapeHTML(x.text)}</p></div></article>`).join("");
renderCodes();renderSaved();$("#appVersion").textContent="เวอร์ชัน "+APP_VERSION;registerSW();}
function showPage(name){if(name==="search")name="codes";activePage=name;$$(".page").forEach(p=>p.classList.toggle("active",p.id===name+"Page"));$$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===name));if(name==="saved")renderSaved();if(name==="codes"){if(!$("#searchInput").value)renderCodes();else runSearch($("#searchInput").value);}if(name==="garage")renderGarage();window.scrollTo({top:0,behavior:"smooth"});}
function card(x){let isSaved=saved.has(x.code);return `<article class="code-card" data-code="${x.code}"><div class="code-badge ${x.code[0]==="U"?"u":""}">${x.code}</div><div class="code-info"><p>${escapeHTML(x.description)}</p><small>${escapeHTML(x.group)}</small></div><button class="save-btn ${isSaved?"saved":""}" data-save="${x.code}" aria-label="บันทึก">${isSaved?"★":"☆"}</button></article>`;}
function attachListEvents(root){root.querySelectorAll(".code-card").forEach(el=>el.addEventListener("click",e=>{if(e.target.closest("[data-save]"))return;openDetail(el.dataset.code)}));root.querySelectorAll("[data-save]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();toggleSaved(b.dataset.save)}));}
function renderCodes(){let list=DB.codes.filter(x=>(activeGroup==="ALL"||x.code.startsWith(activeGroup))&&(activeSub==="ALL"||x.code.startsWith(activeSub)));if($("#sortSelect").value==="desc")list.reverse();renderSubFilters();$("#resultCount").textContent=list.length.toLocaleString()+" รายการ";$("#codeList").innerHTML=list.map(card).join("");attachListEvents($("#codeList"));$("#codesTitle").textContent=activeGroup==="P"?"รหัสระบบเครื่องยนต์ (P)":activeGroup==="U"?"รหัสระบบสื่อสาร (U)":"รหัส OBD-II ทั้งหมด";$("#codesSubtitle").textContent="เรียงตามลำดับรหัสจากเอกสารต้นฉบับ";}
function toggleSaved(code){if(saved.has(code))saved.delete(code);else saved.add(code);try{localStorage.setItem("ect_saved",JSON.stringify([...saved]));}catch(e){toast("ไม่สามารถจัดเก็บรายการโปรดได้ พื้นที่อุปกรณ์อาจเต็ม");}renderCodes();renderSaved();if(activePage==="codes"&&$("#searchInput").value)runSearch($("#searchInput").value);}
function renderSaved(){let list=DB.codes.filter(x=>savedTab==="saved"?saved.has(x.code):recent.includes(x.code));$("#savedCount").textContent=list.length.toLocaleString()+" รายการ";$("#savedList").innerHTML=list.length?list.map(card).join(""):'<div class="empty">⭐<br><br>ยังไม่มีรายการในหมวดนี้</div>';attachListEvents($("#savedList"));}
function runSearch(q){q=q.trim().toLowerCase();const searching=!!q;$("#codeFilters").hidden=searching;$("#subFilters").hidden=searching;$("#resultCount").parentElement.hidden=searching;$("#codeList").hidden=searching;$("#searchCountRow").hidden=!searching;if(!searching){$("#searchResults").innerHTML="";renderCodes();return;}let list=DB.codes.filter(x=>x.code.toLowerCase().includes(q)||String(x.description||"").toLowerCase().includes(q)).slice(0,150);$("#searchCount").textContent=`พบ ${list.length.toLocaleString()} รายการ${list.length===150?" (แสดง 150 รายการแรก)":""}`;$("#searchResults").innerHTML=list.length?list.map(card).join(""):'<div class="empty">ไม่พบรหัสที่ตรงกับคำค้น</div>';attachListEvents($("#searchResults"));}
function openDetail(code){let x=DB.codes.find(a=>a.code===code);if(!x)return;recent=[code,...recent.filter(c=>c!==code)].slice(0,30);try{localStorage.setItem("ect_recent",JSON.stringify(recent));}catch(e){/* รายการดูล่าสุดไม่กระทบข้อมูลหลัก */}$("#modalContent").innerHTML=`<div class="detail-code">${x.code}</div><div class="detail-meta">${escapeHTML(x.group)} · อ้างอิงหน้า ${x.page} ของ PDF</div><div class="detail-desc">${escapeHTML(x.description)}</div><div class="detail-actions"><button class="copy-btn" id="copyCode">📋 คัดลอกรหัส</button><button class="copy-btn" id="modalSave">${saved.has(code)?"★ บันทึกแล้ว":"☆ บันทึกรหัส"}</button></div><p class="muted" style="line-height:1.7;margin-top:16px">หมายเหตุ: คำแปลเป็นข้อมูลอ้างอิงจากเอกสารที่แนบ ควรตรวจสอบคู่มือประจำรุ่นและข้อมูลวิเคราะห์อื่นร่วมด้วย</p>`;$("#modalBackdrop").classList.add("show");$("#copyCode").onclick=async()=>{try{await navigator.clipboard.writeText(code);toast("คัดลอกรหัส "+code+" แล้ว")}catch(e){toast(code)}};$("#modalSave").onclick=()=>{toggleSaved(code);$("#modalSave").textContent=saved.has(code)?"★ บันทึกแล้ว":"☆ บันทึกรหัส"};}
function renderSubFilters(){let keys=[...new Set(DB.codes.filter(x=>activeGroup==="ALL"||x.code.startsWith(activeGroup)).map(x=>x.code.slice(0,2)))].sort();let choices=["ALL",...keys];$("#subFilters").innerHTML=choices.map(k=>`<button class="${activeSub===k?"selected":""}" data-sub="${k}">${k==="ALL"?"ทั้งหมด":k}</button>`).join("");$("#subFilters").querySelectorAll("[data-sub]").forEach(b=>b.onclick=()=>{activeSub=b.dataset.sub;renderCodes()});}
function exportSaved(){let list=DB.codes.filter(x=>saved.has(x.code));if(!list.length){toast("ยังไม่มีรายการโปรด");return}let rows=[["รหัส","คำอธิบาย","หมวดหมู่","หน้าเอกสาร"],...list.map(x=>[x.code,x.description,x.group,x.page])];let csv="\ufeff"+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");let url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));let a=document.createElement("a");a.href=url;a.download="Engine-Code-Thai-Favorites.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("ส่งออกรายการโปรดแล้ว")}
function toast(t){$("#toast").textContent=t;$("#toast").classList.add("show");setTimeout(()=>$("#toast").classList.remove("show"),1800);}
$$(".nav-item").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
$$(".category-card").forEach(b=>b.addEventListener("click",()=>{activeGroup=b.dataset.group;activeSub="ALL";$$(".segmented button").forEach(x=>x.classList.toggle("selected",x.dataset.filter===activeGroup));showPage("codes");renderCodes()}));
$$(".segmented button").forEach(b=>b.addEventListener("click",()=>{activeGroup=b.dataset.filter;activeSub="ALL";$$(".segmented button").forEach(x=>x.classList.toggle("selected",x===b));renderCodes()}));
$("#sortSelect").addEventListener("change",renderCodes);
$("#searchInput").addEventListener("input",e=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>runSearch(e.target.value),120)});
$("#clearSearch").onclick=()=>{$("#searchInput").value="";runSearch("");$("#searchInput").focus()};
$("#modalClose").onclick=()=>$("#modalBackdrop").classList.remove("show");$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")$("#modalBackdrop").classList.remove("show")});
let deferredPrompt;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").hidden=false});$("#installBtn").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null;$("#installBtn").hidden=true}};
async function registerSW(){
 if(!("serviceWorker" in navigator)){$("#updateStatus").textContent="เบราว์เซอร์นี้ไม่รองรับระบบอัปเดตอัตโนมัติ";return;}
 try{
  swRegistration=await navigator.serviceWorker.register("./sw.js");
  if(swRegistration.waiting&&navigator.serviceWorker.controller)showUpdateAvailable();
  swRegistration.addEventListener("updatefound",()=>{const worker=swRegistration.installing;if(!worker)return;worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)showUpdateAvailable();});});
  const hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!hadController||window.__ectReloading)return;window.__ectReloading=true;window.location.reload();});
  if(navigator.onLine)swRegistration.update().catch(()=>{});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&navigator.onLine&&swRegistration)swRegistration.update().catch(()=>{});});
  window.addEventListener("online",()=>{if(swRegistration)swRegistration.update().catch(()=>{});});
  setInterval(()=>{if(navigator.onLine&&swRegistration)swRegistration.update().catch(()=>{});},6*60*60*1000);
 }catch(e){$("#updateStatus").textContent="ไม่สามารถเชื่อมต่อระบบตรวจสอบอัปเดตได้";}
}
function showUpdateAvailable(){updateDismissed=false;$("#updateBanner").classList.add("show");$("#updateStatus").textContent="พบเวอร์ชันใหม่ พร้อมอัปเดต";}
async function checkForUpdates(){const btn=$("#checkUpdateBtn");btn.disabled=true;btn.textContent="กำลังตรวจสอบ...";$("#updateStatus").textContent="กำลังตรวจสอบเวอร์ชันล่าสุด...";try{if(!swRegistration)swRegistration=await navigator.serviceWorker.register("./sw.js");await swRegistration.update();const w=swRegistration.installing;if(w)await new Promise(r=>{w.addEventListener("statechange",()=>{if(w.state!=="installing")r();});});if(swRegistration.waiting&&navigator.serviceWorker.controller){showUpdateAvailable();}else{$("#updateStatus").textContent="แอปเป็นเวอร์ชันล่าสุดแล้ว";toast("แอปเป็นเวอร์ชันล่าสุดแล้ว");}}catch(e){$("#updateStatus").textContent="ตรวจสอบไม่ได้ กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง";}finally{btn.disabled=false;btn.textContent="🔄 ตรวจสอบอัปเดต";}}
$("#checkUpdateBtn").addEventListener("click",checkForUpdates);
$("#applyUpdateBtn").addEventListener("click",()=>{if(swRegistration&&swRegistration.waiting)swRegistration.waiting.postMessage({type:"SKIP_WAITING"});else checkForUpdates();});
$("#dismissUpdateBtn").addEventListener("click",()=>$("#updateBanner").classList.remove("show"));

// Vehicle garage and inspection records: local-only storage on this device.
let vehicles=readLocalJSON("ect_vehicles",[]);
let inspections=readLocalJSON("ect_inspections",[]);
const saveGarage=()=>{try{localStorage.setItem("ect_vehicles",JSON.stringify(vehicles));localStorage.setItem("ect_inspections",JSON.stringify(inspections));}catch(e){toast("พื้นที่จัดเก็บเต็ม กรุณาส่งออกข้อมูลสำรอง");}};
const todayISO=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function renderGarage(){
 const vsel=$("#inspectionVehicle"),selected=vsel.value;
 vsel.innerHTML='<option value="">— เลือกรถ —</option>'+vehicles.map(v=>`<option value="${v.id}">${escapeHTML(v.make)} ${escapeHTML(v.model)}${v.year?' · '+escapeHTML(v.year):''}</option>`).join("");
 if(vehicles.some(v=>v.id===selected))vsel.value=selected;
 $("#vehicleCount").textContent=vehicles.length+" คัน";
 $("#vehicleList").innerHTML=vehicles.length?vehicles.map(v=>`<article class="vehicle-item"><div class="vehicle-symbol">🚘</div><div class="vehicle-main"><b>${escapeHTML(v.make)} ${escapeHTML(v.model)}</b><small>${[v.year,v.trim,v.engine,v.engineCode,v.gear,v.fuel,v.mileage?v.mileage+' กม.':'',v.plate?'ทะเบียน '+v.plate:''].filter(Boolean).map(escapeHTML).join(' · ')||'ยังไม่มีรายละเอียดเพิ่มเติม'}</small></div><button class="delete-record" data-delete-vehicle="${v.id}" aria-label="ลบรถ">ลบ</button><button class="export-btn" data-edit-vehicle="${v.id}">แก้ไข</button></article>`).join(""):'<div class="empty">ยังไม่มีรถในโรงรถ<br>เพิ่มข้อมูลรถด้านบนเพื่อเริ่มบันทึก</div>';
 renderMaint();
 $("#vehicleList").querySelectorAll("[data-edit-vehicle]").forEach(b=>b.onclick=()=>editVehicle(b.dataset.editVehicle));
 $("#inspectionList").innerHTML=inspections.length?inspections.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(r=>{const v=vehicles.find(x=>x.id===r.vehicleId);return `<article class="inspection-item"><div class="inspection-top"><b>${escapeHTML(v?v.make+' '+v.model:'รถที่ถูกลบ')}</b><span>${escapeHTML(r.date)}</span></div><div class="inspection-tags"><span>${escapeHTML(r.level)}</span>${r.code?`<span>${escapeHTML(r.code)}</span>`:''}${r.mileage?`<span>${escapeHTML(r.mileage)} กม.</span>`:''}</div>${r.symptom?`<p><b>อาการ/สิ่งที่พบ:</b> ${escapeHTML(r.symptom)}</p>`:''}${r.action?`<p><b>การดำเนินการ:</b> ${escapeHTML(r.action)}</p>`:''}<button class="delete-record" data-delete-inspection="${r.id}">ลบบันทึกนี้</button></article>`}).join(""):'<div class="empty">ยังไม่มีประวัติการตรวจสอบ</div>';
 $("#vehicleList").querySelectorAll('[data-delete-vehicle]').forEach(b=>b.onclick=()=>{if(!confirm('ลบรถคันนี้หรือไม่? ประวัติเดิมจะยังคงอยู่'))return;vehicles=vehicles.filter(v=>v.id!==b.dataset.deleteVehicle);saveGarage();renderGarage();});
 $("#inspectionList").querySelectorAll('[data-delete-inspection]').forEach(b=>b.onclick=()=>{if(!confirm('ลบบันทึกการตรวจสอบนี้หรือไม่?'))return;inspections=inspections.filter(r=>r.id!==b.dataset.deleteInspection);saveGarage();renderGarage();});
}
$("#inspectionDate").value=todayISO();
const FIELDS={make:"Make",model:"Model",year:"Year",engine:"Engine",plate:"Plate",trim:"Trim",engineCode:"EngineCode",gear:"Gear",fuel:"Fuel",mileage:"Mileage"};
const PRESETS={xl7:{model:"XL7 (ไม่ Hybrid)",from:2020,to:2023,fuel:"เบนซิน/แก๊สโซฮอล์",engine:"เบนซิน 1.5 ลิตร 1,462 ซีซี",note:"ช่วงปีโดยประมาณ 2020–2023 (พ.ศ. 2563–2566)"},xl7h:{model:"XL7 Hybrid",from:2024,to:2100,fuel:"เบนซิน Mild Hybrid",engine:"1.5 ลิตร 1,462 ซีซี + ISG (SHVS) แบตลิเธียม 12V",note:"ตั้งแต่ปี 2024 (พ.ศ. 2567)"}};
let maint=readLocalJSON("ect_maint",[]),editingId=null;
const newId=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now());
const hasHistory=id=>maint.some(r=>r.vehicleId===id)||inspections.some(r=>r.vehicleId===id);
const lockIdentity=on=>["Preset","Make","Model","Year"].forEach(k=>$("#vehicle"+k).disabled=on);
$("#vehiclePreset").onchange=e=>{const p=PRESETS[e.target.value];$("#presetNote").textContent=p?p.note+" โปรดตรวจกับเล่มทะเบียน/ตัวรถ":"";["Model","Year","Trim","Engine","EngineCode","Gear","Fuel"].forEach(k=>$("#vehicle"+k).value="");if(!p)return;const set={Make:"Suzuki",Model:p.model,Engine:p.engine,EngineCode:"K15B",Gear:"อัตโนมัติ 4 สปีด",Fuel:p.fuel};for(const k in set)$("#vehicle"+k).value=set[k];};
function editVehicle(id){const v=vehicles.find(x=>x.id===id);if(!v)return;$("#vehicleForm").reset();editingId=id;for(const k in FIELDS)$("#vehicle"+FIELDS[k]).value=v[k]||"";lockIdentity(hasHistory(id));$("#presetNote").textContent=hasHistory(id)?"รถคันนี้มีประวัติแล้ว จึงล็อกยี่ห้อ รุ่น และปี":"กำลังแก้ไขข้อมูลรถ";$("#vehicleForm").scrollIntoView();}
$("#vehicleForm").addEventListener("reset",()=>{editingId=null;lockIdentity(false);$("#presetNote").textContent="";});
$("#vehicleForm").addEventListener("submit",e=>{e.preventDefault();const d={};for(const k in FIELDS)d[k]=$("#vehicle"+FIELDS[k]).value.trim();if(!d.make||!d.model)return;
 const p=Object.values(PRESETS).find(x=>x.model===d.model);let y=Number(d.year);if(y>2400)y-=543;
 if(p&&!(editingId&&hasHistory(editingId))){if(!y){toast("กรุณาระบุปีรถ");return;}if((y<p.from||y>p.to)&&!confirm("ปีรถไม่ตรงช่วงของรุ่นนี้ ("+p.note+") ยืนยันบันทึกหรือไม่?"))return;}
 if(editingId)Object.assign(vehicles.find(v=>v.id===editingId),d);else vehicles.push({id:newId(),...d});
 saveGarage();e.target.reset();renderGarage();toast("บันทึกข้อมูลรถแล้ว");});
function renderMaint(){const s=$("#maintVehicle"),cur=s.value;s.innerHTML='<option value="">— เลือกรถ —</option>'+vehicles.map(v=>`<option value="${escapeHTML(v.id)}">${escapeHTML([v.make,v.model,v.year,v.plate].filter(Boolean).join(" "))}</option>`).join("");s.value=vehicles.some(v=>v.id===cur)?cur:(vehicles.length===1?vehicles[0].id:"");
 const list=maint.filter(r=>r.vehicleId===s.value).sort((a,b)=>b.date.localeCompare(a.date));
 $("#maintList").innerHTML=list.length?list.map(r=>`<article class="inspection-item"><div class="inspection-top"><b>${escapeHTML(r.type)}</b><span>${escapeHTML(r.date)}</span></div><p>${escapeHTML([r.mileage&&r.mileage+" กม.",r.cost&&r.cost+" บาท",r.detail].filter(Boolean).join(" · "))}</p><button class="delete-record" data-del="${escapeHTML(r.id)}">ลบ</button></article>`).join(""):'<div class="empty">ยังไม่มีประวัติของรถที่เลือก</div>';
 $("#maintList").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(!confirm("ลบรายการนี้หรือไม่?"))return;maint=maint.filter(r=>r.id!==b.dataset.del);saveMaint();renderMaint();});}
function saveMaint(){try{localStorage.setItem("ect_maint",JSON.stringify(maint));}catch(e){toast("พื้นที่จัดเก็บเต็ม");}}
$("#maintVehicle").onchange=renderMaint;
$("#exportMaint").onclick=()=>{const v=vehicles.find(x=>x.id===$("#maintVehicle").value);if(!v){toast("กรุณาเลือกรถก่อน");return;}
 const list=maint.filter(r=>r.vehicleId===v.id).sort((a,b)=>a.date.localeCompare(b.date));if(!list.length){toast("ยังไม่มีประวัติให้ส่งออก");return;}
 const rows=[["วันที่","ยี่ห้อ","รุ่น","ปี","ทะเบียน","เลขไมล์","รายการ","ค่าใช้จ่าย","รายละเอียด"],...list.map(r=>[r.date,v.make,v.model,v.year,v.plate,r.mileage,r.type,r.cost,r.detail])];
 const csv="\ufeff"+rows.map(x=>x.map(c=>{let t=String(c??"");if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="Engine-Code-Thai-Maintenance-"+todayISO()+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("ส่งออกประวัติแล้ว");};$("#maintDate").value=todayISO();
$("#maintForm").addEventListener("submit",e=>{e.preventDefault();const v=vehicles.find(x=>x.id===$("#maintVehicle").value),type=$("#maintType").value.trim();if(!v||!type){toast("เลือกรถและระบุรายการ");return;}
 const r={id:newId(),vehicleId:v.id,date:$("#maintDate").value,type,mileage:$("#maintMileage").value,cost:$("#maintCost").value,detail:$("#maintDetail").value.trim()};maint.push(r);saveMaint();
 if(Number(r.mileage)>Number(v.mileage||0)){v.mileage=r.mileage;saveGarage();}
 ["Type","Mileage","Cost","Detail"].forEach(k=>$("#maint"+k).value="");renderGarage();toast("บันทึกการบำรุงรักษาแล้ว");});
$("#inspectionForm").addEventListener('submit',e=>{e.preventDefault();const vehicleId=$("#inspectionVehicle").value;if(!vehicleId){toast('กรุณาเพิ่มและเลือกรถก่อน');return;}let code=$("#inspectionCode").value.trim().toUpperCase();if(code&&!/^[PBUC][0-9A-F]{4}$/.test(code)){toast('รูปแบบรหัสควรเป็นตัวอักษร 1 ตัวและตัวเลข/อักษร 4 ตัว');return;}if(code&&!DB.codes.some(x=>x.code===code)){if(!confirm('ไม่พบรหัสนี้ในคลังรหัสที่มีอยู่ ต้องการบันทึกเป็นข้อความที่ผู้ใช้ระบุหรือไม่?'))return;}
 inspections.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),vehicleId,date:$("#inspectionDate").value||todayISO(),mileage:$("#inspectionMileage").value.trim(),code,level:$("#inspectionLevel").value,symptom:$("#inspectionSymptom").value.trim(),action:$("#inspectionAction").value.trim()});saveGarage();e.target.reset();$("#inspectionDate").value=todayISO();renderGarage();toast('บันทึกผลตรวจสอบแล้ว');});
function exportInspections(){if(!inspections.length){toast('ยังไม่มีประวัติให้ส่งออก');return;}const rows=[['วันที่','ยี่ห้อ','รุ่น','ปี','ทะเบียน','เลขไมล์','รหัส OBD-II','ระดับที่ผู้ใช้ประเมิน','อาการ/สิ่งที่พบ','การตรวจสอบ/ดำเนินการ'],...inspections.map(r=>{const v=vehicles.find(x=>x.id===r.vehicleId)||{};return [r.date,v.make||'',v.model||'',v.year||'',v.plate||'',r.mileage,r.code,r.level,r.symptom,r.action]})];const csv='\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Engine-Code-Thai-Inspection-Records.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('ส่งออกรายงานแล้ว');}
$("#exportInspections").addEventListener('click',exportInspections);


// Full local-data backup and restore. Backup files contain only data stored on this device.
function exportFullBackup(){
 const payload={format:"engine-code-thai-backup",schemaVersion:1,exportedAt:new Date().toISOString(),appVersion:APP_VERSION,
  data:{saved:[...saved],recent:[...recent],vehicles,inspections,maint}};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="Engine-Code-Thai-Backup-"+todayISO()+".json";a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1500);toast("สร้างไฟล์สำรองข้อมูลแล้ว");
}
function validBackupObject(obj){
 if(!obj||obj.format!=="engine-code-thai-backup"||obj.schemaVersion!==1||!obj.data)return false;
 const d=obj.data;
 if(!Array.isArray(d.saved)||!Array.isArray(d.recent)||!Array.isArray(d.vehicles)||!Array.isArray(d.inspections))return false;
 if(!d.saved.every(x=>typeof x==="string"&&/^[PBUC][0-9A-F]{4}$/.test(x)))return false;
 if(!d.recent.every(x=>typeof x==="string"&&/^[PBUC][0-9A-F]{4}$/.test(x)))return false;
 if(!d.vehicles.every(v=>v&&typeof v.id==="string"&&typeof v.make==="string"&&typeof v.model==="string"))return false;
 const ids=new Set(d.vehicles.map(v=>v.id));
 return d.inspections.every(r=>r&&typeof r.id==="string"&&typeof r.vehicleId==="string"&&typeof r.date==="string");
}
async function importFullBackup(file){
 if(!file)return;
 try{
  const obj=JSON.parse(await file.text());
  if(!validBackupObject(obj)){toast("ไฟล์สำรองไม่ถูกต้องหรือไม่รองรับ");return;}
  if(!confirm("นำเข้าข้อมูลจากไฟล์นี้หรือไม่? ข้อมูลปัจจุบันในอุปกรณ์จะถูกแทนที่"))return;
  const d=obj.data,validCodes=new Set(DB.codes.map(x=>x.code));
  const nextSaved=[...new Set(d.saved.filter(x=>validCodes.has(x)))];
  const nextRecent=[...new Set(d.recent.filter(x=>validCodes.has(x)))].slice(0,30);
  const nextVehicles=d.vehicles.map(v=>({id:v.id,make:String(v.make).slice(0,40),model:String(v.model).slice(0,50),year:String(v.year||"").slice(0,4),engine:String(v.engine||"").slice(0,50),plate:String(v.plate||"").slice(0,20),trim:String(v.trim||"").slice(0,40),engineCode:String(v.engineCode||"").slice(0,20),gear:String(v.gear||"").slice(0,30),fuel:String(v.fuel||"").slice(0,30),mileage:String(v.mileage||"").slice(0,10)}));
  const ids=new Set(nextVehicles.map(v=>v.id));
  const nextInspections=d.inspections.map(r=>({id:r.id,vehicleId:r.vehicleId,date:String(r.date).slice(0,10),mileage:String(r.mileage||"").slice(0,20),code:String(r.code||"").slice(0,5).toUpperCase(),level:String(r.level||"").slice(0,80),symptom:String(r.symptom||"").slice(0,500),action:String(r.action||"").slice(0,500)}));
  // Validate all values before mutating in-memory state.
  const entries=[["ect_saved",nextSaved],["ect_recent",nextRecent],["ect_vehicles",nextVehicles],["ect_inspections",nextInspections],["ect_maint",(Array.isArray(d.maint)?d.maint:[]).filter(r=>r&&typeof r.vehicleId==="string"&&typeof r.date==="string"&&typeof r.type==="string")]];
  entries.forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)));
  saved.clear();nextSaved.forEach(x=>saved.add(x));recent=nextRecent;vehicles=nextVehicles;inspections=nextInspections;maint=entries[4][1];$("#vehicleForm").reset();
  renderCodes();renderSaved();renderGarage();toast("กู้คืนข้อมูลเรียบร้อย");
 }catch(e){toast("อ่านไฟล์หรือบันทึกข้อมูลไม่สำเร็จ");}
}
$("#exportBackup").addEventListener("click",exportFullBackup);
$("#importBackupBtn").addEventListener("click",()=>$("#importBackupFile").click());
$("#importBackupFile").addEventListener("change",async e=>{await importFullBackup(e.target.files&&e.target.files[0]);e.target.value="";});


initOemCatalog();
init();
$$("[data-saved-tab]").forEach(b=>b.addEventListener("click",()=>{savedTab=b.dataset.savedTab;$("#exportSaved").hidden=savedTab!=="saved";$$("[data-saved-tab]").forEach(x=>x.classList.toggle("selected",x===b));renderSaved()}));
$("#exportSaved").addEventListener("click",exportSaved);
