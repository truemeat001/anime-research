// Exercise the standalone HTML under file:// in offline Chromium.
// Only traces and test downloads are written to tmp/fila-page/.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'tmp','fila-page');
const file=path.join(root,'output','FILAMENT.html'),url=pathToFileURL(file).href;
const cues=[144,216,307,394,427,485,622,720,747,792];
async function inspect(file){
  const image=await loadImage(file);
  assert.equal(image.width,1600);assert.equal(image.height,900);
  const g=createCanvas(image.width,image.height).getContext('2d');
  g.drawImage(image,0,0);
  const {data}=g.getImageData(0,0,image.width,image.height);
  let opaque=0,transparent=0,margin=image.height;
  for(let i=3;i<data.length;i+=4){
    if(data[i]===0)transparent++;
    if(data[i]<128)continue;
    opaque++;
    const x=(i>>2)%image.width,y=(i>>2)/image.width|0;
    margin=Math.min(margin,x,y,image.width-1-x,image.height-1-y);
  }
  assert(opaque>10000&&transparent>image.width*image.height*.55,'Expected isolated character');
  assert(margin>0,'Hero clipped by the export camera');
  return {opaque,margin};
}
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const html=fs.readFileSync(file,'utf8');
  assert(!/<script\s+src=|<link\s+rel="stylesheet"/i.test(html));
  assert.equal((html.match(/data:image\/png;base64,/g)||[]).length,7);
  assert.equal((html.match(/data:audio\/wav;base64,/g)||[]).length,1);
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  const errors=[],network=[];
  function monitor(p){
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
    p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  }
  async function load(p,source=url){
    monitor(p);await p.goto(source);await p.waitForURL(url);
    await p.locator('#loading').waitFor({state:'hidden',timeout:30000});
    if(errors.length)throw Error(errors.join('\n'));
  }
  const screenshot=(p,name)=>p.screenshot({path:path.join(dir,name+'.png')});
  async function measure(p,w,h){
    await p.setViewportSize({width:w,height:h});
    const result=await p.evaluate(()=>{
      const cuts=[...document.querySelectorAll('header,button,canvas,nav,.controls,#rate')].filter(n=>n.offsetWidth).filter(n=>{
        const r=n.getBoundingClientRect();return r.left<-.6||r.right>innerWidth+.6;
      }).map(n=>n.id||n.tagName);
      const b=document.getElementById('view').getBoundingClientRect();
      const controls=document.querySelector('.controls').getBoundingClientRect();
      return {cuts,width:document.documentElement.scrollWidth,viewport:innerWidth,stage:b.width/b.height,stageBottom:b.bottom,controlsBottom:controls.bottom};
    });
    assert.equal(result.width,result.viewport,'Overflow at '+w);
    assert.deepEqual(result.cuts,[],'Cut controls at '+w);
    assert(Math.abs(result.stage-16/9)<.006,'Film ratio at '+w);
    assert(result.stageBottom<=h+1,'Stage exceeds viewport at '+w+'x'+h);
    assert(result.controlsBottom<=h+1,'Transport exceeds viewport at '+w+'x'+h);
  }
  try{
    const p=await browser.newPage({offline:true,acceptDownloads:true,reducedMotion:'no-preference',viewport:{width:1440,height:920}});
    await load(p);
    const el=id=>p.locator('#'+id),click=id=>el(id).click();
    const frame=async()=>Number(await el('time').inputValue());
    const seek=f=>el('time').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},f);
    const pressed=async id=>(await el(id).getAttribute('aria-pressed'))==='true';
    const isPaused=async()=>assert.equal(await el('play').getAttribute('aria-label'),'播放');
    const sample=()=>el('view').evaluate(c=>{
      const q=document.createElement('canvas');q.width=128;q.height=72;
      const g=q.getContext('2d');g.drawImage(c,0,0,q.width,q.height);
      const {data}=g.getImageData(0,0,q.width,q.height);
      let hash=17;
      for(let j=0;j<data.length;j+=5)hash=(Math.imul(hash,31)+data[j])>>>0;
      return hash;
    });
    const save=async suffix=>{
      const pending=p.waitForEvent('download',{timeout:10000});
      await click('export');const download=await pending;
      const name=download.suggestedFilename();
      assert.equal(name,'FILAMENT-F'+String(await frame()).padStart(3,'0')+'.png');
      const dest=path.join(dir,suffix+'-'+name);await download.saveAs(dest);return dest;
    };
    await p.waitForFunction(()=>Number(document.getElementById('time').value)>1,null,{timeout:8000});
    assert(!await pressed('sound'));assert(await pressed('film'));
    await click('stage');await isPaused();
    const buttons=p.locator('#poses button');
    assert.equal(await buttons.count(),cues.length);
    const hashes=new Set();
    for(const [i,f] of cues.entries()){
      await buttons.nth(i).click();
      assert.equal(await frame(),f);await isPaused();
      assert.equal(await buttons.nth(i).getAttribute('aria-current'),'true');
      hashes.add(await sample());
      if(f===144)await screenshot(p,'desktop');
      if(f===747)await screenshot(p,'cranes');
    }
    assert.equal(hashes.size,cues.length,'Identical cue images');
    await p.keyboard.press('Home');assert.equal(await frame(),0);
    await click('prev');assert.equal(await frame(),959);
    await click('next');assert.equal(await frame(),0);
    await p.keyboard.press('ArrowRight');assert.equal(await frame(),1);
    await p.keyboard.press('Shift+ArrowRight');assert.equal(await frame(),11);
    await p.keyboard.press('ArrowLeft');assert.equal(await frame(),10);
    await el('frame').fill('427');await el('frame').press('Enter');assert.equal(await frame(),427);
    await el('frame').fill('999');await el('frame').press('Enter');assert.equal(await frame(),959);
    await el('frame').fill('22');await el('frame').press('Escape');assert.equal(await frame(),959);
    await p.keyboard.press('4');assert.equal(await frame(),394);
    const range=await el('time').boundingBox();
    await p.mouse.move(range.x+range.width*.15,range.y+range.height/2);
    await p.mouse.down();await p.mouse.move(range.x+range.width*.63,range.y+range.height/2,{steps:7});
    assert(await el('peek').isVisible());await p.mouse.up();
    assert(Math.abs(await frame()-604)<=3);await isPaused();
    await p.keyboard.press('4');assert.equal(await frame(),394);
    const original=await sample();
    await click('clean');assert(await pressed('clean'));assert.notEqual(await sample(),original);
    const bare=await sample();await p.keyboard.press('b');assert(await pressed('bones'));
    assert.notEqual(await sample(),bare);await screenshot(p,'structure');
    await p.keyboard.press('h');assert(await pressed('focus'));assert(!await pressed('clean'));
    await screenshot(p,'focus');
    const png=await save('bones');
    const exportStats=await inspect(png);
    await click('film');await click('bones');
    assert(!await pressed('focus')&&await pressed('film')&&!await pressed('bones'));
    const second=await save('film');
    assert.deepEqual(fs.readFileSync(png),fs.readFileSync(second),'View options leaked into PNG');
    await seek(792);await inspect(await save('landing'));
    await seek(394);await el('notice').waitFor({state:'hidden',timeout:8000});
    await measure(p,1280,720);await screenshot(p,'short');
    await click('full');await p.waitForFunction(()=>document.getElementById('cinema').classList.contains('expanded'));
    await screenshot(p,'fullscreen');
    await click('full');await p.waitForFunction(()=>!document.getElementById('cinema').classList.contains('expanded'));
    await p.selectOption('#rate','0.5');await click('sound');await click('play');
    await p.waitForFunction(()=>document.getElementById('track').currentTime>6.72,null,{timeout:8000});
    assert(await pressed('sound'));
    assert.equal(await el('track').evaluate(a=>a.playbackRate),.5);
    await click('play');assert(await frame()>394);
    await click('sound');assert(await el('track').evaluate(a=>a.paused));
    await p.selectOption('#rate','1');await click('repeat');assert(!await pressed('repeat'));
    await seek(951);await click('play');
    await p.waitForFunction(()=>document.getElementById('play').getAttribute('aria-label')==='播放');
    assert.equal(await frame(),959);await click('next');assert.equal(await frame(),959);
    await p.keyboard.press('l');assert(await pressed('repeat'));
    await measure(p,1024,768);await measure(p,768,1024);await measure(p,680,910);
    const phone=await browser.newPage({offline:true,hasTouch:true,isMobile:true,deviceScaleFactor:1,
      viewport:{width:390,height:844},reducedMotion:'reduce'});
    await load(phone,pathToFileURL(path.join(root,'filament.html')).href);
    const field=phone.locator('#time');
    assert.equal(await field.inputValue(),'0','Reduced motion');
    assert.equal(await phone.locator('#poses .thumbnail:visible').count(),10);
    await phone.locator('#poses button').nth(7).tap();assert.equal(await field.inputValue(),'720');
    await measure(phone,390,844);await screenshot(phone,'phone');
    await phone.locator('#focus').tap();await phone.locator('#bones').tap();
    await phone.selectOption('#rate','0.25');await measure(phone,375,667);
    await measure(phone,320,640);await screenshot(phone,'compact');
    assert.equal(await phone.locator('#poses .thumbnail:visible').count(),0);
    await measure(phone,320,568);
    await phone.locator('#film').tap();await phone.locator('#bones').tap();
    await measure(phone,568,320);
    await measure(phone,844,390);await screenshot(phone,'landscape');
    assert.deepEqual(network,[],'Remote requests while offline');
    assert.deepEqual(errors,[]);
    console.log('OK: 10 cues, stepping, frame entry, seek, looping, audio, rate, fullscreen, camera modes, bones, transparent export and offline mobile layout',exportStats);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
