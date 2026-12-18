const fs=require('fs')
function load(pages){
const items=pages.flatMap(i=>JSON.parse(fs.readFileSync('r'+i+'.json')).items)
const unique=new Map(items.map(x=>[x.id,x]))
return [...unique.values()].sort((a,b)=>b.stargazers_count-a.stargazers_count).map(x=>({repo:x.full_name,description:x.description||'',stars:x.stargazers_count,tags:x.topics.join(' ')}))
}
const since=new Date(Date.now()-7*86400000).toISOString().slice(0,19)+'Z'
if(!process.argv.includes('--cached')){
 for(let i=1;i<=7;i++){
 const q='topic:windows archived:false fork:false'+(i>5?' pushed:>='+since:'')
 const url='https://api.github.com/search/repositories?'+new URLSearchParams({q,sort:'stars',order:'desc',per_page:'100',page:String(i>5?i-5:i)})
 require('child_process').execFileSync('curl.exe',['-fsS','--retry','3',url,'-o','r'+i+'.json'])
 }
}
const top=load([1,2,3,4,5]),week=load([6,7])
if(top.length!==500||week.length!==200)throw Error('Incomplete GitHub snapshot')
console.log(top.length,week.length,top.slice(0,3).map(x=>x.repo))
fs.writeFileSync('src/github.json',JSON.stringify({date:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),top,week}))
require('./platforms.cjs')
