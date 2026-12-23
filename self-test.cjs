const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch({channel:process.env.TEST_BROWSER || 'msedge'})
 try{
 const p=await b.newPage()
 await p.addInitScript(()=>{window.calls=[];window.chrome.webview={addEventListener:(_,f)=>window.receive=f,removeEventListener:()=>{},postMessage:s=>{window.calls.push(s);if(s==='scan')window.receive({data:{type:'library',state:{},ready:true,working:false,message:''}});if(s==='self-check')window.receive({data:{type:'self',current:'1.00.01',available:'1.00.02',status:'Update available',checking:false}})}}})
 await p.goto(require('url').pathToFileURL(require('path').resolve('dist/index.html')).href)
 await p.getByText('Update & restart').click({timeout:4000})
 await p.getByText('Check for updates').click({timeout:4000})
 assert.deepEqual(await p.evaluate(()=>window.calls),['scan','self-check','self-install','self-check'])
 console.log('Startup, update button and recheck passed')
 }finally{await b.close()}
})()
