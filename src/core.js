export function parseCSV(input){
  const s=input.replace(/^\uFEFF/,""); const rows=[];let row=[],field="",quoted=false,closed=false;
  for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
    if(c==='"'&&!field&&!closed){quoted=true;continue;}
    if(c===','){row.push(field);field="";closed=false;continue;}
    if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(x=>x!==""))rows.push(row);row=[];field="";closed=false;continue;}
    if(closed||c==='"')throw Error("Format CSV tidak valid.");field+=c;
  }if(quoted)throw Error("CSV terpotong: kutip belum ditutup.");row.push(field);if(row.some(x=>x!==""))rows.push(row);const headers=rows.shift();if(!headers)throw Error("CSV kosong.");if(new Set(headers).size!==headers.length)throw Error("Header ganda.");return {headers,rows:rows.map((r,i)=>{if(r.length!==headers.length)throw Error("Jumlah kolom tidak sesuai pada baris data "+(i+1));return Object.fromEntries(headers.map((h,j)=>[h,r[j]]));})};
}

export function keyOf(a){return JSON.stringify([a.submission,a.round,a.stage,a.username]);}

export function statusOf(a){if(a.cancelled)return "cancelled";if(a.declined)return "declined";if(a.completed)return "completed";if(a.confirmed)return "accepted";if(a.notified)return "pending";return "unsent";}

export function importReport(text,asOf){
  const {headers,rows}=parseCSV(text);const required=["Submission ID","Round","Stage","Reviewer","Date Assigned","Date Notified","Date Confirmed","Date Completed","Response Due Date","Review Due Date","Declined","Cancelled"];for(const h of required)if(!headers.includes(h))throw Error("Kolom wajib tidak ada: "+h);
  if(!rows.length)throw Error("Laporan tanpa penugasan tidak diterima.");if(!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!Number.isFinite(Date.parse(asOf)))throw Error("Tanggal snapshot tidak valid.");
  const seen=new Set();return rows.map(r=>{for(const h of ["Submission ID","Round","Stage","Reviewer","Date Assigned"])if(!r[h].trim())throw Error("Kunci kosong: "+h);
    for(const h of ["Declined","Cancelled"])if(!["yes","no"].includes(r[h].trim().toLowerCase()))throw Error("Status tidak dikenal: "+h);
    const d=h=>{const v=r[h].trim();if(v&&(!/^\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}:\d{2})?$/.test(v)||!Number.isFinite(Date.parse(v.slice(0,10)))))throw Error("Tanggal tidak valid: "+h);return v.slice(0,10);};
    const a={submission:r["Submission ID"].trim(),round:r.Round.trim(),stage:r.Stage.trim(),username:r.Reviewer.trim(),assigned:d("Date Assigned"),notified:d("Date Notified"),confirmed:d("Date Confirmed"),completed:d("Date Completed"),responseDue:d("Response Due Date"),reviewDue:d("Review Due Date"),declined:r.Declined.trim().toLowerCase()==="yes",cancelled:r.Cancelled.trim().toLowerCase()==="yes"};if([a.assigned,a.notified,a.confirmed,a.completed].some(v=>v&&v>asOf))throw Error("Tanggal aktivitas melebihi tanggal snapshot.");
    a.key=keyOf(a);if(seen.has(a.key))throw Error("Kunci penugasan ganda; impor dihentikan.");seen.add(a.key);a.status=statusOf(a);return a;});
}

export function importRoster(text){const {headers,rows}=parseCSV(text);for(const h of ["name","affiliation","country","expertise","usernames","mapping_status"])if(!headers.includes(h))throw Error("Kolom roster wajib: "+h);const used=new Set();return rows.map(r=>{const usernames=r.usernames.split(/[,;]/).map(s=>s.trim()).filter(Boolean);const verified=r.mapping_status==="Exact"&&usernames.length===1;if(!r.name.trim())throw Error("Nama reviewer kosong.");if(verified){if(used.has(usernames[0]))throw Error("Username terpetakan lebih dari sekali.");used.add(usernames[0]);}return {name:r.name.trim(),affiliation:r.affiliation,country:r.country,expertise:r.expertise,usernames,verified,mappingStatus:r.mapping_status};});}

export function workload(assignments,asOf,local=[]){const result=new Map();const keys=new Set(assignments.map(a=>a.key));const empty=()=>({accepted:0,pending:0,recentPending:0,oldAccepted:0,oldPending:0,overdue:0,completed:0,local:0,total:0});const get=u=>{if(!result.has(u))result.set(u,empty());return result.get(u);};const cutoff=new Date(Date.parse(asOf)-90*86400000).toISOString().slice(0,10);for(const a of assignments){const w=get(a.username);w.total++;if(a.status==="completed")w.completed++;if(a.status==="accepted"){w.accepted++;if(a.assigned<cutoff)w.oldAccepted++;if(a.reviewDue&&a.reviewDue<asOf)w.overdue++;}if(a.status==="pending"){w.pending++;if(a.assigned<cutoff)w.oldPending++;else w.recentPending++;if(a.responseDue&&a.responseDue<asOf)w.overdue++;}}for(const a of local)if(!keys.has(a.key))get(a.username).local++;return result;}

export function tokens(s){return new Set(s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>1&&!["the","and","of","for","with","using","based","dan","yang","untuk","dengan","pada","berbasis","menggunakan"].includes(x))||[]);}

export function lexicalMatch(title,expertise){const a=tokens(title),b=tokens(expertise);if(!a.size||!b.size)return 0;let overlap=0;for(const t of a)if(b.has(t))overlap++;return overlap/Math.sqrt(a.size*b.size);}

export function rankReviewers(roster,loads,title,capacity=3,min=0.2,similarities=null,exclude=[]){return roster.map((r,i)=>{const w=loads.get(r.usernames[0]);const relevance=similarities?similarities[i]:lexicalMatch(title,r.expertise);const effective=w?w.accepted+w.local+Math.ceil(w.recentPending/2):null;let reason="Layak diperiksa";if(!r.verified||!w)reason="Identitas/beban belum terverifikasi";else if(exclude.includes(r.usernames[0]))reason="Dikecualikan editor";else if(relevance<min)reason="Kepakaran di bawah ambang";else if(effective>=capacity)reason="Batas kapasitas tercapai";else if(w.oldAccepted>0)reason="Verifikasi review lama";const eligible=reason==="Layak diperiksa";const availability=effective===null?0:Math.max(0,1-effective/capacity);return {...r,w,relevance,effective,eligible,reason,score:.75*relevance+.25*availability};}).sort((a,b)=>Number(b.eligible)-Number(a.eligible)||b.score-a.score||a.name.localeCompare(b.name));}
