import fs from "node:fs/promises";import path from "node:path";import os from "node:os";import {randomBytes} from "node:crypto";import {fromB64} from "../src/internal-envelope.js";
const dir=path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),".local","share"),"RESTI SmartReview");
const file=path.join(dir,"internal-access.key");
export async function getInternalKey(){const key=(await fs.readFile(file,"utf8")).trim();if(fromB64(key).length!==32)throw Error("Kunci internal tidak valid");return key;}
export async function initInternalKey(){await fs.mkdir(dir,{recursive:true,mode:0o700});try{await fs.writeFile(file,randomBytes(32).toString("base64url")+"\n",{flag:"wx",mode:0o600});}catch(e){if(e.code!=="EEXIST")throw e;}await getInternalKey();console.log("Editor access key ready; no separate link file created.");}
