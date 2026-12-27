import {chromium} from 'playwright'
import ts from 'typescript'
import fs from 'node:fs'
const browser=await chromium.launch(process.env.TEST_BROWSER?{channel:process.env.TEST_BROWSER}:{})
try{
 const page=await browser.newPage()
 await page.route('**/*',route=>route.abort())
 await page.addScriptTag({content:ts.transpile(fs.readFileSync('src/parseTrending.ts','utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}).replace('export function','function')})
 const data={date:new Date().toISOString(),charts:{}}
 for(const period of ['daily','weekly','monthly'])for(const section of ['','/developers','/developers+sponsor']){
  const key='/trending'+section.split('+')[0]+'?since='+period+(section.includes('+')?'&sponsorable=1':'')
  const response=await fetch('https://github.com'+key)
  const {rows,languages}=await page.evaluate(html=>parseTrending(html),await response.text())
  console.log(key,rows.length,languages.length)
  if(!response.ok||!rows.length||!languages.length)throw Error(key)
  data.languages=languages
  data.charts[key]=rows
 }
 fs.writeFileSync('src/trending.json',JSON.stringify(data))
}finally{await browser.close()}
