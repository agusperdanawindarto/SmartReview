import fs from "node:fs";
import assert from "node:assert/strict";
import {importReport,importRoster,workload,rankReviewers} from "../src/core.js";
const [report,rosterPath,date]=process.argv.slice(2);
if(!report||!rosterPath||!date)throw Error("Usage: node tests/actual.test.js <authorized OJS CSV> <authorized roster CSV> <export date YYYY-MM-DD>");
const a=importReport(fs.readFileSync(report,"utf8"),date);
const r=importRoster(fs.readFileSync(rosterPath,"utf8"));
const w=workload(a,date),status={};
for(const x of a)status[x.status]=(status[x.status]||0)+1;
assert.equal(new Set(a.map(x=>x.key)).size,a.length);
assert.equal([...w.values()].reduce((sum,x)=>sum+x.total,0),a.length);
assert.equal(a.some(x=>Object.keys(x).some(k=>/comment|title|email/i.test(k))),false);
assert.equal(workload(a,date,[a[0]]).get(a[0].username).local,0);
console.log({rows:a.length,accounts:w.size,profiles:r.length,exact:r.filter(x=>x.verified).length,status});
for(const t of ["Deep Learning for Medical Image Segmentation","Natural Language Processing for Sentiment Analysis","Internet of Things and Network Security","IT Governance and Enterprise Architecture","Geographic Information System and Spatial Analysis"]){
 const eligible=rankReviewers(r,w,t).filter(x=>x.eligible);
 assert(eligible.every(x=>x.effective<3&&x.relevance>=.2&&x.w.oldAccepted===0&&x.verified&&x.evidence.pass));
 console.log({syntheticTitle:t,eligible:eligible.length});
}
console.log("9 invariant checks passed; relevance accuracy requires editor labels.");
