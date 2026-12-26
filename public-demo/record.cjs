const {chromium} = require('playwright');
const {spawn,execFileSync,spawnSync} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = 'public-demo/takes/narrated/';
const edit = root+'edit/';
const plan = JSON.parse(fs.readFileSync(edit+'production.json'));
const story = require('./story.cjs');
assert.deepEqual(story.shots.flatMap(s=>s.lines),JSON.parse(fs.readFileSync(edit+'story.json')).shots.flatMap(s=>s.lines));
const proof = process.argv.includes('--proof');
const url = 'https://tradestream.nick-efe-oni.dev/';
const resume = process.argv[2]==='--mix';
if (resume) assert(/^\d+$/.test(process.argv[3]));
const dir = root+(resume ? process.argv[3] : Date.now());
const fps = plan.fps;
const size = {width:1152,height:864};
const audit = [];
if (!resume) fs.mkdirSync(dir);
console.log(dir);

// Capture changes at editorial frame boundaries. Reuse the actual browser frame
// during reading holds, independent of rendering latency on the capture machine.
async function capture(page) {
  const line = page.locator('#line');
  const last = page.locator('#log .entry').last();
  const out = spawn('ffmpeg',['-loglevel','error','-f','image2pipe','-framerate',String(fps),
    '-vcodec','png','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-threads','4',
    '-pix_fmt','yuv420p',dir+'/screen.mp4'],{stdio:['pipe','inherit','inherit']});
  const done = once(out,'close');
  let frame = 0;
  async function hold(count) {
    assert(count >= 0,'Overran cue by '+(-count)+' frames');
    if (!count) return;
    const png = await page.screenshot({animations:'disabled',caret:'hide'});
    for (let i=0;i<count;i++)
      if (!out.stdin.write(png)) await once(out.stdin,'drain');
    frame += count;
  }
  async function setup() {
    await page.goto(url);
    await page.locator('#log .output').first().waitFor();
    assert.match(await last.innerText(),/browser sandbox/);
    await page.addStyleTag({content:
      'body{font-size:21px;line-height:1.38;height:764px}main{margin:8px auto!important}'+
      '#banner{width:450px}.guide{margin-block:10px}#screen{padding:14px 30px}'+
      '.entry{margin-bottom:10px}.output{margin-top:3px}form{padding-bottom:8px}'+
      '.titlebar,footer{font-size:16px}#log button{font-size:19px}'+
      '#chapter{position:fixed;bottom:0;width:100%;height:100px;padding:16px 28px;'+
      'font:600 22px "Avenir Next",sans-serif;letter-spacing:.3px;color:#63edb9;'+
      'background:#0c151b;border-top:2px solid #30564d}'+
      '#shade{position:fixed;inset:0;background:#03070ddd;z-index:8;pointer-events:none}'+
      '#zoom{position:fixed;z-index:9;transform-origin:top left;background:#111d25;'+
      'white-space:pre-wrap;overflow-wrap:anywhere;border:2px solid #63edb9;border-radius:12px;'+
      'padding:25px 32px;box-shadow:0 22px 48px #0008;pointer-events:none}'+
      '#zoom b{display:block;color:#63edb9;font-size:18px;margin-bottom:12px}'+
      '#zoom:after{content:"";display:inline-block;background:#63edb9;width:.53em;height:1em;vertical-align:middle}'+
      '.point{color:white!important;background:#173732!important;outline:3px solid #63edb9;outline-offset:2px}'+
      '::highlight(evidence){background-color:#16463f;color:#b4ffde}'
    });
    await page.evaluate(()=>{
      document.body.insertAdjacentHTML('beforeend','<div id="chapter"></div><div id="shade" hidden></div><div id="zoom" hidden></div>');
      document.querySelector('#screen').scrollTop=0;
    });
  }
  async function point(target,n) {
    await target.evaluate(el=>{el.scrollIntoView({block:'nearest'});el.classList.add('point')});
    await hold(n);
    await target.evaluate(el=>el.classList.remove('point'));
    await target.click();
  }
  async function focus(command) {
    // Magnify the exact live textarea value. Wrap long JSON without cropping.
    const ratio = await line.evaluate(el=>{
      const zoom=document.querySelector('#zoom');
      zoom.hidden=false;
      const heading=document.createElement('b');
      heading.textContent='demo@tradestream:~$';
      const pieces=el.value.trim().split(/(?<=,)/);
      zoom.replaceChildren(heading,...pieces.flatMap(piece=>[piece,document.createElement('wbr')]));
      zoom.style.width='1060px';
      zoom.style.fontSize=el.value.length>165?'31px':el.value.length>70?'36px':'40px';
      const {x,y}=el.getBoundingClientRect();
      const h=zoom.offsetHeight;
      if(h>660 || zoom.scrollWidth>zoom.offsetWidth) throw Error('Input would be clipped');
      zoom.style.left='46px';
      zoom.style.top=(764-h)/2+'px';
      zoom.dataset.source=JSON.stringify([x-46,y-(764-h)/2,parseFloat(getComputedStyle(el).fontSize)/parseFloat(zoom.style.fontSize)]);
      document.querySelector('#shade').hidden=false;
      return 1/JSON.parse(zoom.dataset.source)[2];
    });
    assert(ratio>1.4);
    for (let i=1;i<=9;i++) {
      await page.evaluate(t=>{
        const zoom=document.querySelector('#zoom');
        const [x,y,s]=JSON.parse(zoom.dataset.source);
        const r=(1-t)**3;
        zoom.style.transform='translate('+x*r+'px,'+y*r+'px) scale('+(1-r*(1-s))+')';
        zoom.style.opacity=1-r;
        document.querySelector('#shade').style.opacity=1-r;
      },i/9);
      await hold(1);
    }
    audit.push({command,zoom:frame,ratio});
  }
  async function result(shot) {
    if (shot.id==='guideResult') {
      await page.locator('#tour[open]').waitFor();
      assert.equal(await page.locator('#stepTitle').innerText(),shot.match);
      return;
    }
    if (shot.id==='clearResult') {
      assert.equal(await last.count(),0);
      return;
    }
    await page.waitForFunction(()=>!document.querySelector('#line').readOnly);
    const text=await last.innerText();
    assert(text.includes(shot.match),shot.id+': '+text);
    await last.evaluate((entry,{top,match})=>{
      entry.scrollIntoView({block:top?'start':'nearest'});
      const walker=document.createTreeWalker(entry,NodeFilter.SHOW_TEXT);
      const start=entry.textContent.indexOf(match);
      const end=start+match.length;
      const range=new Range();
      let i=0;
      while(walker.nextNode()) {
        const node=walker.currentNode;
        if (i<=start && start<i+node.length) range.setStart(node,start-i);
        if (i<end && end<=i+node.length) {
          range.setEnd(node,end-i);
          CSS.highlights.set('evidence',new Highlight(range));
          const area=document.querySelector('#screen').getBoundingClientRect();
          const box=range.getBoundingClientRect();
          if(box.top<area.top || box.bottom>area.bottom)
            document.querySelector('#screen').scrollTop+=box.top-area.top-area.height/2;
          break;
        }
        i+=node.length;
      }
    },shot);
  }
  try {
    await setup();
    for (const [index,shot] of story.shots.entries()) {
      const {id,command,control}=shot;
      const timing=plan.shots[index];
      assert.equal(id,timing.id);
      const skip=proof && !['examplesResult','buy','buyResult','auth','authResult','key','keyResult','guide','guideResult','walk','try','reset'].includes(id);
      const stop=frame+timing.end-timing.start;
      const wait=n=>hold(skip?0:n);
      const click=async (selector,n)=>point(page.locator(selector),skip?0:n);
      await page.evaluate(label=>{
        CSS.highlights.clear();
        document.querySelector('#chapter').textContent=label;
      },shot.chapter);
      if (command) {
        if (shot.pick) {
          const target = last.getByRole('button',{name:command,exact:true});
          await point(target,skip?0:5);
        } else if (shot.tab) {
          await line.fill(shot.tab);
          await wait(22);
          await line.press('Tab');
        } else if (shot.multiline) {
          const [a,b]=command.split('\n');
          await line.fill(a);
          await wait(12);
          await line.press('Shift+Enter');
          await line.press('End');
          await page.keyboard.insertText(b);
        } else {
          for (let n=1;n<=5;n++) {
            await line.fill(command.slice(0,Math.ceil(command.length*n/5)));
            await wait(2);
          }
        }
        assert.equal((await line.inputValue()).trim(),command);
        await line.evaluate(el=>el.scrollIntoView({block:'nearest'}));
        await wait(4);
        if (!skip) {
          await focus(command);
          assert(stop-frame>17,id+' zoom too short');
          await hold(stop-frame);
          audit.at(-1).enter=frame;
          assert.equal(await page.locator('#zoom').evaluate(el=>el.textContent.slice(el.firstChild.textContent.length)),command);
          await page.evaluate(()=>{for (const id of ['zoom','shade']) document.getElementById(id).hidden=true;});
        }
        await line.press('Enter');
      } else if (id.endsWith('Result')) {
        await result(shot);
      } else if (control==='expand') {
        await wait(13);
        await click('#expand',16);
      } else if (control==='arrows') {
        await line.fill('GET');
        await wait(10);
        await line.press('ArrowUp');
        await wait(39);
        await line.press('ArrowDown');
        assert.equal(await line.inputValue(),'GET');
      } else if (control==='escape') {
        await line.fill('GET /api/');
        await wait(21);
        await line.press('Escape');
        await wait(16);
        await line.fill('GET');
        await wait(12);
        await line.press('Control+c');
        assert.equal(await line.inputValue(),'');
      } else if (control==='walk') {
        for (const button of ['next','back','next','next','next','next']) {
          await click('#'+button,4);
          await wait(10);
        }
      } else if (control==='try') {
        await click('#next',21);
        assert.match(await line.inputValue(),/BUY/);
      } else if (control==='reload') {
        await wait(8);
        await setup();
        await page.locator('#chapter').evaluate(el=>el.textContent='Your turn');
      }
      if (!skip) await hold(stop-frame);
      console.log(id,frame);
    }
    if(!proof) {
      assert.equal(frame,plan.total_frames);
      assert.equal(audit.length,story.shots.filter(s=>s.command).length);
    }
    fs.writeFileSync(dir+'/commands.json',JSON.stringify(audit,null,2));
  } finally { out.stdin.end(); }
  assert.equal((await done)[0],0);
}

