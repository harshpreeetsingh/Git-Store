const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
const ranks=new Map()
for(let l of read('ranks.tsv').split('\n')){
let [repo,n]=l.trim().split('\t');if(n)ranks.set(repo.toLowerCase(),Math.max(+n,ranks.get(repo.toLowerCase())||0))
}
const charts=[[],[],[],[],[]],dev=new Set(require('./src/developer.json').rows.map(x=>x.repo.toLowerCase()))
function add(i,repo,name,desc,url){
 repo=repo?.match(/^(?:https?:\/\/github.com\/)?([\w.-]+\/[\w.-]+)/i)?.[1]?.replace(/\.git$/,'')
 if(!repo||!name||dev.has(repo.toLowerCase())||!ranks.has(repo.toLowerCase()))return
 name=name.replace(/\.app$/i,'').trim()
 if(/\b(sdk|framework|libraries|plugin|toolchain|driver pack|screensaver|command.line interface|demo app|font pack|icon pack|sample app|debug build|nightly|canary)\b/i.test(name+' '+(desc||'').slice(0,85)))return
 charts[i].push({repo,name,description:(desc||name).slice(0,180),url,events:ranks.get(repo.toLowerCase())})
}
const folder='Extras-master/bucket/'
for(let file of fs.readdirSync(folder)){
 let x;try{x=JSON.parse(read(folder+file))}catch{continue}
 let p=x.architecture?.['64bit']||x,shortcut=(p.shortcuts||x.shortcuts)?.find(y=>/\.exe$/i.test(y[0]))
 if(!shortcut||!(x.hash||p.hash))continue
 let link=[p.url||x.url].flat().find(u=>/^https:\/\/github.com\/[^/]+\/[^/]+\/releases\/download\//i.test(u))
 if(link)add(0,link,shortcut[1].split(/[\\/]/).pop(),x.description,'https://github.com/ScoopInstaller/Extras/blob/master/bucket/'+file)
}
for(let c of require('./casks.json'))if(!c.deprecated&&!c.disabled&&c.artifacts.some(x=>x.app)&&c.url.startsWith('https://github.com/'))add(1,c.url,c.name[0],c.desc,'https://formulae.brew.sh/cask/'+c.token)
for(let x of require('./imageapps.json').items){
 let r=x.links?.find(l=>l.type==='GitHub')?.url,u=x.links?.find(l=>l.type==='Download')?.url
 if(r&&u?.toLowerCase().startsWith('https://github.com/'+r.toLowerCase()+'/releases'))add(2,r,x.name,x.description,'https://github.com/'+r+'/releases')
}
let fd=require('./index-v1.json')
for(let x of fd.apps){
 let l=x.localized?.['en-US']
 if(fd.packages[x.packageName]?.length&&x.sourceCode?.startsWith('https://github.com/'))add(3,x.sourceCode,l?.name||x.name,l?.summary||x.summary,'https://f-droid.org/packages/'+x.packageName+'/')
}
let apple=new Map(fs.readdirSync('.').filter(x=>/^apple\d+.json$/.test(x)).flatMap(x=>require('./'+x).results).filter(x=>x.supportedDevices?.some(d=>d.startsWith('iPhone'))).map(x=>[x.trackId,x]))
for(let x of require('./iosapps.json').projects){
 let a=apple.get(+x.itunes?.match(/id(\d+)/)?.[1])
 if(a&&x.source.startsWith('https://github.com/'))add(4,x.source,a.trackName,x.description,'https://apps.apple.com/us/app/id'+a.trackId)
}
for(let [i,rows] of charts.entries()){
 let seen=new Set()
 charts[i]=rows.sort((a,b)=>b.events-a.events).filter(x=>{
 let keys=[x.repo.toLowerCase(),x.name.toLowerCase(),x.url]
 if(keys.some(k=>seen.has(k)))return false
 keys.forEach(k=>seen.add(k));return true})
 console.log(i,charts[i].length,charts[i][199]?.events,charts[i].slice(0,5).map(x=>x.name))
}
fs.writeFileSync('candidates.json',JSON.stringify(charts))
