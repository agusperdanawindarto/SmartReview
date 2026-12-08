// Weekly snapshot envelope: public ciphertext only, no plaintext production records.
const enc=new TextEncoder(),dec=new TextDecoder();
const AAD=enc.encode("RESTI SmartReview weekly snapshot v1");
export const ITERATIONS=600000;
export const MAX_AGE=7*86400000;
export function encode64(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
export function decode64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
async function key(password,salt){const m=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:ITERATIONS,hash:"SHA-256"},m,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);}
export function validatePayload(p){
 if(p?.schema!==1||!["demo","production"].includes(p.mode)||!Number.isFinite(Date.parse(p.exportedAt))||!Array.isArray(p.roster)||!Array.isArray(p.assignments)||!p.roster.length||!p.assignments.length)throw Error("Paket data tidak valid.");
 if(p.roster.length>5000||p.assignments.length>200000)throw Error("Paket data terlalu besar.");
 if(p.roster.some(r=>typeof r.name!=="string"||!r.name.trim()||typeof r.expertise!=="string"||typeof r.affiliation!=="string"||!Array.isArray(r.usernames)||r.usernames.some(x=>typeof x!=="string")||typeof r.verified!=="boolean"))throw Error("Profil reviewer tidak valid.");
 if(p.assignments.some(a=>typeof a.submission!=="string"||typeof a.round!=="string"||typeof a.stage!=="string"||typeof a.username!=="string"||typeof a.assigned!=="string"||!["accepted","completed","pending","declined","cancelled","unsent"].includes(a.status)))throw Error("Penugasan tidak valid.");
 return p;
}
export async function seal(payload,password){validatePayload(payload);if(payload.mode!=="production")throw Error("Paket produksi diperlukan.");if(password.length<20)throw Error("Gunakan frasa sandi unik minimal 20 karakter dengan entropi tinggi.");const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const k=await key(password,salt);const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:AAD},k,enc.encode(JSON.stringify(payload)));return {schema:1,kind:"encrypted",kdf:"PBKDF2-SHA256",iterations:ITERATIONS,salt:encode64(salt),iv:encode64(iv),ciphertext:encode64(new Uint8Array(cipher))};}
export async function unseal(envelope,password){if(!isEnvelope(envelope))throw Error("Paket terenkripsi tidak valid.");try{const k=await key(password,decode64(envelope.salt));const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode64(envelope.iv),additionalData:AAD},k,decode64(envelope.ciphertext));const p=validatePayload(JSON.parse(dec.decode(raw)));if(p.mode!=="production")throw Error();return p;}catch{throw Error("Frasa sandi salah atau paket data rusak.");}}
export function isEnvelope(x){return x&&Object.keys(x).sort().join(",")==="ciphertext,iterations,iv,kdf,kind,salt,schema"&&x.schema===1&&x.kind==="encrypted"&&x.kdf==="PBKDF2-SHA256"&&x.iterations===ITERATIONS&&typeof x.salt==="string"&&x.salt.length===24&&typeof x.iv==="string"&&x.iv.length===16&&typeof x.ciphertext==="string"&&x.ciphertext.length>=24&&x.ciphertext.length<100000000&&[x.salt,x.iv,x.ciphertext].every(v=>/^[A-Za-z0-9+/]+={0,2}$/.test(v));}
export function snapshotState(p,now=Date.now()){if(!p)return "missing";if(p.mode==="demo")return "demo";const age=now-Date.parse(p.exportedAt);return !Number.isFinite(age)||age< -300000||age>MAX_AGE?"stale":"weekly";}