async function main() {
  if (!resume) {
    const browser=await chromium.launch({channel:'chrome'});
    try {
      const page=await browser.newPage({viewport:size,bypassCSP:true});
      page.setDefaultTimeout(8000);
      await capture(page);
    } finally { await browser.close(); }
  }
  if (!proof) {
    const target='loudnorm=I=-16:TP=-2:LRA=9';
    const pass=spawnSync('ffmpeg',['-hide_banner','-i',edit+'narration.wav',
      '-af',target+':print_format=json','-f','null','-'],{encoding:'utf8'});
    assert.equal(pass.status,0);
    const m=JSON.parse(pass.stderr.slice(pass.stderr.lastIndexOf('{'),pass.stderr.lastIndexOf('}')+1));
    const count=execFileSync('ffprobe',['-v','error','-show_entries','stream=nb_frames',
      '-of','csv=p=0',dir+'/screen.mp4']);
    assert.equal(Number(count),plan.total_frames);
    const filter=target+':measured_I='+m.input_i+':measured_TP='+m.input_tp+
      ':measured_LRA='+m.input_lra+':measured_thresh='+m.input_thresh+':offset='+m.target_offset+':linear=true';
    execFileSync('ffmpeg',['-loglevel','error','-i',dir+'/screen.mp4','-i',edit+'narration.wav',
      '-map','0:v','-map','1:a','-c:v','copy','-af',filter,
      '-ar','48000','-c:a','aac','-b:a','112k','-t',String(plan.total_frames/fps),
      '-movflags','+faststart',dir+'/walkthrough.mp4']);
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
