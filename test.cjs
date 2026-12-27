const {chromium}=require("playwright"),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:process.env.TEST_BROWSER || "msedge"});try{
let p=await b.newPage();await p.goto(require("url").pathToFileURL(require("path").resolve("dist/index.html")).href);
for(let w of [1280,820,390]){
await p.setViewportSize({width:w,height:800})
for(let [name,count] of [['Top 200 Libraries & Frameworks',200],['Home',5],['Top 500',500],['Top 200 Weekly',200],...['Windows','Mac','Linux','Android','iOS'].map((x,i)=>['Top 200 '+x,200])]){
await p.getByRole('button',{name,exact:true}).click()
assert.equal(await p.locator('.row').count(),count)
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+w)
assert.match(await p.locator('.row a').first().getAttribute('href'),/^https:\/\/github.com\//)
}}
await p.getByRole("button",{name:"Home",exact:true}).click();await p.locator('input').fill("microsoft/PowerToys");assert.equal(await p.locator('.row').count(),1)
for(const shortcut of ['Control+k','Meta+k']){
 await p.locator('input').evaluate(el=>el.blur())
 await p.keyboard.press(shortcut)
 assert(await p.locator('input').evaluate(el=>document.activeElement===el && el.selectionStart===0 && el.selectionEnd===el.value.length))
}
await p.keyboard.press('Escape')
assert.equal(await p.locator('input').inputValue(),'')
assert.equal(await p.locator('.row').count(),5)
await p.getByText('Top 200 Libraries & Frameworks',{exact:true}).first().click()
for(const [label,tag] of [['Libraries','library'],['Frameworks','framework']]){
 await p.getByRole('button',{name:label,exact:true}).click()
 const rows=require('./src/developer.json').rows.filter(r=>r.tags.split(' ').includes(tag))
 assert.equal(await p.locator('.row').count(),rows.length)
 console.log(label,rows.length)
 await p.locator('input').fill(rows[0].repo)
 assert.equal(await p.locator('.row').count(),1)
 await p.locator('input').fill('')
}
for(const name of ['Home','Top 200 Windows','Top 200 Mac','Top 200 Linux','Top 200 Android','Top 200 iOS','Top 500','Top 200 Weekly']){
await p.getByRole('button',{name,exact:true}).click()
await p.locator('input').fill('flutter/flutter')
assert.equal(await p.locator('.row').count(),['Top 500','Top 200 Weekly'].includes(name)?1:0)
}
const lists=require('./src/platform-apps.json')
for(const [idx,os] of ['Windows','Mac','Linux','Android','iOS'].entries()){
 await p.getByRole('button',{name:'Top 200 '+os,exact:true}).click()
 const links = await p.locator('.row a:first-of-type').evaluateAll(
   els => els.map(el => new URL(el.href).pathname.slice(1).toLowerCase())
 )
 assert.deepEqual(links, lists[idx].map(r => r.repo.toLowerCase()), os)
 assert.deepEqual(await p.locator('.row .action').evaluateAll(els=>els.map(el=>el.title)),lists[idx].map(r=>r.url))
}
await p.getByRole('button',{name:'Home',exact:true}).click()
await p.getByRole('button',{name:'Next featured app'}).click()
assert.equal(await p.locator('.feature h2').innerText(),'Visual Studio Code')
await p.getByText('View details').click()
assert.equal(await p.locator('dialog a').getAttribute('href'),'https://github.com/microsoft/vscode')
await p.keyboard.press('Escape')
await p.locator('dialog').waitFor({state:'hidden'})
await p.getByRole('button',{name:'Use light theme'}).click()
await p.reload()
assert(await p.getByRole('button',{name:'Use dark theme'}).isVisible())
await p.locator('nav').getByText('Utilities').click()
await p.locator('input').fill('PowerToys')
assert.equal(await p.locator('nav [aria-pressed=true]').innerText(),'Utilities')
assert.equal(await p.locator('.row').count(),1)
console.log('Passed')
}finally{await b.close()}})()