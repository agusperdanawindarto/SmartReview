import {chromium} from "playwright-core";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import {demoSnapshot} from "../src/demo.js";
import {seal} from "../src/weekly.js";
const binary=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].filter(Boolean).find(p=>fs.existsSync(p));
if(!binary)throw Error("Set CHROME_PATH.");
const port=4179,url="http://127.0.0.1:"+port;
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port",String(port),"--strictPort"],{stdio:"ignore"});
let browser;
try{
 let ready=false;for(let i=0;i<50;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}if(!ready)throw Error("Server failed.");
 browser=await chromium.launch({executablePath:binary,headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/data/weekly.enc.json",r=>r.fulfill({status:404,body:""}));await page.goto(url);await page.locator("#demo").waitFor({state:"visible"});await page.locator("#demo").click();assert.match(await page.locator("#snapshotStatus").innerText(),/MODE DEMO/);
 await page.locator("#title").fill("Computer Vision Image Segmentation");await page.locator("details").evaluate(e=>e.open=true);await page.locator("#engine").selectOption("lexical");await page.locator("#find").click();await page.waitForFunction(()=>document.querySelectorAll(".candidate").length>0);assert.doesNotMatch(await page.locator("#results").innerText(),/Contoh Reviewer C/);
 await page.locator("#filter").fill("Cybersecurity");assert.equal(await page.locator("#directoryRows tr").count(),1);
 await page.locator("#filter").fill("");await page.locator("details").evaluate(e=>e.open=false);
 if(process.env.QA_SCREENSHOT){await page.screenshot({path:process.env.QA_SCREENSHOT,fullPage:true});}
 await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await page.unroute("**/data/weekly.enc.json");const password="test-only-strong-phrase-987654321";const p={...demoSnapshot(),mode:"production"};const packet=await seal(p,password);await page.route("**/data/weekly.enc.json",r=>r.fulfill({status:200,json:packet}));await page.reload();await page.locator("#unlockForm").waitFor({state:"visible"});await page.locator("#password").fill("wrong");await page.locator("#unlockForm button").click();await page.waitForFunction(()=>document.querySelector("#gateError").textContent.includes("salah"));await page.locator("#password").fill(password);await page.locator("#unlockForm button").click();await page.locator("#workspace").waitFor({state:"visible"});assert.match(await page.locator("#snapshotStatus").innerText(),/Data per/);
 if(process.env.RUN_SEMANTIC==="1"){await page.locator("#title").fill("Computer Vision Image Segmentation");await page.locator("#find").click();await page.waitForFunction(()=>!document.querySelector("#find").disabled,{},{timeout:180000});assert.match(await page.locator("#rankInfo").innerText(),/kandidat|Tidak ada kandidat/);}
 await page.locator("#lock").click();await page.locator("#unlockForm").waitFor({state:"visible"});assert.equal(await page.locator("#directoryRows tr").count(),0);
 assert.deepEqual(errors,[]);console.log("Portal demo, ranking, overload, filter, mobile, automatic encrypted snapshot load, wrong-password rejection and lock passed.");
}finally{if(browser)await browser.close();server.kill();}
