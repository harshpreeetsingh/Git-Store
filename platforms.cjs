const fs=require('fs')
const data=require('./src/github.json')
for(const topic of ['macos','linux','android','ios']){
 const rows=[1,2].flatMap(page=>{
 const file=topic+page+'.json'
 if(!process.argv.includes('--cached'))require('child_process').execFileSync('curl.exe',['-fsS','--retry','3','https://api.github.com/search/repositories?q=topic:'+topic+'+archived:false+fork:false&sort=stars&order=desc&per_page=100&page='+page,'-o',file])
 return JSON.parse(fs.readFileSync(file)).items
 })
 if(new Set(rows.map(r=>r.id)).size!==200||rows.some(r=>!r.topics.includes(topic)))throw Error(topic)
 data[topic]=rows.sort((a,b)=>b.stargazers_count-a.stargazers_count).map(r=>({repo:r.full_name,stars:r.stargazers_count,tags:r.topics.join(' '),description:r.description||''}))
 console.log(topic,rows.length,rows[0].full_name)
}
data.platformDate=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})
fs.writeFileSync('src/github.json',JSON.stringify(data))
