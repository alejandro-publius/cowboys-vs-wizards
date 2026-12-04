import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const host = "http://127.0.0.1:8534";
const service = spawn("python3",["-m","http.server","8534","--bind","127.0.0.1","--directory","dist"],{stdio:"ignore"});
let browser;
try {
  for (let retry=0;;retry++) {
    const r = await fetch(host,{signal:AbortSignal.timeout(1500)}).catch(()=>null);
    if (r?.ok) break;
    if (retry===25) throw Error("Showdown HTTP preview unavailable");
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  browser = await chromium.launch({executablePath:"/usr/bin/google-chrome",headless:true,
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const app=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:"reduce"});
  await app.goto(host+"/cowboys-vs-wizards-showdown-3d.html?gallery=attacks",{waitUntil:"load"});
  const gallery=app.locator("dialog.sd-attack-gallery[open]");
  await gallery.waitFor({state:"visible"});
  await app.evaluate(()=>document.fonts.ready.then(()=>undefined));
  assert.equal(await gallery.locator(".ag-name:visible").first().textContent(),"Rune Cannon");
  for (const label of ["Green Pixel Cage","Canteen Shootout","Shadow Skull Aura","Dry Bones"]) {
    assert.ok((await gallery.locator('.ag-grid[aria-label="Moves"]').first().textContent()).includes(label),label);
  }
  const bytes=await gallery.screenshot({type:"png",animations:"disabled"});
  const shot=await app.evaluate(async (base64)=>{
    const image=new Image();
    image.src="data:image/png;base64,"+base64;
    await image.decode();
    const canvas=document.createElement("canvas");
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    canvas.getContext("2d").drawImage(image,0,0);
    return {image:canvas.toDataURL("image/webp",.88).split(",")[1],width:canvas.width,height:canvas.height};
  },bytes.toString("base64"));
  assert.ok(shot.width>=1000&&shot.height>=560,JSON.stringify([shot.width,shot.height]));
  await writeFile("showdown-readme-attacks.webp",Buffer.from(shot.image,"base64"));
  for (let i=0;i<shot.image.length;i+=7000) console.log("GALLERY_WEBP",i/7000,shot.image.slice(i,i+7000));
  console.log("GALLERY_IMAGE",shot.width,shot.height,shot.image.length);
} finally {
  if (browser) await browser.close();
  service.kill();
}
