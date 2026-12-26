import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
try {
  const page=await browser.newPage({hasTouch:true})
  const client=await page.context().newCDPSession(page)
  async function gesture(dx,dy,angle,scale,x=170,y=392) {
    for(let i=0;i<=6;i++){
      const t=i/6,r=62*(1+(scale-1)*t)
      const touchPoints=[-1,1].map((side,id)=>({
        x:x+t*dx+side*r*Math.cos(t*angle),y:y+t*dy+side*r*Math.sin(t*angle),id:id+1,
      }))
      await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints})
      await advance(1)
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await advance(18)
    assert.ok(await page.locator('#follow').isVisible(),'gesture keeps tracking')
    return page.evaluate(()=>window.lens)
  }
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
    if (width<500) {
      assert.ok(await page.locator('#tools [data-a=cinema]').evaluate(button=>{
        const {x,y,width,height}=button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(x+width/2,y+height/2))
      }),'first-person hint leaves cinema accessible')
      const looked=await gesture(20,-34,.22,1.36)
      assert.ok(looked.projectionMatrix[5]>camera.projectionMatrix[5],'pinch narrows the lens')
      assert.notDeepEqual(looked.viewMatrix,camera.viewMatrix)
    }
    await page.keyboard.press('Escape')
    await advance(26)
    assert.ok(await page.locator('#fpvHint').isHidden())
    assert.ok(!paused.equals(await capture()))
    if(width<500){
      // A fingertip can land on the moving prey label. It must take
      // part in the gesture without selecting the ibex or panning.
      const label=page.locator('#preyTag')
      await label.evaluate(b=>{
        window.taps=0
        b.addEventListener('click',()=>window.taps++)
      })
      const box=await label.boundingBox()
      const cx=box.x+box.width/2, cy=box.y+box.height/2
      await gesture(0,23,0,1,cx+(cx>180?-62:62),cy)
      assert.equal(await page.evaluate(()=>window.taps),0)
      const orbit=await page.evaluate(()=>window.lens)
      const tilt=await gesture(0,75,0,1)
      assert.ok(tilt.viewMatrix[6]-orbit.viewMatrix[6]>.1,'vertical drag tilts')
      const turn=await gesture(0,0,.54,1)
      assert.ok(Math.abs(turn.viewMatrix[6]-tilt.viewMatrix[6])<.01,'twist holds elevation')
      assert.ok(Math.hypot(turn.viewMatrix[2]-tilt.viewMatrix[2],turn.viewMatrix[10]-tilt.viewMatrix[10])>.15)
      const slide=await gesture(56,0,0,1)
      assert.ok(Math.hypot(turn.viewMatrix[2]-slide.viewMatrix[2],turn.viewMatrix[10]-slide.viewMatrix[10])>.12)
      await label.tap({timeout:4000})
      assert.equal(await page.evaluate(()=>window.taps),1,'a single tap still selects the prey')
      console.log('Touch orbit, tilt, pinch, stable selection and cinema hit target passed')
    }
    console.log(mode, 'first person, motion, pause and exit passed')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
