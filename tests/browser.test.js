import {chromium} from "playwright-core";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const candidates=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].filter(Boolean);
const browserPath=candidates.find(p=>fs.existsSync(p));if(!browserPath)throw Error("Set CHROME_PATH to an installed Chromium browser.");
const port=4178,url="http://127.0.0.1:"+port;
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port",String(port),"--strictPort"],{stdio:"ignore"});
let browser;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let ready=false;for(let i=0;i<50;i++){if(server.exitCode!==null)throw Error("Preview server exited");try{if((await fetch(url)).ok){ready=true;break;}}catch{}await sleep(200);}
 if(!ready)throw Error("Preview server not ready");
 browser=await chromium.launch({executablePath:browserPath,headless:true});
 const page=await browser.newPage();const errors=[],outbound=[];page.on("request",r=>{if(!r.url().startsWith(url))outbound.push({url:r.url(),method:r.method(),body:r.postData()||""});});page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(url);await page.locator("#workspace").waitFor({state:"visible"});
 const stamp=new Date(Date.now()+7*3600000-5*60000).toISOString(),date=stamp.slice(0,10),time=stamp.slice(11,16),day=new Date(Date.now()-86400000).toISOString().slice(0,10);
 const file=(name,text)=>({name,mimeType:"text/csv",buffer:Buffer.from(text)});
 const roster="name,affiliation,country,expertise,usernames,mapping_status\nVision A,Test,ID,Computer Vision and Image Segmentation,test_a,Exact\nVision B,Test,ID,Image Processing and Computer Vision,test_b,Exact\nNetwork C,Test,ID,Computer Networks,test_c,Exact";
 const h="Submission ID,Round,Stage,Reviewer,Date Assigned,Date Notified,Date Confirmed,Date Completed,Response Due Date,Review Due Date,Declined,Cancelled";
 const row=(id,u,done)=>[id,1,"Review",u,day,day,day,done?day:"","","","No","No"].join(",");
 const csv=h+"\n"+[row(1,"test_a",false),row(2,"test_b",true),row(3,"test_c",true)].join("\n");
 await page.locator("#roster").setInputFiles(file("synthetic-roster.csv",roster));await page.waitForFunction(()=>document.querySelector("#message").textContent.includes("3 profil"));
 await page.locator("#report").setInputFiles(file("synthetic-report.csv",csv));await page.locator("#date").fill(date);await page.locator("#exportTime").fill(time);await page.locator("#sync").click();await page.waitForFunction(()=>document.querySelector("#message").textContent.includes("3 penugasan"));
 await page.locator("#title").fill("Computer Vision Image Segmentation");await page.locator("#capacity").fill("1");await page.locator("#find").click();await page.waitForFunction(()=>document.querySelector("#ranking").children.length===1);
 assert.match(await page.locator("#ranking").innerText(),/Vision B/);assert.doesNotMatch(await page.locator("#ranking").innerText(),/Vision A|Network C/);
 await page.locator("#submission").fill("4");await page.locator("#username").fill("test_b");await page.locator("#reserve").click();await page.waitForFunction(()=>document.querySelector("#reserveInfo").textContent.includes("Dicatat"));
 await page.locator("#find").click();await page.waitForFunction(()=>document.querySelector("#rankInfo").textContent.startsWith("0 kandidat"));
 await page.locator("#reservations button").click();await page.waitForFunction(()=>document.querySelector("#reservations").children.length===0);
 await page.locator("#capacity").fill("3");await page.locator("#findSubmission").fill("2");await page.locator("#find").click();await page.waitForFunction(()=>document.querySelector("#ranking").children.length===1);assert.match(await page.locator("#ranking").innerText(),/Vision A/);assert.doesNotMatch(await page.locator("#ranking").innerText(),/Vision B/);await page.locator("#findSubmission").fill("");
 if(process.env.RUN_SEMANTIC==="1"){
  await page.locator("#engine").selectOption("semantic");await page.locator("#threshold").fill("0.2");await page.locator("#find").click();
  await page.waitForFunction(()=>!document.querySelector("#find").disabled,{},{timeout:180000});
  const msg=await page.locator("#rankInfo").innerText();if(!msg.includes("kandidat shortlist"))throw Error("Semantic runtime: "+msg);
  const result=await page.locator("#ranking").innerText();assert.match(result,/Vision/);assert.doesNotMatch(result,/Network C/);
  console.log("Semantic model inference passed synthetic smoke check; accuracy on real manuscripts remains unvalidated.");
 }
 await page.locator("#vaultPassword").fill("Synthetic-test-passphrase-123");await page.locator("#vaultOpen").click();await page.waitForFunction(()=>document.querySelector("#vaultInfo").textContent.includes("Vault terbuka"));await page.locator("#vaultLock").click();await page.waitForFunction(()=>document.querySelector("#vaultInfo").textContent.includes("Vault terkunci"));await page.reload();await page.locator("#vaultPassword").fill("incorrect-password");await page.locator("#vaultOpen").click();await page.waitForFunction(()=>document.querySelector("#vaultInfo").textContent.includes("Frasa sandi salah"));await page.locator("#vaultPassword").fill("Synthetic-test-passphrase-123");await page.locator("#vaultOpen").click();await page.waitForFunction(()=>document.querySelector("#vaultInfo").textContent.includes("Vault terbuka"));assert.match(await page.locator("#monitor").innerText(),/Vision B/);await page.locator("#vaultDelete").click();await page.waitForFunction(()=>document.querySelector("#vaultInfo").textContent.includes("Vault lokal dihapus"));console.log("Encrypted vault create, lock, reload, wrong-password rejection, restore and delete passed.");
 assert.equal(outbound.some(r=>!["GET","HEAD","OPTIONS"].includes(r.method)||/test_a|test_b|Synthetic-test-passphrase|Computer%20Vision|Computer Vision/i.test(r.url+" "+r.body)),false);console.log("No synthetic reviewer/title/passphrase detected in outbound requests; no outbound data-write requests observed.");
 assert.deepEqual(errors,[]);console.log("Browser import, ranking, capacity exclusion, confirmed assignment, removal and no JS page errors passed.");
}finally{if(browser)await browser.close();server.kill();}
