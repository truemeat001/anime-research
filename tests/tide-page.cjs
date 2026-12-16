// The packed page is tested under file:// with HTTP completely disabled.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {loadImage,createCanvas}=require('@napi-rs/canvas');
process.chdir(path.resolve(__dirname,'..'));
(async()=>{
  fs.mkdirSync('tmp',{recursive:true});
  const url=pathToFileURL(path.resolve('output/TIDEMAKER.html')).href;
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  try {
    const page=await browser.newPage({
      offline:true,viewport:{width:1440,height:920},acceptDownloads:true,reducedMotion:'no-preference'
    });
    const errors=[],network=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
    const el=id=>page.locator('#'+id),click=id=>el(id).click();
    const frame=async()=>Number(await el('time').inputValue());
    const shot=name=>page.screenshot({path:'tmp/tide-'+name+'.png'});
    const seek=f=>el('time').evaluate((range,n)=>{range.value=n;range.dispatchEvent(new Event('input'))},f);
    await page.goto(url);
    await el('loading').waitFor({state:'hidden',timeout:20000});
    await page.waitForFunction(()=>+document.querySelector('#time').value>1,null,{timeout:7000});
    assert.equal(await el('sound').getAttribute('aria-pressed'),'false');
    await click('play');assert.equal(await el('play').getAttribute('aria-label'),'播放');
    const poses=page.locator('#poses button'),cueFrames=[0,120,234,414,480,498,618];
    assert.equal(await poses.count(),cueFrames.length);
    for(const [index,f] of cueFrames.entries()){
      await poses.nth(index).click();assert.equal(await frame(),f);
      assert.equal(await poses.nth(index).getAttribute('aria-current'),'true');
      if(f===234)await shot('sweep');
      if(f===480)await shot('impact');
    }
    await click('next');assert.equal(await frame(),619);
    await page.keyboard.press('ArrowLeft');assert.equal(await frame(),618);
    await page.keyboard.press('End');await click('next');assert.equal(await frame(),0);
    await click('prev');assert.equal(await frame(),719);
    const b=await el('time').boundingBox();
    await page.mouse.move(b.x+b.width*.15,b.y+b.height/2);await page.mouse.down();
    await page.mouse.move(b.x+b.width*.62,b.y+b.height/2,{steps:5});await page.mouse.up();
    assert(Math.abs(await frame()-446)<10,'drag preview');
    await seek(414);assert.equal(await frame(),414);
    await page.keyboard.press('h');
    assert.equal(await el('focus').getAttribute('aria-pressed'),'true');
    await seek(226);await shot('head');
    // Read the canvas, excluding CSS controls. Retain the first pose inside
    // the page so the full frame does not have to cross the test transport.
    const pixels=action=>el('view').evaluate((canvas,action)=>{
      const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      if(action==='original'){window.originalPose=data;return}
      if(action==='profile'){window.profilePose=data;return}
      const ref=action==='front'?window.profilePose:window.originalPose;
      let max=0,changed=0;
      for(let i=0;i<data.length;i++){
        const d=Math.abs(data[i]-ref[i]);max=Math.max(max,d);if(d>16)changed++;
      }
      return {max,changed};
    },action);
    await pixels('original');
    const direction=await el('turn-value').textContent();
    await el('heading').focus();await page.keyboard.press('Home');
    assert.equal(await frame(),226);
    assert.equal(await el('turn-value').textContent(),'78.0°');
    await pixels('profile');
    await page.keyboard.press('End');
    assert.equal(await el('turn-value').textContent(),'0.0°');
    assert((await pixels('front')).changed>50000,'Stuck orientation control');
    const manual=page.waitForEvent('download',{timeout:10000});await click('export');
    assert.equal((await manual).suggestedFilename(),'TIDEMAKER-227-0.0deg.png');
    await click('restore');
    assert.equal(await el('turn-value').textContent(),direction);
    // Chrome may switch raster paths after repeated readbacks. This can
    // round channel values by 1-2 even in the stationary background.
    assert.equal(await frame(),226);
    assert((await pixels('restore')).max<=2,'Reset did not restore the original pose');
    await page.keyboard.press('b');await shot('head-rig');
    await page.keyboard.press('b');await seek(414);
    await page.keyboard.press('b');await click('clean');
    assert.equal(await el('focus').getAttribute('aria-pressed'),'false');
    for(const id of ['bones','clean'])assert.equal(await el(id).getAttribute('aria-pressed'),'true');
    await shot('rig');
    const pending=page.waitForEvent('download',{timeout:10000});
    await click('export');const file=await pending;
    assert.equal(file.suggestedFilename(),'TIDEMAKER-415.png');
    const filename='tmp/tide-frame.png';await file.saveAs(filename);
    const png=await loadImage(filename);assert.equal(png.width,1600);assert.equal(png.height,900);
    const ctx=createCanvas(png.width,png.height).getContext('2d');
    ctx.drawImage(png,0,0);
    const {data}=ctx.getImageData(0,0,png.width,png.height);
    let covered=0,transparent=0;
    for(let i=3;i<data.length;i+=4){
      if(data[i]===0)transparent++;
      if(data[i]>127)covered++;
    }
    assert(transparent>30000&&covered>5000,'PNG must include both a character and transparency');
    await click('bones');await page.keyboard.press('c');
    await click('full');
    await page.waitForFunction(()=>document.fullscreenElement?.id==='player',null,{timeout:5000});
    await click('full');await page.waitForFunction(()=>!document.fullscreenElement,null,{timeout:5000});
    await page.selectOption('#rate','0.5');await click('sound');await click('play');
    await page.waitForFunction(()=>document.getElementById('track').currentTime>7.04,null,{timeout:7000});
    assert.equal(await el('track').evaluate(a=>a.playbackRate),.5);
    await click('play');assert(await frame()>414);
    await click('sound');await seek(235);
    await page.setViewportSize({width:390,height:844});await shot('phone');
    await page.setViewportSize({width:320,height:660});
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'narrow viewport overflow');
    await page.goto(pathToFileURL(path.resolve('tide.html')).href);
    await page.waitForURL(url);
    await el('loading').waitFor({state:'hidden',timeout:20000});
    await click('focus');
    await shot('head-small');
    const slider=await el('heading').boundingBox();assert(slider.width>90);
    await page.mouse.click(slider.x+slider.width/2,slider.y+slider.height/2);
    assert.equal(await el('play').getAttribute('aria-label'),'播放');
    assert(await el('restore').isEnabled());
    await click('play');
    assert(await el('restore').isDisabled());
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'smallest header overflows');
    assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
    console.log('OK: offline autoplay, poses, drag, frame stepping, speed, sound, full screen, head, bone and clean modes, transparent frame, phone layout, local entry');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
