import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {isDeepStrictEqual} from "node:util";
import {fileURLToPath} from "node:url";
import {checkPublicSnapshot,isStale} from "../src/public-snapshot.js";
import {openInternal} from "../src/internal-envelope.js";
import {getInternalKey} from "./internal-key.mjs";

const repo="https://github.com/agusperdanawindarto/SmartReview.git";
const site="https://agusperdanawindarto.github.io/SmartReview/";
const rel="public/data/weekly.public.json";
const root=fileURLToPath(new URL("..",import.meta.url));
const [file,approval]=process.argv.slice(2);
if(!file||approval!=="--approved-public-release")throw Error("Persetujuan publikasi snapshot diperlukan.");
let candidate=checkPublicSnapshot(JSON.parse(await fs.readFile(file,"utf8")));
if(candidate.mode!=="approved-public"||isStale(candidate))throw Error("Snapshot bukan data produksi yang masih berlaku.");
function git(args,cwd,timeout=90000){
 try{return execFileSync("git",args,{cwd,encoding:"utf8",timeout,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:"0"},stdio:["ignore","pipe","pipe"]}).trim();}
 catch(e){throw Error("Git "+args[0]+" gagal. Periksa koneksi dan akses akun GitHub administrator (Git Credential Manager). "+(e.stderr||e.message).toString().trim().slice(0,450));}
}
function compare(next,prev){
 const diff=Date.parse(next.exportedAt)-Date.parse(prev.exportedAt);
 if(diff<0)throw Error("CSV lebih lama dari database GitHub. Pembaruan ditolak.");
 if(diff===0&&!isDeepStrictEqual(next,prev))throw Error("Tanggal snapshot sama, isi berbeda. Periksa sumber CSV sebelum publikasi.");
 return diff;
}
async function waitForSite(){
 const deadline=Date.now()+90000;
 do{
  try{
   const r=await fetch(site+"data/weekly.public.json?v="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(8000)});
   if(r.ok){const p=checkPublicSnapshot(await r.json());if(isDeepStrictEqual(candidate,p))return "LIVE";if(Date.parse(p.exportedAt)>Date.parse(candidate.exportedAt))return "SUPERSEDED";}
  }catch{}
  if(Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,5000));
 }while(Date.now()<deadline);
 return "DEPLOYMENT_PENDING";
}
const temp=await fs.mkdtemp(path.join(os.tmpdir(),"resti-publish-"));
try{
 console.log("Memeriksa database terbaru di GitHub...");
 git(["clone","--depth","1","--single-branch","--branch","main","--no-tags",repo,temp],root);
 const previous=checkPublicSnapshot(JSON.parse(await fs.readFile(path.join(temp,rel),"utf8")));
 if(candidate.exportedAt===previous.exportedAt&&previous.internalEnvelope&&candidate.internalEnvelope){
  const {internalEnvelope:a,...baseA}=candidate,{internalEnvelope:b,...baseB}=previous;
  const key=await getInternalKey();
  if(isDeepStrictEqual(baseA,baseB)&&isDeepStrictEqual(await openInternal(a,key,candidate.exportedAt),await openInternal(b,key,previous.exportedAt)))candidate=previous;
 }
 if(compare(candidate,previous)>0){
  await fs.writeFile(path.join(temp,rel),JSON.stringify(candidate)+"\n","utf8");
  // Read the installed repository's identity, not an access token.
  const name=git(["config","user.name"],root),email=git(["config","user.email"],root);
  if(!name||!email)throw Error("Identitas Git administrator belum dikonfigurasi.");
  git(["add","--",rel],temp);
  if(git(["diff","--cached","--name-only"],temp)!==rel)throw Error("File staged tidak sesuai.");
  git(["-c","user.name="+name,"-c","user.email="+email,"commit","-m","Refresh RESTI reviewer workload "+candidate.exportedAt.slice(0,10)],temp);
  try{git(["push","origin","HEAD:refs/heads/main"],temp);}
  catch(e){git(["fetch","origin","main"],temp);const remote=checkPublicSnapshot(JSON.parse(git(["show","FETCH_HEAD:"+rel],temp)));if(!isDeepStrictEqual(candidate,remote))throw e;}
  console.log("Snapshot dikirim ke GitHub.");
 }else{console.log("Snapshot ini sudah ada di GitHub; tidak membuat commit ulang.");}
 git(["fetch","origin","main"],temp);
 const remote=checkPublicSnapshot(JSON.parse(git(["show","FETCH_HEAD:"+rel],temp)));
 if(!isDeepStrictEqual(candidate,remote))throw Error("Database GitHub berbeda setelah pengiriman. Periksa kemungkinan pembaruan bersamaan.");
 console.log("GITHUB_VERIFIED: "+candidate.reviewers.length+" profil, "+candidate.exportedAt);
 console.log("Memeriksa publikasi di website...");
 console.log("RESULT:"+await waitForSite());
}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:3,retryDelay:300}).catch(()=>{});}
