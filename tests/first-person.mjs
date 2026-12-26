import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror', e=>errors.push(e.message))
  page.on('console', e=>{if(e.type()==='error') errors.push(e.text())})
  await page.addInitScript(()=>{
    // Keep an exact check on the actual perspective camera. Comparing
    // composited screenshots bit for bit also catches GPU colour dithering.
    const gl=WebGL2RenderingContext.prototype, names=new WeakMap()
    const {getUniformLocation,uniformMatrix4fv}=gl
    gl.getUniformLocation=function(program,key){
      const location=getUniformLocation.call(this,program,key)
      if(location)names.set(location,key)
      return location
    }
    let perspective=false
    window.lens={}
    gl.uniformMatrix4fv=function(location,transpose,value){
      if(this.canvas.id==='world'){
        const key=names.get(location)
        if(key==='projectionMatrix')perspective=value[11]===-1
        if(perspective && (key==='viewMatrix'||key==='projectionMatrix'))window.lens[key]=Array.from(value)
      }
      return uniformMatrix4fv.apply(this,arguments)
    }
    let tick, time=0
    performance.now=()=>time
    requestAnimationFrame=f=>{ tick=f; return 0 }
    window.advance=n=>{for(let i=0;i<n;i++)tick(time+=50)}
  })
  const advance=n=>page.evaluate(n=>window.advance(n),n)
  const capture=()=>page.locator('#world').screenshot()
  for (const [mode,width,height] of [['watch&seed=78',1280,788],['chase',390,844]]){
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion:width<500?'reduce':'no-preference'})
    await page.goto(new URL('../Genesis.html?launch='+mode+'&intro=off',import.meta.url).href)
    await advance(26)
    const start=await capture()
    await page.keyboard.press('v')
    await advance(24)
    assert.ok(await page.locator('#fpvHint').isVisible())
    const eye=await capture()
    assert.ok(!eye.equals(start))
    await advance(8)
    assert.ok(!eye.equals(await capture()))
    await page.locator('#pause').evaluate(button=>button.click())
    await advance(26)
    const paused=await capture()
    const camera=await page.evaluate(()=>window.lens)
    for(const key of ['viewMatrix','projectionMatrix']){
      assert.equal(camera[key]?.length,16)
      assert.ok(camera[key].every(Number.isFinite))
    }
    await advance(12)
    assert.deepEqual(await page.evaluate(()=>window.lens),camera,'the paused camera stays still')
    await page.keyboard.press('Escape')
    await advance(26)
    assert.ok(await page.locator('#fpvHint').isHidden())
    assert.ok(!paused.equals(await capture()))
    console.log(mode, 'first person, motion, pause and exit passed')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
