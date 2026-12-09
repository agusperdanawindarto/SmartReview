import fs from "node:fs/promises";import path from "node:path";
async function walk(dir){let entries;try{entries=await fs.readdir(dir,{withFileTypes:true});}catch(e){if(e.code==="ENOENT")return;throw e;}for(const e of entries){const p=path.join(dir,e.name);if(e.isDirectory()){await walk(p);continue;}if(p.split(path.sep).join("/")!=="public/data/.gitkeep"||(await fs.stat(p)).size!==0)throw Error("Unexpected public asset: "+p);}}
await walk("public");console.log("PASS: no public editorial snapshot or CSV.");
