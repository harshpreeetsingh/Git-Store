const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome'})
 try{
  const page=await browser.newPage()
  const origin='http://127.0.0.1:1420/'
  const choices={github:'GitHub',google:'Google',azure:'Microsoft'}
  let enabled={github:true}
  const requests=[]
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if(url.origin===new URL(origin).origin)return route.continue()
   if(url.hostname.endsWith('.supabase.co')){
    if(url.pathname==='/auth/v1/settings')return route.fulfill({json:{external:enabled}})
    if(url.pathname==='/auth/v1/authorize'){
     requests.push(url.searchParams)
     return route.fulfill({contentType:'text/html',body:'Redirect intercepted'})
    }
   }
   return route.abort()
  })
  for(const [id,name] of Object.entries(choices)){
   await page.goto(origin)
   await page.getByRole('button',{name:'Sign in',exact:true}).click()
   const dialog=page.getByRole('dialog')
   await dialog.getByText('Continue with '+name).waitFor({timeout:5000})
   assert.equal(await dialog.getByText(/^Continue with/).count(),Object.keys(enabled).length)
   await dialog.getByText('Continue with '+name).click()
   await page.getByText('Redirect intercepted').waitFor({timeout:5000})
   const params=requests.pop()
   assert.equal(params.get('provider'),id)
   assert.equal(params.get('redirect_to'),origin)
   assert.equal(params.get('code_challenge_method'),'s256')
   if(id==='azure')assert.equal(params.get('scopes'),'email')
   enabled={github:true,google:true,azure:true}
   console.log(name,'simulated redirect passed')
  }
 }finally{await browser.close()}
})()
