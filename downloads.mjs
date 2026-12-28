import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const save=(file,obj)=>fs.writeFileSync(file,JSON.stringify(obj)+'\n')
const ms=86400000
function snapshot(releases){
 const assets={}
 for(const release of releases){
  if(release.draft)continue
  for(const a of release.assets){
   if(a.state!=='uploaded'||/portable|uninstall|symbols|debug|bootstrapper/i.test(a.name))continue
   if(!/\.(msi|msix|msixbundle|appx|appxbundle)$/i.test(a.name)&&!(/\.exe$/i.test(a.name)&&/setup|install|nsis/i.test(a.name)))continue
   assets[a.id]=[Date.parse(a.created_at),a.download_count]
  }
 }
 return assets
}
function rank(now,days,baseline){
 const cutoff=now.time-days*ms
 const rows=[]
 for(const [repo,assets] of Object.entries(now.apps)){
  let total=0
  for(const [id,[created,count]] of Object.entries(assets)){
   const prior=baseline?.apps[repo]?.[id]?.[1]
   if(prior!=null)total+=Math.max(0,count-prior)
   else if(created>=cutoff&&created<=now.time)total+=count
  }
  if(total>0)rows.push([repo,total])
 }
 return {partial:!baseline||Object.keys(now.apps).some(k=>!baseline.apps[k]),rows:rows.sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,200)}
}
if(process.argv.includes('--test')){
 const now={time:50*ms,apps:{a:{1:[0,120],2:[48*ms,30],3:[25*ms,90]},b:{4:[49*ms,60]}}}
 assert.deepEqual(rank(now,7,{apps:{a:{1:[0,70],3:[25*ms,90]},b:{}}}).rows,[['a',80],['b',60]])
 assert.deepEqual(rank(now,7).rows,[['b',60],['a',30]])
 assert.deepEqual(rank(now,30).rows,[['a',120],['b',60]])
 assert.deepEqual(Object.keys(snapshot([{assets:['setup.exe','portable-setup.exe','file.zip','win.msi','tool.exe'].map((name,id)=>({id,name,state:'uploaded'}))}])),['0','3'])
 console.log('Download chart tests passed')
 process.exit()
}
const repos=read('src/tracked.json')
const seed=process.argv[2]?read(process.argv[2]):null
const apps={}
for(const repo of repos){
 if(seed){if(seed.apps[repo])apps[repo]=seed.apps[repo];continue}
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error('Invalid repository')
 for(let attempt=1;attempt<=3;attempt++){
  try{
   const response=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=15',{headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN},redirect:'manual',signal:AbortSignal.timeout(18000)})
   if([301,302,404,410,451].includes(response.status))break
   if(!response.ok)throw Error(repo+' '+response.status)
   apps[repo]=snapshot(await response.json())
   break
  }catch(error){
   if(attempt===3){console.warn(repo,'could not be refreshed');break}
   await new Promise(resolve=>setTimeout(resolve,attempt*1500))
  }
 }
}
if(!seed&&Object.keys(apps).length<repos.length*.9)throw Error('Incomplete snapshot')
const time=seed?.time??Date.now(),date=t=>new Date(t).toISOString().slice(0,10)
const file=t=>'download-history/'+date(t)+'.json'
const now={time,apps}
const chart=days=>{
 const f=file(time-days*ms)
 const baseline=fs.existsSync(f)?read(f):undefined
 const result=rank(now,days,baseline)
 result.partial ||= Object.keys(apps).length<repos.length
 return result
}
const data={date:date(time),sample:Object.keys(apps).length,weekly:chart(7),monthly:chart(30)}
if(!seed&&fs.existsSync(file(time))&&read(file(time)).time>time)throw Error('Newer snapshot exists')
save(file(time),now)
save('src/downloads.json',data)
for(const name of fs.readdirSync('download-history'))if(/^\d{4}-\d\d-\d\d\.json$/.test(name)&&name.slice(0,10)<date(time-31*ms))fs.unlinkSync('download-history/'+name)
console.log(data.sample,data.weekly.rows.length,data.monthly.rows.length)
