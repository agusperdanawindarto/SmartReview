import {validateEnvelope} from "./internal-envelope.js";
import {validateReminderSummary} from "./reminders.js";
export const MAX_AGE=7*86400000;
export const states=["light","limited","full","review-check","hold","unverified"];
export function checkPublicSnapshot(p){
 if(!p||!["exportedAt,mode,reviewers,schema","exportedAt,mode,reminderSummary,reviewers,schema","exportedAt,internalEnvelope,mode,reminderSummary,reviewers,schema"].includes(Object.keys(p).sort().join(","))||p.schema!==2||!["approved-public","synthetic"].includes(p.mode)||!Number.isFinite(Date.parse(p.exportedAt))||!Array.isArray(p.reviewers)||!p.reviewers.length||p.reviewers.length>5000)throw Error("Invalid public snapshot");
 for(const r of p.reviewers){if(!r||Object.keys(r).sort().join(",")!=="affiliation,expertise,name,state"||!states.includes(r.state)||typeof r.name!=="string"||!r.name.trim()||r.name.length>250||typeof r.affiliation!=="string"||r.affiliation.length>500||typeof r.expertise!=="string"||r.expertise.length>2000||[r.name,r.affiliation,r.expertise].some(s=>s.includes("@")))throw Error("Invalid public reviewer fields");}
 if(Object.hasOwn(p,"reminderSummary"))validateReminderSummary(p.reminderSummary);
 if(Object.hasOwn(p,"internalEnvelope")){if(p.mode!=="approved-public"||!p.reminderSummary)throw Error("Invalid internal snapshot");validateEnvelope(p.internalEnvelope);}
 return p;
}
export function isStale(p,now=Date.now()){const age=now-Date.parse(p.exportedAt);return age>MAX_AGE||age< -300000;}
export function publishable(roster,loads,exportedAt){return checkPublicSnapshot({schema:2,mode:"approved-public",exportedAt,reviewers:roster.map(r=>{const w=r.verified?loads.get(r.usernames[0]):null;const n=w?w.accepted+w.local+Math.ceil(w.recentPending/2):null;return {name:r.name,affiliation:r.affiliation,expertise:r.expertise,state:!w?"unverified":n>=3?"full":w.oldAccepted?"review-check":n===0?"light":"limited"};})});}
export function synthetic(){return checkPublicSnapshot({schema:2,mode:"synthetic",exportedAt:new Date().toISOString(),reviewers:[{name:"Contoh Reviewer A",affiliation:"Institusi fiktif",expertise:"Computer Vision Image Segmentation",state:"light"},{name:"Contoh Reviewer B",affiliation:"Institusi fiktif",expertise:"Computer Vision Image Processing",state:"full"},{name:"Contoh Reviewer C",affiliation:"Institusi fiktif",expertise:"Cybersecurity Network Security",state:"limited"}]});}

export const stateInfo=Object.freeze({
 light:{label:"Longgar",band:"0",order:0,availability:1,cls:"load-light"},
 limited:{label:"Masih tersedia",band:"1–2",order:1,availability:0.5,cls:"load-limited"},
 full:{label:"Penuh",band:"≥3",order:4,availability:0,cls:"load-full"},
 "review-check":{label:"Perlu verifikasi",band:"0–2*",order:2,availability:0,cls:"load-check"},
 hold:{label:"Penuh / perlu verifikasi",band:"—",order:3,availability:0,cls:"load-check"},
 unverified:{label:"Belum terverifikasi",band:"—",order:5,availability:0,cls:"load-unknown"}
});
export const canRecommend=r=>["light","limited"].includes(r.state);
export function balanceScore(relevance,state){return .65*relevance+.35*stateInfo[state].availability;}
export function byWorkload(a,b){return stateInfo[a.state].order-stateInfo[b.state].order||a.name.localeCompare(b.name,"id");}
