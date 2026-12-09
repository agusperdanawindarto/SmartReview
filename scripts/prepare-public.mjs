import fs from "node:fs/promises";import path from "node:path";
import {importRoster,importReport,workload} from "../src/core.js";import {publishable} from "../src/public-snapshot.js";
const [rosterFile,reportFile,stamp,out,approval]=process.argv.slice(2);
if(!rosterFile||!reportFile||!stamp||!out||approval!=="--approved-public-release")throw Error("Jangan ekspor tanpa persetujuan eksplisit untuk publikasi nama, afiliasi, kepakaran, dan status beban individual. Parameter: roster.csv report.csv ISO-WIB output.json --approved-public-release");
const t=Date.parse(stamp);if(!Number.isFinite(t)||!stamp.endsWith("+07:00")||t>Date.now()+300000||Date.now()-t>7*86400000)throw Error("Waktu ekspor aktual WIB wajib, maksimal 7 hari.");
const day=new Date(t+7*3600000).toISOString().slice(0,10);
const roster=importRoster(await fs.readFile(rosterFile,"utf8")),assignments=importReport(await fs.readFile(reportFile,"utf8"),day);
const p=publishable(roster,workload(assignments,day),new Date(t).toISOString());
await fs.mkdir(path.dirname(out),{recursive:true});await fs.writeFile(out,JSON.stringify(p)+"\n",{flag:"wx"});console.log("Prepared "+p.reviewers.length+" profiles. Inspect and authorize public distribution before replacing public/data/weekly.public.json. No upload performed.");
