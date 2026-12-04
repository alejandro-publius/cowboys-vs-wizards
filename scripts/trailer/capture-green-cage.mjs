import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { chromium } from "playwright-core";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { installFrameSampler } from "./capture-clock.mjs";

const width = 1280, height = 720, fps = 30, total = 180;
const root = "http://127.0.0.1:8497";
const url = root + "/cowboys-vs-wizards-showdown-3d.html?gallery=wizard&pace=fast";
const samples = new Map([[14,"charge"], [30,"flight"], [67,"locked"], [75,"impact"], [81,"release"]]);
const time = frame => Math.round(frame * 1_000_000 / fps) / 1000;
const server = spawn("python3", ["-m", "http.server", "8497", "--bind", "127.0.0.1", "--directory", "dist"], {stdio:"ignore"});
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(root, {signal:AbortSignal.timeout(1500)}).catch(() => null);
    if (response?.ok) break;
    if (attempt === 20 || server.exitCode !== null) throw new Error("The local Showdown build could not start.");
    await new Promise(resolve => setTimeout(resolve,100));
  }
  browser = await chromium.launch({
    headless:true,
    executablePath:process.env.CHROME_PATH,
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--run-all-compositor-stages-before-draw"],
  });
  const context = await browser.newContext({viewport:{width,height}, deviceScaleFactor:1, reducedMotion:"no-preference"});
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(installFrameSampler);
  const session = await context.newCDPSession(page);
  await session.send("Animation.enable");
  await session.send("Animation.setPlaybackRate",{playbackRate:0});
  await page.goto(url,{waitUntil:"load"});
  await page.locator('dialog.sd-attack-gallery[open] .ag-tile[data-move="cage"]').click();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await session.send("Emulation.setVirtualTimePolicy",{policy:"pause"});
  await page.evaluate(() => {
    window.trailerSampler.start();
    document.querySelector("dialog.sd-attack-gallery[open] .ag-replay").click();
  });
  const heading = await page.locator("dialog.attack-gallery-replay[open] h2").textContent();
  assert.equal(heading,"Green Pixel Cage");

  let previous = "";
  const moves = [];
  const distinct = new Set();
  async function* frames() {
    for (let frame=0; frame<total; frame++) {
      if (frame) {
        await Promise.all([
          once(session,"Emulation.virtualTimeBudgetExpired",{signal:AbortSignal.timeout(25_000)}),
          session.send("Emulation.setVirtualTimePolicy",{
            policy:"advance",budget:time(frame)-time(frame-1),maxVirtualTimeTaskStarvationCount:100,
          }),
        ]);
      }
      await page.evaluate(elapsed => window.trailerSampler.sample(elapsed),time(frame));
      const delta = await page.evaluate(() => document.querySelector(
        "dialog.attack-gallery-replay[open] [data-orb-change]",
      )?.dataset.orbChange ?? "");
      if (delta && delta !== previous) moves.push({delta:Number(delta),time:time(frame)});
      previous = delta;
      const shot = await session.send("Page.captureScreenshot",{format:"jpeg",quality:94,fromSurface:true,captureBeyondViewport:false});
      const bytes = Buffer.from(shot.data,"base64");
      distinct.add(createHash("sha256").update(bytes).digest("hex"));
      if (samples.has(frame)) await writeFile("green-cage-"+samples.get(frame)+".jpg",bytes);
      yield bytes;
    }
  }
  const encoder = spawn(ffmpeg.path,[
    "-nostdin","-hide_banner","-loglevel","error","-y",
    "-f","image2pipe","-c:v","mjpeg","-framerate",String(fps),"-i","pipe:0",
    "-an","-c:v","libx264","-preset","fast","-crf","17","-pix_fmt","yuv420p",
    "-movflags","+faststart","Green_Pixel_Cage_Cinematic.mp4",
  ],{stdio:["pipe","ignore","inherit"]});
  const encoded = once(encoder,"close").then(([code])=>assert.equal(code,0,"ffmpeg completed"));
  try { await Promise.all([encoded, pipeline(frames(),encoder.stdin)]); }
  finally { if (encoder.exitCode === null) encoder.kill(); }
  assert.ok(distinct.size >= 120,"The replay contains the continuous camera move and the hit.");
  assert.deepEqual(moves.map(move=>move.delta),[-2,-1]);
  assert.ok(Math.abs(moves[0].time-2500)<=34,"Sheriff loses two orbs on the intended damage frame.");
  assert.ok(Math.abs(moves[1].time-4524)<=34,"The Wizard loses one orb to the Sheriff’s counter.");
  assert.deepEqual(errors,[]);
  const proof={heading,width,height,fps,frames:total,distinctFrames:distinct.size,moves};
  await writeFile("green-cage-capture.json",JSON.stringify(proof,null,2)+"\n");
  console.log(JSON.stringify(proof));
} finally {
  if (browser) await browser.close();
  server.kill();
}
