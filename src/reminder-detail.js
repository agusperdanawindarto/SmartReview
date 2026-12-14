export const reminderViews=[
 ["overdue","Review terlambat","","Penugasan telah diterima, belum selesai dan melewati deadline."],
 ["overdueReminded","Sudah ada reminder","load-full","Penugasan terlambat dengan tanggal reminder tercatat."],
 ["overdueAfterAcceptance","Reminder setelah diterima","load-full","Reminder tercatat setelah waktu penerimaan penugasan."],
 ["overdueEarlierOrUnclear","Reminder lebih awal / tidak pasti","load-check","Tanggal reminder lebih awal atau urutannya terhadap penerimaan tidak pasti."],
 ["overdueWithoutReminder","Belum ada reminder","load-check","Penugasan terlambat tanpa tanggal reminder tercatat."],
 ["reviewersRemindedOverdue","Akun reviewer terlambat + reminder","","Jumlah akun unik yang memiliki penugasan terlambat dengan reminder."]
];
const category={
 overdue:()=>true,
 overdueReminded:t=>Boolean(t.reminder),
 overdueAfterAcceptance:t=>t.category==="Reminder setelah penerimaan",
 overdueEarlierOrUnclear:t=>Boolean(t.reminder)&&t.category!=="Reminder setelah penerimaan",
 overdueWithoutReminder:t=>!t.reminder,
 reviewersRemindedOverdue:t=>Boolean(t.reminder)
};
export function filterReminderPeople(people,key,query=""){
 if(!Object.hasOwn(category,key))throw Error("Kategori tidak valid.");
 const q=query.trim().toLocaleLowerCase("id");
 return people.map(p=>({...p,tasks:p.tasks.filter(category[key])})).filter(p=>p.tasks.length&&(!q||(p.name+" "+p.username+" "+p.tasks.map(t=>t.submission+" "+(t.title||"")).join(" ")).toLocaleLowerCase("id").includes(q))).map(p=>({...p,maxDays:Math.max(...p.tasks.map(t=>t.days))})).sort((a,b)=>b.maxDays-a.maxDays||b.tasks.length-a.tasks.length||a.name.localeCompare(b.name,"id"));
}
export function validateInternalReminder(p,snapshot){
 if(!p||Object.keys(p).sort().join(",")!=="exportedAt,people,schema,summary"||p.schema!==1||p.exportedAt!==snapshot.exportedAt||!Array.isArray(p.people)||p.people.length>20000)throw Error("File internal tidak sesuai tanggal snapshot.");
 if(!p.summary||Object.keys(p.summary).length!==Object.keys(snapshot.reminderSummary).length||Object.entries(snapshot.reminderSummary).some(([k,v])=>p.summary[k]!==v))throw Error("Ringkasan file internal berbeda dari snapshot.");
 const users=new Set();
 for(const x of p.people){
  if(!x||typeof x.name!=="string"||!x.name.trim()||typeof x.username!=="string"||!x.username||users.has(x.username)||!Array.isArray(x.tasks)||!x.tasks.length)throw Error("Profil internal tidak valid.");
  users.add(x.username);
  for(const t of x.tasks){
   if(!t||![t.submission,t.round,t.due,t.reminder,t.category,t.title].every(v=>typeof v==="string")||!Number.isSafeInteger(t.days)||t.days<1||!["Reminder setelah penerimaan","Reminder sebelum / waktu tidak pasti","Belum ada tanggal reminder"].includes(t.category)||Boolean(t.reminder)!==(t.category!=="Belum ada tanggal reminder"))throw Error("Penugasan internal tidak valid atau file versi lama; gunakan laporan terbaru.");
  }
 }
 for(const [key] of reminderViews){const rows=filterReminderPeople(p.people,key);const count=key==="reviewersRemindedOverdue"?rows.length:rows.reduce((n,r)=>n+r.tasks.length,0);if(count!==snapshot.reminderSummary[key])throw Error("Jumlah detail tidak cocok: "+key);}
 return p;
}
