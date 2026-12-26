// Run from the repository root with Playwright, Chrome and FFmpeg installed.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {mkdirSync,writeFileSync} = require('node:fs');
const {execFileSync} = require('node:child_process');

const size = {width:1152,height:864};
const url = 'https://tradestream.nick-efe-oni.dev/';
const dir = 'public-demo/takes/' + Date.now();
const proof = process.argv.includes('--proof');

async function record() {
  mkdirSync(dir,{recursive:true});
  console.log(dir);
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const context = await browser.newContext({viewport:size,recordVideo:{dir,size},bypassCSP:true});
    const page = await context.newPage();
    const video = page.video();
    const field = page.locator('#line');
    const output = page.locator('#log .entry').last();
    const sleep = ms => page.waitForTimeout(proof ? ms/4 : ms);
    const cues = [];
    page.setDefaultTimeout(12000);
    await page.goto(url);
    await page.waitForSelector('#log .output');
    assert.match(await output.innerText(),/browser sandbox/);
    await page.evaluate(() => document.fonts.ready);
    // Capture-only annotations. No application output or interaction is mocked.
    await page.addStyleTag({content:`
      body {height:748px!important;font-size:18px}
      #banner {width:460px}
      .guide {margin-block:12px}
      #screen {padding-block:12px}
      .entry {margin-bottom:10px}
      main {margin:10px auto!important}
      #pointer {position:fixed;top:0;left:0;z-index:10;pointer-events:none;
        filter:drop-shadow(0 1px 3px #000);transform:translate(830px,350px)}
      #lesson {position:fixed;inset:auto 0 0 0;height:116px;display:flex;flex-direction:column;
        justify-content:center;gap:6px;padding:0 4vw;background:#101a20;border-top:2px solid #63edb9}
      #lesson b {color:#63edb9;font-size:17px;letter-spacing:1.6px}
      #lesson span {font:600 28px/1.25 "Avenir Next",sans-serif;letter-spacing:-.5px}
    `});
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('beforeend','<div id="lesson"><b></b><span></span></div>' +
        '<svg id="pointer" width="33" height="38" viewBox="0 0 33 38"><path d="M2 2L29 21L17 22L23 33L16 36L10 24L2 32Z" stroke="#0b151c" stroke-width="2" fill="white"/></svg>');
      document.querySelector('#screen').scrollTop = 0;
    });
    const clock = () => page.evaluate(()=>performance.now());
    async function cue(step,text) {
      assert.equal(page.url(),url);
      const ms = await clock();
      cues.push({ms,step,text});
      await page.evaluate(([label,description])=>{
        document.querySelector('#lesson b').textContent = label;
        document.querySelector('#lesson span').textContent = description;
      },[step,text]);
    }
    const point = async (target,click=false) => {
      const box = await target.boundingBox();
      assert(box && box.y>74 && box.y+box.height<748,JSON.stringify(box));
      cues.at(-1).box = box;
      const x = Math.round(box.x + Math.min(74,box.width*.7));
      const y = Math.round(box.y + Math.min(16,box.height*.6));
      await page.evaluate(async ([x,y])=>{
        const pointer = document.querySelector('#pointer');
        pointer.style.visibility = 'visible';
        const move = pointer.animate([{transform:getComputedStyle(pointer).transform},
          {transform:'translate('+x+'px,'+y+'px)'}],{duration:580,easing:'ease-in-out',fill:'forwards'});
        await move.finished;
      },[x,y]);
      await page.mouse.move(x,y);
      await sleep(400);
      if (click) {
        await page.evaluate(()=>document.querySelector('#pointer').animate(
          [{scale:1},{scale:.76},{scale:1}],{duration:300}));
        await page.mouse.click(x,y);
        await page.locator('#pointer').evaluate(pointer=>pointer.style.visibility='hidden');
        await page.mouse.move(1,1);
      }
    };
    const type = async value => {
      assert(await field.evaluate(el=>document.activeElement===el));
      await field.pressSequentially(value,{delay:proof ? 8 : 67});
      assert.equal(await field.inputValue(),value);
    };
    const enter = async match => {
      await field.press('Enter');
      await output.locator('.output').first().waitFor();
      assert.match(await output.innerText(),match);
    };
    await page.waitForTimeout(1200);
    const start = await clock();
    await cue('01  /  SANDBOX','Buy one AAPL share with simulated cash. No login needed.');
    await sleep(2600);
    await cue('01  /  EXAMPLES','Click examples to see requests you can run.');
    await point(page.locator('[data-line="examples"]'),true);
    await sleep(2500);
    await cue('02  /  ORDER','Choose the first POST. It fills the prompt without sending it.');
    const post = page.locator('#log button').filter({hasText:'POST /api/orders {'}).first();
    await point(post,true);
    assert.match(await field.inputValue(),/"price":101/);
    await sleep(2600);
    if (!proof) {
      await cue('02  /  ORDER','Check BUY, one share and the $101 limit. Press Enter.');
      await point(field);
      await sleep(3200);
    }
    await page.locator('#pointer').evaluate(pointer=>pointer.style.display='none');
    await enter(/202 Accepted/);
    await cue('03  /  RESPONSE','202 means accepted. Check the order status to confirm the fill.');
    await sleep(4000);
    if (!proof) {
      await cue('03  /  RESPONSE','Type expect 202 and press Enter to test the response code.');
      await type('expect 202');
      await sleep(1200);
      await enter(/PASS/);
      await sleep(2300);
    }
    await cue('04  /  EXECUTION','Use $ORDER_ID to look up your most recent order.');
    await type('GET /api/orders/$ORDER_ID');
    await sleep(1500);
    await enter(/FILLED/);
    await cue('04  /  EXECUTION','FILLED: one share bought, none left open.');
    await sleep(3500);
    await cue('05  /  PORTFOLIO','Check your AAPL position. $USER_ID is your demo account.');
    await type('GET /api/portfolio/$USER_ID/positions/AAPL');
    await sleep(1200);
    await enter(/"quantity": 11/);
    await cue('05  /  PORTFOLIO','You now hold 11 shares, up from 10. Reload to start over.');
    await sleep(4400);
    const end = await clock();
    await sleep(550);
    await context.close();
    const input = await video.path();
    const duration = Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration',
      '-of','csv=p=0',input],{encoding:'utf8'}));
    // Locate the first rendered cue in the recording, not the wall clock at page load.
    const pixels = execFileSync('ffmpeg',['-loglevel','error','-i',input,'-t','15','-vf',
      'crop=400:36:46:795,scale=1:1:flags=area,format=gray','-r','25','-f','rawvideo','-']);
    // Ignore the all-white initial browser frame and wait for the first lesson.
    let first = 0;
    while (first < pixels.length && pixels[first] > 45) first++;
    while (first < pixels.length && pixels[first] < 55) first++;
    assert(first < pixels.length,'Missing first instruction');
    const offset = first/25;
    const length = Math.min(duration-offset,(end-start)/1000+.5);
    assert(length > (end-start)/1000-2,'Incomplete screen recording');
    writeFileSync(dir+'/cues.json',JSON.stringify({url,offset,length,cues:cues.map(c=>({...c,ms:c.ms-start}))},null,2));
    execFileSync('ffmpeg',['-loglevel','error','-ss',String(offset),'-i',input,'-t',String(length),
      '-an','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',
      dir+'/walkthrough.mp4']);
    console.log({duration,length,offset});
  } finally { await browser.close(); }
}
record().catch(error=>{console.error(error); process.exitCode=1;});
