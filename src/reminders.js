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
  entry.tasks.push({submission:a.submission,round:a.round,due:a.reviewDue,days,reminder:rem,category:after?"Reminder setelah penerimaan":rem?"Reminder sebelum / waktu tidak pasti":"Belum ada tanggal reminder"});
  people.set(a.username,entry);
 }
 summary.reviewersRemindedOverdue=remindedUsers.size;summary.reviewersAfterAcceptance=afterUsers.size;
 return {summary:validateReminderSummary(summary),people:[...people.values()].sort((a,b)=>b.after-a.after||b.reminded-a.reminded||b.maxDays-a.maxDays||a.name.localeCompare(b.name,"id"))};
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function privateReminderHTML(result,stamp){
 const s=result.summary;
 return '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>RESTI - Monitoring Reminder Internal</title><style>body{font:15px system-ui;margin:24px auto;max-width:1200px;padding:0 16px;color:#17243a;background:#f6f5f0}h1{font-size:28px}p{line-height:1.5}table{border-collapse:collapse;background:white;width:100%;font-size:13px}th,td{padding:10px;border:1px solid #ddd;text-align:left;vertical-align:top}th{background:#17243a;color:white;position:sticky;top:0}details{margin:8px 0}summary{cursor:pointer}.wrap{overflow:auto}.priority{color:#a3212d;font-weight:700}small{color:#555}</style><h1>RESTI | Monitoring Reminder Internal</h1><p><strong>KHUSUS ADMINISTRATOR - JANGAN UNGGAH KE GITHUB</strong><br>Snapshot: '+esc(stamp)+' (UTC)</p><p>'+s.overdue+' penugasan diterima, terlambat dan belum selesai; '+s.overdueReminded+' memiliki tanggal reminder ('+s.reviewersRemindedOverdue+' akun reviewer); '+s.overdueAfterAcceptance+' memiliki reminder tercatat setelah penerimaan; '+s.overdueEarlierOrUnclear+' lebih awal atau waktu tidak pasti. '+s.overdueWithoutReminder+' tanpa tanggal reminder. Ini bukan bukti jumlah email atau penerimaan email.</p><p>Urutan: jumlah reminder setelah penerimaan, jumlah reminder tercatat, lalu keterlambatan maksimum. Periksa penugasan aktual di OJS sebelum menindaklanjuti.</p><div class="wrap"><table><thead><tr><th>Reviewer / akun OJS</th><th>Tugas terlambat</th><th>Reminder setelah diterima</th><th>Reminder lebih awal / tidak pasti</th><th>Tanpa reminder</th><th>Maks. hari terlambat</th><th>Detail penugasan</th></tr></thead><tbody>'+result.people.map(p=>'<tr><td>'+esc(p.name)+'<br><small>'+esc(p.username)+'</small></td><td>'+p.overdue+'</td><td class="priority">'+p.after+'</td><td>'+p.unclear+'</td><td>'+p.noReminder+'</td><td>'+p.maxDays+'</td><td><details><summary>Lihat '+p.tasks.length+' tugas</summary>'+p.tasks.sort((a,b)=>b.days-a.days).map(t=>'<p>Submission '+esc(t.submission)+' / ronde '+esc(t.round)+'<br>Deadline: '+esc(t.due)+' ('+t.days+' hari)<br>Reminder: '+esc(t.reminder||"tidak tercatat")+'<br>'+esc(t.category)+'</p>').join("")+'</details></td></tr>').join("")+'</tbody></table></div></html>';
}
