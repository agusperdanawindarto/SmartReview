import {chromium} from "playwright-core";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import {demoSnapshot} from "../src/demo.js";

const binary=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].filter(Boolean).find(p=>fs.existsSync(p));
if(!binary)throw Error("Set CHROME_PATH.");
const port=4179,url="http://127.0.0.1:"+port;
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port",String(port),"--strictPort"],{stdio:"ignore"});
let browser;
try{
 let ready=false;for(let i=0;i<50;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}if(!ready)throw Error("Server failed.");
 browser=await chromium.launch({executablePath:binary,headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(url);assert.equal(await page.locator("input[type=password]").count(),0);assert(await page.locator("#workspace").isVisible());assert(await page.locator("#find").isDisabled());await page.locator("#demo").waitFor({state:"visible"});await page.locator("#demo").click();assert.match(await page.locator("#snapshotStatus").innerText(),/MODE DEMO/);
 await page.locator("#title").fill("Computer Vision Image Segmentation");await page.locator("details").evaluate(e=>e.open=true);await page.locator("#engine").selectOption("lexical");await page.locator("#find").click();await page.waitForFunction(()=>document.querySelectorAll(".candidate").length>0);assert.doesNotMatch(await page.locator("#results").innerText(),/Contoh Reviewer C/);
 await page.locator("#filter").fill("Cybersecurity");assert.equal(await page.locator("#directoryRows tr").count(),1);
 await page.locator("#filter").fill("");await page.locator("details").evaluate(e=>e.open=false);
 if(process.env.QA_SCREENSHOT){await page.screenshot({path:process.env.QA_SCREENSHOT,fullPage:true});}
 await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await page.reload();await page.locator("#updateDetails").evaluate(e=>e.open=true);const date=new Date(Date.now()+7*3600000).toISOString().slice(0,16);const day=date.slice(0,10);await page.locator("#exportedAt").fill(date);
 const roster="name,affiliation,country,expertise,usernames,mapping_status\nSynthetic Reviewer,Test University,ID,Computer Vision Image Segmentation,synthetic,Exact\n";
 const report="Submission ID,Round,Stage,Reviewer,Date Assigned,Date Notified,Date Confirmed,Date Completed,Response Due Date,Review Due Date,Declined,Cancelled\n1,1,Review,synthetic,"+day+","+day+","+day+","+day+",,,no,no\n";
 await page.locator("#rosterFile").setInputFiles({name:"roster.csv",mimeType:"text/csv",buffer:Buffer.from(roster)});await page.locator("#reportFile").setInputFiles({name:"report.csv",mimeType:"text/csv",buffer:Buffer.from(report)});await page.locator("#updateButton").click();await page.waitForFunction(()=>document.querySelector("#snapshotStatus").textContent.includes("Data per"));assert.match(await page.locator("#directoryRows").innerText(),/Synthetic Reviewer/);
 if(process.env.RUN_SEMANTIC==="1"){await page.locator("#title").fill("Computer Vision Image Segmentation");await page.locator("#find").click();await page.waitForFunction(()=>!document.querySelector("#find").disabled,{},{timeout:180000});assert.match(await page.locator("#rankInfo").innerText(),/kandidat|Tidak ada kandidat/);}
 await page.locator("#lock").click();assert(await page.locator("#workspace").isVisible());assert(await page.locator("#find").isDisabled());assert.equal(await page.locator("#directoryRows tr").count(),0);
 assert.deepEqual(errors,[]);console.log("Portal demo, ranking, overload, filter, mobile, direct dashboard, local CSV import and session clear passed.");
}finally{if(browser)await browser.close();server.kill();}
