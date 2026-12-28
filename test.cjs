const {chromium}=require("playwright"),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:process.env.TEST_BROWSER || "msedge"});try{
let p=await b.newPage()
await p.clock.setFixedTime(new Date(require('./docs/app/discovery.json').updated))
await p.route('**/{discovery,rankings,downloads}.json',route=>route.abort())
await p.goto(require("url").pathToFileURL(require("path").resolve("dist/index.html")).href);
const ids=require('./src/winget.json')
const available=new Set(Object.keys(ids).map(repo=>repo.toLowerCase()))
const starred=require('./src/github.json').top.filter(r=>available.has(r.repo.toLowerCase())).length
const navigate=name=>p.getByRole("button",{name,exact:true}).click()
for(let w of [1280,820,390]){
await p.setViewportSize({width:w,height:800})
assert(await p.locator("aside").isVisible())
for(let [name,count] of [['Libraries & Frameworks',200],['Home',0],['Most Starred',starred],['Weekly',require('./src/downloads.json').weekly.rows.length],['Monthly',require('./src/downloads.json').monthly.rows.length],...['Windows','Mac','Linux','Android','iOS'].map((x,i)=>[x,200])]){
await navigate(name)
assert.equal(await p.locator('.row').count(),count)
assert.equal(await p.getByText(/Ranked by GitHub|Windows desktop only|Partial counts|Open GitStore.exe|through Dec 15/).count(),0)
assert.equal(await p.locator('aside button[aria-label="Installed"],aside button[aria-label="Updates"]').count(),0)
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+w)
if(count)assert.match(await p.locator('.row a').first().getAttribute('href'),/^https:\/\/github.com\//)
}}
await navigate("Home");await p.locator('input').fill("microsoft/PowerToys");assert.equal(await p.locator('.row').count(),1)
for(const shortcut of ['Control+k','Meta+k']){
 await p.locator('input').evaluate(el=>el.blur())
 await p.keyboard.press(shortcut)
 assert(await p.locator('input').evaluate(el=>document.activeElement===el && el.selectionStart===0 && el.selectionEnd===el.value.length))
}
await p.keyboard.press('Escape')
assert.equal(await p.locator('input').inputValue(),'')
assert.equal(await p.locator('.row').count(),0)
await navigate('Libraries & Frameworks')
for(const [label,tag] of [['Libraries','library'],['Frameworks','framework']]){
 await p.getByRole('button',{name:label,exact:true}).click()
 const rows=require('./src/developer.json').rows.filter(r=>r.tags.split(' ').includes(tag))
 assert.equal(await p.locator('.row').count(),rows.length)
 console.log(label,rows.length)
 await p.locator('input').fill(rows[0].repo)
 assert.equal(await p.locator('.row').count(),1)
 await p.locator('input').fill('')
}
for(const name of ['Home','Windows','Mac','Linux','Android','iOS','Most Starred','Weekly']){
await navigate(name)
await p.locator('input').fill('flutter/flutter')
assert.equal(await p.locator('.row').count(),name==='Home'?1:0)
}
const counts=require('./docs/app/rankings.json').counts
const lists=require('./src/platform-apps.json').map(rows=>rows.slice().sort((a,b)=>(counts[b.repo.toLowerCase()]??-1)-(counts[a.repo.toLowerCase()]??-1)))
for(const [idx,os] of ['Windows','Mac','Linux','Android','iOS'].entries()){
 await navigate(os)
 const links = await p.locator('.row a:first-of-type').evaluateAll(
   els => els.map(el => new URL(el.href).pathname.slice(1).toLowerCase())
 )
 assert.deepEqual(links, lists[idx].map(r => r.repo.toLowerCase()), os)
 const packages=os==='Mac'?require('./src/mac.json'):os==='Linux'?require('./src/linux.json'):os==='Windows'?ids:{}
 const supported=new Set(Object.keys(packages).map(k=>k.toLowerCase()))
 assert.deepEqual(await p.locator('.row').evaluateAll(rows=>rows.map(row=>row.querySelector('.install')?'Install':row.querySelector('.action')?.title)),lists[idx].map(r=>supported.has(r.repo.toLowerCase())?'Install':r.url))
}
await navigate('Home')
await navigate('Most Starred')
const directCount=await p.locator('.row .install[aria-label]').count()
await p.getByRole('button',{name:'Install Argus',exact:true}).first().click()
assert.match(await p.locator('.installHelp code').innerText(),/Ray-lea.Argus/)
assert.match(await p.locator('.origin').innerText(),/Argus contributors/)
await p.keyboard.press('Escape')
assert(directCount>=180)
for(const repo of ['fujiapple852/trippy','gaozhangmin/boxplayer','NickvisionApps/Parabolic']){
 assert.equal(await p.locator('.row').filter({hasText:repo}).locator('.install').count(),1)
}
await p.getByRole('button',{name:'All repositories'}).click()
assert.equal(await p.getByText('Install options').count(),0)
assert.equal(await p.locator('.row .mark img').count(),500)
await p.getByRole('button',{name:'Direct install only'}).click()
assert.equal(await p.locator('.row').count(),directCount)
for(const period of ['weekly','monthly']){
 await navigate(period[0].toUpperCase()+period.slice(1))
 assert.equal(await p.locator('.row .install').count(),200)
 const rows=await p.locator('.row .name p').allTextContents()
 assert.deepEqual(rows.map(text=>Number(text.match(/([0-9,]+) downloads/)[1].replaceAll(',',''))),require('./src/downloads.json')[period].rows.map(r=>r[1]))
}
await navigate('Linux')
await p.getByRole('button',{name:'Install RustDesk',exact:true}).click()
assert.match(await p.locator('.installHelp code').innerText(),/flatpak install --user flathub com.rustdesk.RustDesk/)
await p.keyboard.press('Escape')
await navigate('Mac')
await p.getByRole('button',{name:'Install Ollama',exact:true}).click()
assert.match(await p.locator('.installHelp code').innerText(),/brew install --cask ollama-app/)
await p.keyboard.press('Escape')
await navigate('Home')
const daily=await p.locator('.hero .repoLink[title],.mention .repoLink[title]').evaluateAll(links=>links.map(x=>x.title))
assert.equal(new Set(daily).size,6)
assert.equal(await p.locator('.mention .maker').count(),5)
assert.equal(await p.getByText(/Weekly chart/).count(),0)
assert.equal(await p.locator('.mention em').count(),0)
assert.equal(await p.locator('.mention .appActions').count(),5)
await p.locator('.heroName').click()
assert.equal(await p.locator('.panel a').first().getAttribute('href'),daily[0])
await p.keyboard.press('Escape')
await p.locator('dialog:not(.drawer):not(.account)').waitFor({state:'hidden'})
await p.getByRole('button',{name:'Use light theme'}).click()
await p.reload()
assert(await p.getByRole('button',{name:'Use dark theme'}).isVisible())
await p.locator('nav').getByText('Utilities').click()
await p.locator('input').fill('microsoft/PowerToys')
assert.equal(await p.locator('nav [aria-pressed=true]').innerText(),'Utilities')
assert.equal(await p.locator('.row').count(),1)
console.log('Passed')
}finally{await b.close()}})()