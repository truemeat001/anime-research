const assert=require('node:assert/strict'),{chromium}=require('playwright');
const path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 fs.mkdirSync('tmp',{recursive:true});
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:870},reducedMotion:'reduce',acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('output/FLUX-quarter.html')).href);
  const click=id=>page.locator('#'+id).click(),time=async()=>Number(await page.locator('#time').inputValue());
  await page.waitForSelector('#loading',{state:'hidden',timeout:8000});
  await click('cue2');assert(Math.abs(await time()-3.6)<.002);
  await page.locator('#time').evaluate(el=>{el.value=4.28;el.dispatchEvent(new Event('input'))});
  await page.screenshot({path:'tmp/quarter-ui.png'});
  await click('bones');await click('studio');await click('next');assert(Math.abs(await time()-4.30)<.001);
  await page.keyboard.press('ArrowLeft');assert(Math.abs(await time()-257/60)<.001);
  await page.screenshot({path:'tmp/quarter-rig.png'});
  await click('showAtlas');assert(await page.isVisible('dialog'));await click('close');
  const pending=page.waitForEvent('download',{timeout:6000});
  await click('export');const download=await pending;await download.saveAs('tmp/quarter-frame.png');
  assert(fs.statSync('tmp/quarter-frame.png').size>20000);
  await page.selectOption('#rate','0.5');await click('sound');await click('play');
  await page.waitForFunction(()=>document.getElementById('track').currentTime>4.31,null,{timeout:5000});
  assert(await time()>4.28);await click('play');
  for(const n of [0,1,3,4]){await click('cue'+n);assert.equal(await page.getAttribute('#cue'+n,'aria-current'),'true')}
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);console.log('OK: offline playback, sound, seek, step, slow motion, rig, artwork, frame export and narrow viewport');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
