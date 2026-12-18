const fs=require('fs')
const repos=new Map()
for(const topic of ['library','framework']) for(const page of [1,2]){
 const file=topic+page+'.json'
 if(!process.argv.includes('--cached'))require('child_process').execFileSync('curl.exe',['-fsS','--retry','3','https://api.github.com/search/repositories?q=topic:'+topic+'+archived:false+fork:false&sort=stars&order=desc&per_page=100&page='+page,'-o',file])
 const result=JSON.parse(fs.readFileSync(file))
 if(result.incomplete_results||result.items.length!==100)throw Error(file)
 for(const r of result.items){
 if(!r.topics.includes(topic))throw Error(r.full_name)
 repos.set(r.id,{repo:r.full_name,stars:r.stargazers_count,tags:r.topics.join(' '),description:r.description||''})
 }
}
const rows=[...repos.values()].sort((a,b)=>b.stars-a.stars).slice(0,200)
if(rows.length!==200)throw Error('Incomplete ranking')
fs.writeFileSync('src/developer.json',JSON.stringify({date:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),rows}))
