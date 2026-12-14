// Remember an explicitly authorized browser, using a non-extractable key.
const DB="RESTI-SmartReview-access-v1";
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore("keys");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function operate(mode,fn){const d=await db();try{return await new Promise((resolve,reject)=>{const t=d.transaction("keys",mode),r=fn(t.objectStore("keys"));t.oncomplete=()=>resolve(r.result);t.onabort=t.onerror=()=>reject(t.error||Error("Browser storage unavailable"));});}finally{d.close();}}
export const getDeviceKey=()=>operate("readonly",s=>s.get("editor"));
export const saveDeviceKey=k=>operate("readwrite",s=>s.put(k,"editor"));
export const clearDeviceKey=()=>operate("readwrite",s=>s.delete("editor"));
