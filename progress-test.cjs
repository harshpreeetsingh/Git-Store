const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:process.env.TEST_BROWSER || 'msedge'});try{
 const p=await b.newPage()
 await p.addInitScript(()=>{window.chrome.webview={addEventListener:(_,fn)=>window.notify=fn,postMessage:()=>{},removeEventListener:()=>{}}})
 await p.goto(require('url').pathToFileURL(require('path').resolve('dist/index.html')).href)
 for(const percent of [null,25,75,100]){
 await p.evaluate(percent=>window.notify({data:{type:'library',state:{},working:true,ready:true,message:'Updating Microsoft.PowerToys (2/3)',stage:'Downloading…',percent}}),percent)
 const el=p.locator('progress')
 assert.equal(await el.getAttribute('value'),percent===null?null:String(percent))
 assert(await el.isVisible())
 }
 await p.evaluate(()=>window.notify({data:{type:'library',state:{},working:false,ready:true,message:'Updated 3 of 3.'}}))
 assert.equal(await p.locator('progress').count(),0)
 console.log('Update progress and completion passed')
 }finally{await b.close()}
})()
