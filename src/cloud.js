// Optional Supabase cloud adapter. Credentials are ephemeral in this browser tab.
// URL and publishable (or legacy anon) key are build-time public configuration.
// Never use service_role keys or an OJS API token.
const env=import.meta.env||{};
const url=(env.VITE_SUPABASE_URL||"").replace(/\/$/,"");
const key=env.VITE_SUPABASE_PUBLISHABLE_KEY||"";
let session=null;
function validPublicKey(k){
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;
 try{const p=k.split(".");if(p.length!==3)return false;const data=p[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(data)).role==="anon";}catch{return false;}
}
export const configured=Boolean(/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)&&validPublicKey(key));
export const required=Boolean(url||key||env.VITE_REQUIRE_CLOUD==="true");
function safeError(status,body){return new Error(status===401?"Sesi tidak sah atau kedaluwarsa; login ulang.":status===403?"Akses ditolak.":String(body?.message||body?.msg||"Permintaan cloud gagal ("+status+").").slice(0,240));}
async function request(path,body,token){if(!configured)throw Error("Supabase belum dikonfigurasi.");const headers={"apikey":key,"Content-Type":"application/json"};if(token)headers.Authorization="Bearer "+token;const response=await fetch(url+path,{method:"POST",headers,body:JSON.stringify(body),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});const data=await response.json().catch(()=>null);if(!response.ok)throw safeError(response.status,data);return data;}
export async function signIn(email,password){session=null;const s=await request("/auth/v1/token?grant_type=password",{email,password});if(!s?.access_token)throw Error("Token login tidak tersedia.");session={access:s.access_token,expires:Date.now()+Number(s.expires_in||3600)*1000};try{return await workspace();}catch(e){session=null;throw e;}}
export async function signOut(){const token=session?.access;session=null;if(token)await request("/auth/v1/logout?scope=local",{},token);}
export function signedIn(){return Boolean(session&&session.expires>Date.now()+10000);}
async function rpc(name,body={}){if(!signedIn())throw Error("Login cloud terlebih dahulu.");return request("/rest/v1/rpc/"+name,body,session.access);}
export const workspace=()=>rpc("sr_workspace");
export const uploadRoster=rows=>rpc("sr_import_roster",{p_rows:rows.map(({name,affiliation,country,expertise,usernames,mappingStatus})=>({name,affiliation,country,expertise,usernames,mappingStatus}))});
export async function uploadReport(rows,exportedAt){const clean=rows.map(({submission,round,stage,username,assigned,notified,confirmed,completed,responseDue,reviewDue,declined,cancelled})=>({submission,round,stage,username,assigned,notified,confirmed,completed,responseDue,reviewDue,declined,cancelled}));const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(clean))))).map(b=>b.toString(16).padStart(2,"0")).join("");return rpc("sr_import_report",{p_rows:clean,p_exported_at:exportedAt,p_hash:hash});}
export const recordAssignment=(submission,round,username)=>rpc("sr_record_assignment",{p_submission:submission,p_round:round,p_username:username});
export const removeAssignment=(submission,round,username)=>rpc("sr_remove_assignment",{p_submission:submission,p_round:round,p_username:username});
