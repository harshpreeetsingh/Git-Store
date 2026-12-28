const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:process.env.TEST_BROWSER||'msedge'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 await p.goto(require('url').pathToFileURL(require('path').resolve('dist/index.html')).href)
 await p.locator('h1').waitFor()
 assert.equal(await p.locator('.accountBtn').count(),0)
 console.log('Offline build hides unavailable sign-in')
 }finally{await b.close()}
})()
