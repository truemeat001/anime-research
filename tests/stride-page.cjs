// Run directly against the packed file with the network switched off.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  try {
    const page=await browser.newPage({offline:true,viewport:{width:1440,height:920},reducedMotion:'reduce',acceptDownloads:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    fs.mkdirSync('tmp',{recursive:true});
    await page.goto(pathToFileURL(path.resolve('output/FLUX-stride.html')).href);
    await page.locator('#loading').waitFor({state:'hidden',timeout:8000});
    const click=id=>page.locator('#'+id).click();
    const seek=f=>page.locator('#time').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'))},f);
    const cursor=async()=>Number(await page.locator('#time').inputValue());
    const shot=name=>page.screenshot({path:'tmp/stride-'+name+'.png'});
    await seek(356);await shot('stage');
    assert.equal(await page.locator('#direction').textContent(),'侧身');
    await click('keyframes');await shot('sheet');
    await page.locator('#filmstrip button').filter({hasText:'转身'}).click();
    assert.equal(await cursor(),307);assert.equal(await page.locator('#direction').textContent(),'转身');
    await page.keyboard.press('ArrowLeft');assert.equal(await cursor(),306);await click('next');assert.equal(await cursor(),307);
    await page.keyboard.press('c');await click('bones');await shot('joints');
    assert(await page.isVisible('#readout'));
    await click('bones');await page.keyboard.press('c');await shot('ink');
    const pending=page.waitForEvent('download',{timeout:6000});await click('export');
    const download=await pending;assert.equal(download.suggestedFilename(),'FLUX-stride-308.png');
    await download.saveAs('tmp/stride-frame.png');
    const {loadImage,createCanvas}=require('@napi-rs/canvas');
    const png=await loadImage('tmp/stride-frame.png'),c=createCanvas(1024,1024).getContext('2d');
    assert.equal(png.width,1024);c.drawImage(png,0,0);
    assert.equal(c.getImageData(0,0,1,1).data[3],0);
    await page.keyboard.press('c');await page.selectOption('#rate','1.5');
    for(const [id,n] of Object.entries({idle:72,walk:60,start:72,run:36,stop:78,full:600})){
      await page.locator('[data-clip='+id+']').click();
      assert.equal(await page.locator('#duration').textContent(),String(n).padStart(3,'0'));
      if(['start','stop'].includes(id)){
        await page.locator('#play[aria-label="播放"]').waitFor({state:'visible',timeout:4000});
        assert.equal(await cursor(),n-1);
      }else{
        await page.waitForFunction(()=>+document.querySelector('#time').value>2,null,{timeout:2500});
        await click('play');
      }
    }
    await page.selectOption('#rate','0.25');await click('sound');await click('play');
    await page.waitForFunction(()=>document.querySelector('#track').currentTime>.17,null,{timeout:6000});
    await click('play');await seek(121);
    await page.setViewportSize({width:390,height:844});await shot('phone');
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
    console.log('OK: offline local page, art grid, transitions, keyboard, audio, all clips, transparent frame and mobile');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
