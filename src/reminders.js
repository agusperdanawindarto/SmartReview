import {reminderViews} from "./reminder-detail.js";
import {parseCSV} from "./core.js";

export const reminderKeys=["accepted","overdue","overdueReminded","overdueAfterAcceptance","overdueEarlierOrUnclear","overdueWithoutReminder","remindedNotOverdue","missingDue","reviewersRemindedOverdue","reviewersAfterAcceptance"];
export function validateReminderSummary(s){
 if(!s||Object.keys(s).sort().join(",")!==[...reminderKeys].sort().join(",")||reminderKeys.some(k=>!Number.isSafeInteger(s[k])||s[k]<0))throw Error("Invalid reminder aggregate");
 if(s.overdue!==s.overdueReminded+s.overdueWithoutReminder||s.overdueReminded!==s.overdueAfterAcceptance+s.overdueEarlierOrUnclear||s.overdue+s.missingDue>s.accepted||s.remindedNotOverdue>s.accepted-s.overdue-s.missingDue||s.reviewersRemindedOverdue>s.overdueReminded||s.reviewersAfterAcceptance>s.overdueAfterAcceptance||s.reviewersAfterAcceptance>s.reviewersRemindedOverdue)throw Error("Inconsistent reminder aggregate");
 return s;
}
const validDate=v=>/^\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}:\d{2})?$/.test(v)&&Number.isFinite(Date.parse(v.replace(" ","T")+"Z"));
function afterAcceptance(rem,confirmed){
 if(rem.slice(0,10)!==confirmed.slice(0,10))return rem.slice(0,10)>confirmed.slice(0,10);
 return rem.length===19&&confirmed.length===19&&rem>confirmed;
}
export function reminderMonitoring(raw,assignments,asOf){
 const {headers,rows}=parseCSV(raw);
 if(!headers.includes("Submission Title"))throw Error("Kolom Submission Title tidak tersedia.");
 if(!headers.includes("Date Reminded"))throw Error("Kolom Date Reminded tidak tersedia. Gunakan OJS Review Report lengkap.");
 if(rows.length!==assignments.length)throw Error("Jumlah record reminder tidak cocok.");
 const summary=Object.fromEntries(reminderKeys.map(k=>[k,0])),people=new Map(),remindedUsers=new Set(),afterUsers=new Set();
 for(let i=0;i<rows.length;i++){
  const r=rows[i],a=assignments[i],rem=r["Date Reminded"].trim();
  if(r.Reviewer.trim()!==a.username||r["Submission ID"].trim()!==a.submission||r.Round.trim()!==a.round||r.Stage.trim()!==a.stage)throw Error("Urutan penugasan tidak cocok.");
  if(rem&&(!validDate(rem)||rem.slice(0,10)>asOf))throw Error("Tanggal reminder tidak valid.");
  if(a.status!=="accepted")continue;
  summary.accepted++;
  if(!a.reviewDue){summary.missingDue++;continue;}
  if(a.reviewDue>=asOf){if(rem)summary.remindedNotOverdue++;continue;}
  summary.overdue++;
  const days=Math.round((Date.parse(asOf)-Date.parse(a.reviewDue))/86400000);
  const confirmed=r["Date Confirmed"].trim();
  const after=Boolean(rem&&afterAcceptance(rem,confirmed));
  if(rem){summary.overdueReminded++;remindedUsers.add(a.username);if(after){summary.overdueAfterAcceptance++;afterUsers.add(a.username);}else summary.overdueEarlierOrUnclear++;}
  else summary.overdueWithoutReminder++;
  const entry=people.get(a.username)||{name:[r["Given Name"],r["Family Name"]].filter(Boolean).join(" ").trim()||a.username,username:a.username,overdue:0,reminded:0,after:0,unclear:0,noReminder:0,maxDays:0,lastReminder:"",tasks:[]};
  entry.overdue++;entry.maxDays=Math.max(entry.maxDays,days);if(rem){entry.reminded++;if(after)entry.after++;else entry.unclear++;if(rem>entry.lastReminder)entry.lastReminder=rem;}else entry.noReminder++;
  entry.tasks.push({title:r["Submission Title"].trim(),submission:a.submission,round:a.round,due:a.reviewDue,days,reminder:rem,category:after?"Reminder setelah penerimaan":rem?"Reminder sebelum / waktu tidak pasti":"Belum ada tanggal reminder"});
  people.set(a.username,entry);
 }
 summary.reviewersRemindedOverdue=remindedUsers.size;summary.reviewersAfterAcceptance=afterUsers.size;
 return {summary:validateReminderSummary(summary),people:[...people.values()].sort((a,b)=>b.after-a.after||b.reminded-a.reminded||b.maxDays-a.maxDays||a.name.localeCompare(b.name,"id"))};
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function privateReminderHTML(result,stamp){
 const s=result.summary, cards=reminderViews.map(([key,label])=>'<button class="tile" type="button" data-key="'+esc(key)+'"><small>'+esc(label)+'</small><strong>'+s[key]+'</strong><small>Lihat daftar paper</small></button>').join("");
 const rows=result.people.flatMap((p,i)=>p.tasks.map(t=>'<tr data-person="'+i+'" data-kind="'+(t.category==="Reminder setelah penerimaan"?"after":t.reminder?"unclear":"none")+'" data-days="'+t.days+'"><td class="reviewer"><strong>'+esc(p.name)+'</strong><br><small>'+esc(p.username)+'</small></td><td class="paper">'+esc(t.title||"Judul tidak tersedia di CSV")+'<small>Submission '+esc(t.submission)+' · ronde '+esc(t.round)+'</small></td><td>'+esc(t.reminder||"Belum tercatat")+'</td><td>'+esc(t.due)+'</td><td class="late">'+t.days+' hari</td></tr>')).join("");
 return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>RESTI | Monitoring Reminder Internal</title><style>*{box-sizing:border-box}body{font:14px system-ui;margin:24px auto;max-width:1400px;padding:0 20px;color:#17243a;background:#f6f5f0}h1{font-size:29px}h2{font-size:23px}p{line-height:1.6}small{color:#667386}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px;margin:22px 0}.tile{background:white;border:1px solid #dedbd0;border-radius:12px;text-align:left;padding:16px;color:#17243a;cursor:pointer}.tile:hover,.tile:focus-visible{border-color:#b68b47}.tile strong{display:block;font-size:27px;margin:8px 0}.tile small{display:block}button,input{font:inherit;padding:10px 14px}button{cursor:pointer}#back{background:white;border:1px solid #d6d3ca;border-radius:8px}input{width:min(100%,420px);border:1px solid #ccc;border-radius:8px;background:white}.wrap{overflow:auto;max-height:75vh;border:1px solid #dedbd0;border-radius:10px}table{border-collapse:collapse;width:100%;min-width:740px;background:white}th,td{text-align:left;padding:12px;border-bottom:1px solid #e1e1db;vertical-align:top}th{background:#17243a;color:white;position:sticky;top:0;z-index:1}.reviewer{width:22%;min-width:155px;background:#fbfaf6}.paper{min-width:260px;overflow-wrap:anywhere}.paper small{display:block;margin-top:6px}.late{color:#a3212d;font-weight:700;white-space:nowrap}tr.group-start td{border-top:2px solid #c5c2b8}[hidden]{display:none!important}@media(max-width:650px){body{padding:0 12px}h1{font-size:24px}.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}</style></head><body><h1>RESTI | Monitoring Reminder Internal</h1><p><strong>KHUSUS EDITOR BERWENANG — JANGAN PUBLIKASIKAN</strong><br>Snapshot: ${esc(stamp)} (UTC)</p><p>Data bersumber dari CSV OJS. Date Reminded adalah tanggal reminder tercatat per penugasan, bukan histori seluruh email. Judul kosong ditandai sesuai sumber. Periksa status aktual di OJS.</p><div id="overview" class="tiles">${cards}</div><section id="detail" hidden><button id="back" type="button">← Kembali ke dashboard</button><h2 id="heading" tabindex="-1"></h2><label>Cari reviewer, judul paper, ID submission <input id="search" type="search" placeholder="Ketik kata kunci…"></label><p id="match" role="status"></p><div class="wrap"><table><thead><tr><th>Nama reviewer</th><th>Judul paper / ID submission</th><th>Tanggal send reminder</th><th>Deadline review</th><th>Terlambat</th></tr></thead><tbody id="rows">${rows}</tbody></table></div></section><script>
const q=id=>document.getElementById(id),filters={overdue:["after","unclear","none"],overdueReminded:["after","unclear"],overdueAfterAcceptance:["after"],overdueEarlierOrUnclear:["unclear"],overdueWithoutReminder:["none"],reviewersRemindedOverdue:["after","unclear"]};
const all=[...q("rows").querySelectorAll("tr")],groups=new Map();for(const r of all){const a=groups.get(r.dataset.person)||[];a.push(r);groups.set(r.dataset.person,a);}let current=null;
function show(){const term=q("search").value.trim().toLowerCase(),matches=[];for(const a of groups.values()){const rows=a.filter(r=>filters[current].includes(r.dataset.kind));const name=a[0].cells[0].textContent.toLowerCase();const filtered=rows.filter(r=>!term||name.includes(term)||r.cells[1].textContent.toLowerCase().includes(term));if(filtered.length)matches.push(filtered.sort((a,b)=>Number(b.dataset.days)-Number(a.dataset.days)));}
matches.sort((a,b)=>Number(b[0].dataset.days)-Number(a[0].dataset.days));q("rows").replaceChildren();let count=0;for(const a of matches){a.forEach((r,i)=>{r.classList.toggle("group-start",i===0);r.cells[0].style.display=i===0?"":"none";r.cells[0].rowSpan=i===0?a.length:1;q("rows").append(r);count++;});}q("match").textContent=matches.length+" akun reviewer / "+count+" penugasan";}
document.querySelectorAll(".tile").forEach(b=>b.onclick=()=>{current=b.dataset.key;q("heading").textContent=b.querySelector("small").textContent;q("overview").hidden=true;q("detail").hidden=false;q("search").value="";show();q("heading").focus();});
q("back").onclick=()=>{q("detail").hidden=true;q("overview").hidden=false;q("overview").querySelector("button").focus();};q("search").oninput=show;
</script></body></html>`;
}
