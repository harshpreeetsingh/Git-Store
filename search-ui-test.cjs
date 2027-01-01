const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1280,height:800}})
  await p.clock.setFixedTime(new Date(require('./docs/app/discovery.json').updated))
  await p.route('**/{discovery,rankings,downloads}.json',route=>route.abort())
  await p.goto(require('url').pathToFileURL(require('path').resolve('dist/index.html')).href)
  await p.locator('.welcome').waitFor()
  assert.match(await p.locator('.welcome').innerText(),/package ID/)
  await p.getByRole('button',{name:'Got it'}).click()
  assert.equal(await p.locator('.welcome').count(),0)
  await p.reload()
  assert.equal(await p.locator('.welcome').count(),0)

  const input=p.locator('header input')
  await input.fill('Microsoft.PowerToys')
  assert.equal(await p.locator('.row').count(),1)
  assert.equal(await p.locator('.row h4').innerText(),'PowerToys')

  await input.fill('power toys')
  assert.equal(await p.locator('.row h4').first().innerText(),'PowerToys')
  assert.equal(await p.getByText(/undefined/).count(),0)

  await input.fill('vs code')
  assert.equal(await p.locator('.row h4').first().innerText(),'Visual Studio Code')

  await input.fill('   ')
  assert.equal(await p.locator('h1').innerText(),'Discover')
  assert.equal(await p.locator('.row').count(),0)

  await input.fill('no-such-app-xyz')
  assert.equal(await p.getByText('No matching apps.').count(),1)
  await p.getByRole('button',{name:'Clear filters'}).click()
  assert.equal(await p.locator('h1').innerText(),'Discover')

  await input.fill('PowerToys')
  await p.locator('nav').getByText('Media',{exact:true}).click()
  assert.equal(await p.locator('.row').count(),0)
  await p.locator('nav').getByText('Utilities',{exact:true}).click()
  assert.equal(await p.locator('.row h4').first().innerText(),'PowerToys')

  await p.getByRole('button',{name:'Linux',exact:true}).click()
  await p.getByRole('button',{name:'Install RustDesk',exact:true}).click()
  assert.match(await p.locator('.installHelp').innerText(),/flatpak remote-add --user --if-not-exists flathub/)
  await p.keyboard.press('Escape')

  await p.getByRole('button',{name:'Mac',exact:true}).click()
  await p.getByRole('button',{name:'Install Ollama',exact:true}).click()
  assert.match(await p.locator('.installHelp').innerText(),/brew.sh/)
  console.log('Search edge cases, first-run note and install help passed')
 }finally{await b.close()}
})()
