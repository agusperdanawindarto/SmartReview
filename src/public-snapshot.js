export const MAX_AGE=7*86400000;
export const states=["light","limited","hold","unverified"];
export function checkPublicSnapshot(p){
 if(!p||Object.keys(p).sort().join(",")!=="exportedAt,mode,reviewers,schema"||p.schema!==2||!["approved-public","synthetic"].includes(p.mode)||!Number.isFinite(Date.parse(p.exportedAt))||!Array.isArray(p.reviewers)||!p.reviewers.length||p.reviewers.length>5000)throw Error("Invalid public snapshot");
 for(const r of p.reviewers){if(!r||Object.keys(r).sort().join(",")!=="affiliation,expertise,name,state"||!states.includes(r.state)||typeof r.name!=="string"||!r.name.trim()||r.name.length>250||typeof r.affiliation!=="string"||r.affiliation.length>500||typeof r.expertise!=="string"||r.expertise.length>2000||[r.name,r.affiliation,r.expertise].some(s=>s.includes("@")))throw Error("Invalid public reviewer fields");}
 return p;
}
export function isStale(p,now=Date.now()){const age=now-Date.parse(p.exportedAt);return age>MAX_AGE||age< -300000;}
export function publishable(roster,loads,exportedAt){return checkPublicSnapshot({schema:2,mode:"approved-public",exportedAt,reviewers:roster.map(r=>{const w=r.verified?loads.get(r.usernames[0]):null;const n=w?w.accepted+w.local+Math.ceil(w.recentPending/2):null;return {name:r.name,affiliation:r.affiliation,expertise:r.expertise,state:!w?"unverified":n>=3||w.oldAccepted?"hold":n===0?"light":"limited"};})});}
export function synthetic(){return checkPublicSnapshot({schema:2,mode:"synthetic",exportedAt:new Date().toISOString(),reviewers:[{name:"Contoh Reviewer A",affiliation:"Institusi fiktif",expertise:"Computer Vision Image Segmentation",state:"light"},{name:"Contoh Reviewer B",affiliation:"Institusi fiktif",expertise:"Computer Vision Image Processing",state:"hold"},{name:"Contoh Reviewer C",affiliation:"Institusi fiktif",expertise:"Cybersecurity Network Security",state:"limited"}]});}
