import type {Entry} from './catalog'
import winget from './winget.json' with {type:'json'}
import mac from './mac.json' with {type:'json'}
import linux from './linux.json' with {type:'json'}
import publishers from './publishers.json' with {type:'json'}

const windows=new Map(Object.entries(winget).map(([repo,id])=>[repo.toLowerCase(),id]))
const casks=new Map(Object.entries(mac).map(([repo,id])=>[repo.toLowerCase(),id]))
const flatpaks=new Map(Object.entries(linux).map(([repo,id])=>[repo.toLowerCase(),id]))
const byPublisher=new Map(Object.entries(publishers))

export function queryTokens(query:string){
 return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function compact(value:string){
 return value.toLowerCase().replace(/[^a-z0-9]+/g,'')
}

function packageBits(repo:string){
 const key=repo.toLowerCase()
 const bits:string[]=[]
 const win=windows.get(key)
 if(win){
  bits.push(win)
  const publisher=byPublisher.get(win)
  if(publisher)bits.push(publisher)
 }
 const brew=casks.get(key)
 if(brew)bits.push(brew)
 const flatpak=flatpaks.get(key)
 if(flatpak)bits.push(flatpak)
 return bits
}

export function searchText(app:Entry){
 return [app[0],app[1],app[2],app[3],...packageBits(app[1])].join(' ').toLowerCase()
}

export function matchesQuery(app:Entry,query:string){
 const tokens=queryTokens(query)
 if(!tokens.length)return true
 const text=searchText(app)
 return tokens.every(token=>text.includes(token))
}

export function searchScore(app:Entry,query:string){
 const q=query.trim().toLowerCase()
 if(!q)return 0
 const name=app[0].toLowerCase()
 const repo=app[1].toLowerCase()
 if(name===q||repo===q)return 0
 const ids=packageBits(app[1]).map(id=>id.toLowerCase())
 if(ids.includes(q))return 0
 if(name.startsWith(q)||repo.startsWith(q)||repo.endsWith('/'+q)||ids.some(id=>id.startsWith(q)))return 1
 const cq=compact(q)
 if(cq.length>=3){
  const names=[compact(name),compact(repo),...ids.map(compact)]
  if(names.some(value=>value===cq||value.endsWith(cq)))return 1
  if(names.some(value=>value.includes(cq)))return 2
 }
 if(name.includes(q)||repo.includes(q)||ids.some(id=>id.includes(q)))return 2
 return 3
}
