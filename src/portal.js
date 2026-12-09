import {workload,rankReviewers,assignedForSubmission,keyOf,statusOf,importRoster,importReport} from "./core.js";
import {snapshotState,validatePayload} from "./weekly.js";
import {createClient} from "@supabase/supabase-js";
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString("id-ID");
let data=null,loads=new Map(),ranked=[],limit=5,dirLimit=12,busy=false,generation=0;
const el=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const dateWIB=iso=>new Date(Date.parse(iso)+7*3600000).toISOString().slice(0,10);
function availability(w,cap=3){if(!w)return {label:"Belum terverifikasi",cls:"hold",effective:null};const effective=w.accepted+w.local+Math.ceil(w.recentPending/2);return {label:effective>=cap?"Beban penuh":w.oldAccepted?"Perlu verifikasi":effective===0?"Beban ringan":"Tersedia terbatas",cls:effective>=cap||w.oldAccepted?"hold":"ok",effective};}
function load(p){data=validatePayload(p);generation++;data.assignments=data.assignments.map(a=>({...a,key:keyOf(a),status:statusOf(a)}));loads=workload(data.assignments,dateWIB(data.exportedAt));ranked=[];limit=5;dirLimit=12;$("filter").value="";$("results").replaceChildren();$("showMore").hidden=true;$("rankInfo").textContent="Masukkan judul untuk memulai. Keputusan akhir tetap pada editor.";updateStatus();renderMetrics();renderDirectory();}
function updateStatus(){if(!data)return;const state=snapshotState(data);const age=Math.max(0,Math.floor((Date.now()-Date.parse(data.exportedAt))/86400000));$("headerStatus").textContent=state==="demo"?"Data contoh":state==="stale"?"Data kedaluwarsa":"Database terpusat";$("snapshotStatus").textContent=state==="demo"?"MODE DEMO — seluruh reviewer dan beban bersifat fiktif. Jangan digunakan untuk penugasan.":state==="stale"?"Snapshot lebih dari 7 hari atau waktunya tidak valid. Rekomendasi ditahan sampai admin memperbarui paket.":"Data per "+new Date(data.exportedAt).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB · umur "+age+" hari. Database terpusat, bukan data real-time; cek OJS sebelum menugaskan reviewer.";$("find").disabled=busy||state==="stale";}
function renderMetrics(){const rows=data.roster.map(r=>r.verified?loads.get(r.usernames[0]):null);const available=rows.filter(w=>w&&availability(w).cls==="ok").length;const held=rows.filter(w=>w&&availability(w).cls==="hold").length;$("metrics").replaceChildren();for(const [name,value] of [["Profil reviewer",data.roster.length],["Beban di bawah batas*",available],["Penuh / perlu verifikasi*",held]]){const d=el("div","","metric");d.append(el("small",name),el("strong",fmt(value)));$("metrics").append(d);} }
function renderDirectory(){if(!data)return;const query=$("filter").value.toLowerCase().trim();const rows=data.roster.filter(r=>(r.name+" "+r.expertise+" "+r.affiliation).toLowerCase().includes(query)).sort((a,b)=>a.name.localeCompare(b.name,"id"));$("directoryCount").textContent=fmt(rows.length)+" profil";$("directoryRows").replaceChildren();for(const r of rows.slice(0,dirLimit)){const w=r.verified?loads.get(r.usernames[0]):null;const status=availability(w);const tr=el("tr");const name=el("td");name.append(el("strong",r.name),el("small",r.affiliation),el("small",r.expertise));tr.append(name,el("td",w?fmt(w.accepted):"—"),el("td",w?fmt(w.pending):"—"),el("td",status.effective===null?"—":fmt(status.effective)),el("td",status.label,status.cls));$("directoryRows").append(tr);}$("directoryMore").hidden=rows.length<=dirLimit;}
function renderRank(){const rows=ranked.filter(r=>r.eligible);$("results").replaceChildren();for(const [i,r] of rows.slice(0,limit).entries()){const card=el("article","","candidate");const body=el("div");body.append(el("h3",r.name),el("p",r.affiliation+" · "+r.expertise),el("p","Review terbuka: "+r.w.accepted+" · Pending: "+r.w.pending+" · Beban efektif: "+r.effective));const score=el("div","","score");score.append(el("strong",r.relevance.toFixed(2)),el("small","skor relevansi"));card.append(el("div",String(i+1).padStart(2,"0"),"position"),body,score);$("results").append(card);}$("showMore").hidden=rows.length<=limit;}
const adminMode=new URL(location.href).searchParams.get("admin")==="1";
const configURL=import.meta.env.VITE_SUPABASE_URL||"",configKey=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||"";
const client=configURL.startsWith("https://")&&configKey?createClient(configURL,configKey,{auth:{flowType:"pkce",storage:sessionStorage,persistSession:true,autoRefreshToken:true}}):null;
let role=null,userId=null,requestSeq=0,refreshing=false,publishing=false;
function clear(){generation++;data=null;loads.clear();ranked=[];for(const id of ["results","directoryRows","metrics"])$(id).replaceChildren();for(const id of ["title","filter","submission","exclude","rosterFile","reportFile","exportedAt"])$(id).value="";$("directoryCount").textContent="0 profil";$("showMore").hidden=true;$("directoryMore").hidden=true;$("find").disabled=true;$("workspace").hidden=true;$("dataAdmin").hidden=true;$("adminLink").hidden=true;$("updateError").textContent="";$("rankInfo").textContent="Data aktual diperlukan sebelum mencari reviewer.";import("./semantic.js").then(m=>m.clearSemanticCache()).catch(()=>{});}
function status(msg){$("snapshotStatus").textContent=msg;}
function accessFail(msg){clear();role=null;status(msg);$("headerStatus").textContent="Akses belum tersedia";}
function callbackURL(){const u=new URL(location.href);u.search="";u.hash="";if(adminMode)u.searchParams.set("admin","1");return u.href;}
async function sync(){
 if(!client||refreshing||publishing)return;
 refreshing=true;const seq=++requestSeq;
 try{
 const {data:auth,error:authError}=await client.auth.getSession();if(authError)throw authError;if(seq!==requestSeq)return;
 const session=auth?.session;
 $("signin").hidden=!!session;$("signout").hidden=!session;
 if(!session){userId=null;accessFail("Masuk dengan akun Google editor yang terdaftar.");return;}
 if(userId!==session.user.id){clear();userId=session.user.id;}
 const {data:membership,error:memberError}=await client.from("resti_members").select("role").eq("user_id",session.user.id).maybeSingle();if(memberError)throw memberError;if(seq!==requestSeq)return;
 if(!membership){accessFail("Akun belum memperoleh izin RESTI. Hubungi administrator.");return;}
 role=membership.role;
 if(adminMode&&role!=="admin"){accessFail("Halaman pembaruan khusus administrator.");return;}
 $("adminLink").hidden=role!=="admin"||adminMode;
 $("dataAdmin").hidden=!adminMode;$("workspace").hidden=adminMode;
 const {data:row,error}=await client.from("resti_snapshot").select("payload,revision,exported_at").eq("id",1).maybeSingle();if(error)throw error;if(seq!==requestSeq)return;
 if(!row){if(data)clear();$("adminLink").hidden=role!=="admin"||adminMode;$("dataAdmin").hidden=!adminMode;$("workspace").hidden=true;$("rosterFile").required=true;status("Database awal belum diterbitkan. Administrator perlu mengimpor roster dan Review Report sekali.");return;}
 if(!data||data.revision!==row.revision){const p=validatePayload(row.payload);load({...p,revision:row.revision});}
 else updateStatus();
 $("workspace").hidden=adminMode;$("dataAdmin").hidden=!adminMode;
 $("rosterFile").required=!data;
 }catch(e){if(seq===requestSeq)accessFail("Tidak dapat memverifikasi akses atau memuat database. Coba kembali.");}
 finally{refreshing=false;}
}
$("signin").addEventListener("click",async()=>{if(!client)return;const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo:callbackURL()}});if(error)status("Gagal masuk. Hubungi administrator.");});
$("signout").addEventListener("click",async()=>{requestSeq++;userId=null;accessFail("Sesi ditutup.");const {error}=await client.auth.signOut({scope:"local"});if(error){status("Keluar gagal; tutup tab dan hubungi admin.");return;}location.replace(callbackURL());});
$("reportFile").addEventListener("change",()=>{const f=$("reportFile").files[0];if(!f)return;const local=new Date(f.lastModified+7*3600000).toISOString().slice(0,16);$("exportedAt").value=local;$("updateError").textContent="Waktu diisi dari modifikasi file. Pastikan sesuai waktu ekspor aktual WIB.";});
$("updateForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!client||role!=="admin"||!adminMode||publishing)return;
 const button=$("updateButton");button.disabled=true;publishing=true;$("updateError").textContent="";
 try{
 const stamp=Date.parse($("exportedAt").value+":00+07:00"),rf=$("rosterFile").files[0],report=$("reportFile").files[0];
 if(!Number.isFinite(stamp)||stamp>Date.now()+300000||Date.now()-stamp>7*86400000)throw Error("Waktu ekspor WIB harus aktual, maksimal tujuh hari.");
 if(!report||(!rf&&!data))throw Error("Impor awal memerlukan roster dan Review Report.");
 if(report.size>50000000||(rf&&rf.size>10000000))throw Error("File terlalu besar.");
 const roster=rf?importRoster(await rf.text()):data.roster,assignments=importReport(await report.text(),dateWIB(new Date(stamp).toISOString()));
 const payload=validatePayload({schema:1,mode:"production",exportedAt:new Date(stamp).toISOString(),roster,assignments});
 const {error}=await client.rpc("resti_publish_snapshot",{p_payload:payload,p_expected_revision:data?.revision??0});if(error)throw Error("Publikasi ditolak. Periksa hak admin, validitas data, atau pembaruan bersamaan.");
 $("rosterFile").value="";$("reportFile").value="";$("exportedAt").value="";$("updateError").textContent="Pembaruan diterbitkan.";
 }catch(err){$("updateError").textContent=err.message;}finally{publishing=false;button.disabled=false;await sync();}
});
$("filter").addEventListener("input",()=>{dirLimit=12;renderDirectory();});$("directoryMore").addEventListener("click",()=>{dirLimit+=25;renderDirectory();});$("showMore").addEventListener("click",()=>{limit+=10;renderRank();});
$("engine").addEventListener("change",()=>{$("threshold").value=$("engine").value==="semantic"?".75":".2";});
$("findForm").addEventListener("submit",async e=>{e.preventDefault();if(!data||busy||snapshotState(data)==="stale")return;const current=generation;busy=true;updateStatus();$("results").replaceChildren();$("showMore").hidden=true;try{const title=$("title").value.trim(),capacity=Number($("capacity").value),min=Number($("threshold").value),submission=$("submission").value.trim(),round=$("round").value.trim(),engine=$("engine").value;if(!title||!Number.isInteger(capacity)||capacity<1||capacity>20||!Number.isFinite(min)||min<0||min>1||submission&&!/^\d+$/.test(submission)||!/^[1-9]\d*$/.test(round))throw Error("Periksa judul dan pengaturan.");let similarities=null;if(engine==="semantic"){$("rankInfo").textContent="Menyiapkan AI lokal…";const {semanticSimilarities}=await import("./semantic.js");similarities=await semanticSimilarities(title,data.roster,(n,total)=>{if(current===generation)$("rankInfo").textContent="Memeriksa kepakaran "+n+" / "+total;});}if(current!==generation||!data)return;ranked=rankReviewers(data.roster,loads,title,capacity,min,similarities,$("exclude").value.split(",").map(x=>x.trim()).filter(Boolean),assignedForSubmission(data.assignments,[],submission,round));limit=5;const n=ranked.filter(r=>r.eligible).length;$("rankInfo").textContent=n?fmt(n)+" kandidat. Periksa kepakaran, konflik dan beban terbaru di OJS sebelum penugasan.":"Tidak ada kandidat yang lolos batas kepakaran dan kapasitas. Periksa manual; jangan menurunkan standar hanya untuk mengisi slot.";renderRank();}catch(err){if(current===generation)$("rankInfo").textContent="Pencarian gagal: "+err.message+". Coba pencocokan kata melalui Pengaturan lanjutan.";}finally{busy=false;updateStatus();}});
clear();
if(client){$("signin").hidden=false;client.auth.onAuthStateChange(()=>{setTimeout(sync,0);});sync();setInterval(sync,30000);window.addEventListener("focus",sync);}else{status("Konfigurasi server privat belum tersedia. Data editorial tidak dipublikasikan.");}
