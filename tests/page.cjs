// Local-only smoke test of the packed page. No HTTP server required.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
process.chdir(path.join(__dirname,'..'));
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  try{
    fs.mkdirSync('tmp',{recursive:true});
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(pathToFileURL(path.resolve('output/FLUX.html')).href);
    await page.waitForSelector('#loading',{state:'hidden',timeout:9000});
    assert.equal(await page.locator('nav button').count(),6);
    const button=q=>page.locator(q).click();
    const seek=t=>page.locator('#time').evaluate((el,s)=>{el.value=s;el.dispatchEvent(new Event('input'))},t);
    await seek(2.935);
    await page.screenshot({path:'tmp/web.png'});
    await button('#art');await page.waitForFunction(()=>document.getElementById('concept').naturalHeight>0);
    await page.screenshot({path:'tmp/art.png'});
    await button('#close');
    await button('#next');const x=+await page.locator('#time').inputValue();
    assert(x>2.935);await page.keyboard.press('ArrowLeft');assert(+await page.locator('#time').inputValue()<x);
    await button('#sound');await button('#play');
    await page.waitForFunction(()=>document.getElementById('track').currentTime>3.05,null,{timeout:5000});
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    await button('#sound');
    for(let id of ['idle','flip','dash','custom','run','show']){
      await button('[data-clip='+id+']');await page.waitForTimeout(150);await button('#play');
      assert.equal(await page.getAttribute('#play','aria-label'),'播放');assert(+await page.locator('#time').inputValue()>0);
    }
    await button('[data-clip=flip]');await button('#play');await button('#bones');await button('#clean');
    await seek(1.25);
    await page.selectOption('#rate','0.25');
    await page.screenshot({path:'tmp/rig.png'});
    const download=page.waitForEvent('download',{timeout:8000});
    await button('#export');const d=await download;
    assert.match(d.suggestedFilename(),/^FLUX-flip-.*png$/);
    await d.saveAs('tmp/alpha.png');assert(fs.statSync('tmp/alpha.png').size>30000);
    const before=await page.locator('#time').inputValue();
    await button('[data-skin=nox]');
    assert.equal(before,await page.locator('#time').inputValue());
    await button('#import');
    await page.locator('#motion').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"keys":[]}')});
    await page.locator('#fileError').waitFor({state:'visible',timeout:2000});
    await page.locator('#motion').setInputFiles(path.resolve('actions/salute.json'));
    await page.locator('#motionFile').waitFor({state:'hidden',timeout:3000});
    assert.equal(await page.locator('[data-clip=custom]').textContent(),'躬身致意');
    await button('#play');await seek(1.1);
    await page.screenshot({path:'tmp/nox.png'});
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:'tmp/mobile.png'});
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);console.log('OK — page, six clips, step/seek, slowdown, audio, materials, overlay, frame download, phone size');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
