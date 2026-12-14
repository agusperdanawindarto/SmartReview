import {openInternal,aes} from "./internal-envelope.js";
import {getDeviceKey,saveDeviceKey,clearDeviceKey} from "./device-access.js";
import {reminderViews,filterReminderPeople,validateInternalReminder} from "./reminder-detail.js";
import {lexicalMatch,topicEvidence} from "./core.js";
import {checkPublicSnapshot,isStale,synthetic,stateInfo,canRecommend,balanceScore,byWorkload} from "./public-snapshot.js";
const $=id=>document.getElementById(id);
let data=null,ranked=[],limit=5,dirLimit=12,busy=false,generation=0;
const labels=Object.fromEntries(Object.entries(stateInfo).map(([k,v])=>[k,v.label]));
const el=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
function status(){if(!data)return;const stale=isStale(data);$("headerStatus").textContent=data.mode==="synthetic"?"Data fiktif":stale?"Data kedaluwarsa":"Snapshot publik";$("snapshotStatus").textContent=data.mode==="synthetic"?"MODE DEMO — seluruh profil fiktif. Jangan digunakan untuk penugasan.":(stale?"Snapshot kedaluwarsa. Rekomendasi ditahan. ":"")+"Data per "+new Date(data.exportedAt).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB. Batas beban efektif 3; verifikasi OJS sebelum menugaskan.";$("find").disabled=busy||stale;}
function chooseFilter(value){$("loadFilter").value=value;dirLimit=12;renderDirectory();for(const b of $("metrics").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.state===value));}
function load(p){data=checkPublicSnapshot(p);generation++;ranked=[];limit=5;dirLimit=12;$("workspace").hidden=false;$("results").replaceChildren();$("showMore").hidden=true;$("metrics").replaceChildren();
const groups=[["all","Total reviewer",data.reviewers.length],...["light","limited","full","review-check","hold","unverified"].filter(s=>s!=="hold"||data.reviewers.some(r=>r.state===s)).map(s=>[s,stateInfo[s].label,data.reviewers.filter(r=>r.state===s).length])];
for(const [s,k,v] of groups){const b=el("button","","metric metric-filter "+(stateInfo[s]?.cls||""));b.type="button";b.dataset.state=s;b.setAttribute("aria-pressed",String($("loadFilter").value===s));b.append(el("small",k),el("strong",String(v)),el("small",s==="all"?"Lihat semua":stateInfo[s].band==="—"?"Status tidak pasti":"Beban efektif "+stateInfo[s].band));b.addEventListener("click",()=>{chooseFilter(s);$("directory").scrollIntoView({block:"start",behavior:"smooth"});});$("metrics").append(b);}
status();renderDirectory();renderReminder();void unlockInternal(data);}
let internalReminder=null,activeReminder=null,internalLoading=false,internalError="";
// The same canonical URL is used on every authorized browser.
let accessKey=null, unlockVersion=0;
let migrationCode=new URLSearchParams(location.hash.slice(1)).get("internal");
if(migrationCode)history.replaceState(null,"",location.pathname+location.search);
const deviceReady=(async()=>{try{accessKey=await getDeviceKey()||null;}catch{} })();
function accessStatus(){const ready=Boolean(internalReminder);$("editorAccessStatus").textContent=ready?"Akses internal aktif pada browser ini.":"Akses internal belum diaktifkan pada browser ini.";$("editorActivate").hidden=ready;$("editorLock").hidden=!ready&&!accessKey;}
async function activateEditor(code){
 if(!data?.internalEnvelope)throw Error("Snapshot internal belum tersedia.");
 const snapshot=data,k=await aes(code.trim(),"decrypt");
 const detail=validateInternalReminder(await openInternal(snapshot.internalEnvelope,k,snapshot.exportedAt),snapshot);
 if(data!==snapshot)throw Error("Snapshot berubah. Ulangi aktivasi.");
 await saveDeviceKey(k);accessKey=k;internalReminder=detail;internalError="";accessStatus();if(activeReminder)renderReminderRows();
}
async function unlockInternal(snapshot){
 const v=++unlockVersion;internalLoading=true;internalError="";
 await deviceReady;if(v!==unlockVersion||data!==snapshot)return;
 try{
  if(migrationCode&&snapshot.internalEnvelope){const code=migrationCode;migrationCode=null;await activateEditor(code);}
  else if(accessKey&&snapshot.internalEnvelope){const candidate=validateInternalReminder(await openInternal(snapshot.internalEnvelope,accessKey,snapshot.exportedAt),snapshot);if(v===unlockVersion&&data===snapshot)internalReminder=candidate;}
 }catch{if(v===unlockVersion&&data===snapshot){internalReminder=null;internalError="Aktivasi perangkat diperlukan kembali.";}}
 finally{if(v===unlockVersion&&data===snapshot){internalLoading=false;accessStatus();if(activeReminder)renderReminderRows();}}
}
$("editorActivate").addEventListener("submit",async e=>{e.preventDefault();const input=$("editorCode");try{await activateEditor(input.value);input.value="";}catch{$("editorAccessStatus").textContent="Kode akses tidak valid atau penyimpanan browser tidak tersedia.";}});
$("editorLock").addEventListener("click",async()=>{++unlockVersion;accessKey=null;internalReminder=null;migrationCode=null;internalLoading=false;internalError="";try{await clearDeviceKey();}catch{$("editorAccessStatus").textContent="Hapus data situs pada pengaturan browser untuk mencabut akses.";}accessStatus();if(activeReminder)renderReminderRows();});
function reminderBack(){
 activeReminder=null;$("reminderDetails").hidden=true;$("reminderOverview").hidden=false;$("reminderSearch").value="";$("reminderRows").replaceChildren();$("reminderMetrics").querySelector("button")?.focus();
}
function renderReminder(){
 const target=$("reminderMetrics"),note=$("reminderNote");target.replaceChildren();
 if(internalReminder&&internalReminder.exportedAt!==data.exportedAt)internalReminder=null;
 if(!data.reminderSummary){reminderBack();note.textContent="Ringkasan reminder belum tersedia pada snapshot ini.";return;}
 const s=data.reminderSummary;
 for(const [key,label,cls] of reminderViews){
  const card=el("button","","metric metric-filter "+cls);card.type="button";card.dataset.reminder=key;card.append(el("small",label),el("strong",String(s[key])),el("small","Lihat detail"));card.addEventListener("click",()=>openReminder(key));target.append(card);
 }
 note.textContent="Dari "+s.accepted+" penugasan diterima yang belum selesai. Cakupan seluruh akun pada CSV OJS. Klik kategori untuk detail. Pada perangkat yang sudah diaktifkan, tabel langsung tampil.";
 if(activeReminder)openReminder(activeReminder);
}
function openReminder(key){
 if(!data?.reminderSummary)return;const view=reminderViews.find(v=>v[0]===key);if(!view)return;
 activeReminder=key;$("reminderOverview").hidden=true;$("reminderDetails").hidden=false;$("reminderHeading").textContent=view[1];$("reminderDefinition").textContent=view[3];$("reminderValue").textContent=String(data.reminderSummary[key])+(key==="reviewersRemindedOverdue"?" akun":" tugas");
 $("reminderHeading").focus();renderReminderRows();
}
function renderReminderRows(){
 const rows=$("reminderRows");rows.replaceChildren();$("reminderTable").hidden=!internalReminder;
  $("internalAccess").hidden=Boolean(internalReminder);
 $("internalStatus").textContent=internalLoading?"Membuka data internal...":internalError||"Aktifkan akses editor satu kali pada bagian atas halaman. Setelah itu gunakan alamat yang sama tanpa upload file.";
 if(!internalReminder||!activeReminder){$("reminderMatch").textContent="";return;}
 const filtered=filterReminderPeople(internalReminder.people,activeReminder,$("reminderSearch").value);
 $("reminderMatch").textContent=filtered.length+" akun • "+filtered.reduce((n,p)=>n+p.tasks.length,0)+" penugasan sesuai filter";
 for(const p of filtered){
  const tasks=[...p.tasks].sort((a,b)=>b.days-a.days);
  for(const [i,t] of tasks.entries()){
   const tr=el("tr");if(i===0){tr.className="reviewer-group";const name=el("td","","reviewer-name");name.rowSpan=tasks.length;name.append(el("strong",p.name),el("small",p.username),el("small",tasks.length+" penugasan"));tr.append(name);}
   const title=el("td","","paper-title");title.append(el("strong",t.title||"Judul tidak tersedia di CSV"),el("small","Submission "+t.submission+" · ronde "+t.round));
   tr.append(title,el("td",t.reminder||"Belum tercatat"),el("td",t.due),el("td",t.days+" hari","load-full"));rows.append(tr);
  }
 }
 if(!filtered.length){const tr=el("tr"),td=el("td","Tidak ada hasil sesuai pencarian.");td.colSpan=5;tr.append(td);rows.append(tr);}
}
$("reminderBack").addEventListener("click",reminderBack);
$("reminderSearch").addEventListener("input",renderReminderRows);
function renderDirectory(){if(!data)return;const q=$("filter").value.toLowerCase().trim(),f=$("loadFilter").value,sort=$("loadSort").value;const rows=data.reviewers.filter(r=>(f==="all"||f===r.state)&&(r.name+" "+r.affiliation+" "+r.expertise).toLowerCase().includes(q)).sort(sort==="name"?(a,b)=>a.name.localeCompare(b.name,"id"):sort==="full"?(a,b)=>{const priority={full:0,hold:1,"review-check":2,limited:3,light:4,unverified:5};return priority[a.state]-priority[b.state]||a.name.localeCompare(b.name,"id");}:byWorkload);
$("directoryCount").textContent=rows.length+" dari "+data.reviewers.length+" profil";$("directoryRows").replaceChildren();for(const r of rows.slice(0,dirLimit)){const tr=el("tr"),td=el("td"),info=stateInfo[r.state];td.append(el("strong",r.name),el("small",r.affiliation),el("small",r.expertise));const st=el("td");st.append(el("span",info.label,"load-pill "+info.cls));tr.append(td,el("td",info.band,"load-band"),st);$("directoryRows").append(tr);}if(!rows.length){const tr=el("tr"),td=el("td","Tidak ada reviewer sesuai filter.","muted");td.colSpan=3;tr.append(td);$("directoryRows").append(tr);}$("directoryMore").hidden=rows.length<=dirLimit;}
function renderRank(){$("results").replaceChildren();for(const [i,r] of ranked.slice(0,limit).entries()){const card=el("article","","candidate"),body=el("div"),score=el("div","","score");body.append(el("h3",r.name),el("p",r.affiliation+" · "+r.expertise),el("p",labels[r.state]+" · Beban efektif "+stateInfo[r.state].band,"load-pill "+stateInfo[r.state].cls));score.append(el("strong",r.score.toFixed(2)),el("small","skor prioritas"),el("small","relevansi "+r.relevance.toFixed(2)));card.append(el("div",String(i+1).padStart(2,"0"),"position"),body,score);$("results").append(card);}$("showMore").hidden=ranked.length<=limit;}
$("demo").addEventListener("click",()=>load(synthetic()));
$("filter").addEventListener("input",()=>{dirLimit=12;renderDirectory();});
$("loadFilter").addEventListener("change",e=>chooseFilter(e.target.value));$("loadSort").addEventListener("change",()=>{dirLimit=12;renderDirectory();});
$("directoryMore").addEventListener("click",()=>{dirLimit+=25;renderDirectory();});$("showMore").addEventListener("click",()=>{limit+=10;renderRank();});
$("engine").addEventListener("change",()=>{$("threshold").value=$("engine").value==="semantic"?".75":".2";});
$("findForm").addEventListener("submit",async e=>{e.preventDefault();if(!data||busy||isStale(data))return;const g=generation;busy=true;status();$("results").replaceChildren();try{const title=$("title").value.trim(),min=Number($("threshold").value);if(!title||!Number.isFinite(min)||min<0||min>1)throw Error("Periksa judul dan ambang skor.");let sim=null;if($("engine").value==="semantic"){const {semanticSimilarities}=await import("./semantic.js");sim=await semanticSimilarities(title,data.reviewers,()=>{});}if(g!==generation)return;ranked=data.reviewers.map((r,i)=>{const relevance=sim?sim[i]:lexicalMatch(title,r.expertise);return {...r,relevance,score:balanceScore(relevance,r.state)};}).filter(r=>canRecommend(r)&&r.expertise.trim()&&topicEvidence(title,r.expertise).pass&&Number.isFinite(r.relevance)&&r.relevance>=min).sort((a,b)=>b.score-a.score||byWorkload(a,b));limit=5;$("rankInfo").textContent=ranked.length?ranked.length+" kandidat. Prioritas: 65% relevansi + 35% ketersediaan. Cek konflik, penugasan sebelumnya dan beban aktual di OJS.":"Tidak ada kandidat yang memenuhi kriteria.";renderRank();}catch(err){$("rankInfo").textContent="Pencarian gagal: "+err.message;}finally{busy=false;status();}});
async function refresh(){if(busy)return;try{const r=await fetch("./data/weekly.public.json",{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error("HTTP "+r.status);const p=checkPublicSnapshot(await r.json());if(p.mode!=="approved-public")throw Error("Snapshot produksi belum tersedia");if(!data||data.mode!=="approved-public"||JSON.stringify(data)!==JSON.stringify(p))load(p);else status();$("demo").hidden=true;}catch{if(data&&data.mode==="approved-public"){status();}else if(!data){$("snapshotStatus").textContent="Belum ada snapshot publik yang disetujui. Data aktual tetap privat.";$("workspace").hidden=true;}}}
refresh();setInterval(refresh,30000);window.addEventListener("focus",refresh);
