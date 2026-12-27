import {useEffect,useState} from 'react'
import {argus,charts,type Entry} from './catalog'
import picks from './picks.json'
import history from './starHistory.tsv?raw'
import {starURL} from './starQuery'

const dayMs=86400000
const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/dayMs}
// Editorial selections expire at local midnight. Keep familiar tools out of the hero.
const spotlights:Record<string,Entry>={'2026-12-28':argus}
const pool=Object.entries(picks).map(([repo,description])=>{
 const app=charts[0].find(a=>a[1].toLowerCase()===repo.toLowerCase())!
 const entry:Entry=[app[0],repo,app[2],description,app[4],app[5],app[6],app[7],app[8],app[9],app[10]]
 return entry
})
function lineup(day:number,data:string,previous:string[]){
 const counts=new Map(pool.map(a=>[a[1],new Map<number,number>()]))
 let latest=0
 for(const line of data.trim().split('\n')){
  const [repo,date,n]=line.split('\t'),when=Date.parse(date)/dayMs
  if(!counts.has(repo)||!Number.isInteger(when)||when>day||!(+n>0))continue
  counts.get(repo)!.set(when,+n)
  latest=Math.max(latest,when)
 }
 // Replay recent days so a first visit also has a rotation history.
 let last:string[]=[],heroes:string[]=[],order:Entry[]=[]
 for(let d=day-10;d<=day;d++){
  const end=Math.min(latest,d-1)
  const score=(a:Entry)=>{
   const events=counts.get(a[1])!
   const stars=events.get(end)||0
   let baseline=0,peak=0
   for(let i=1;i<=21;i++){
    const value=events.get(end-i)||0
    if(i<=7)baseline+=value/7
    peak=Math.max(peak,value)
   }
   const tie=Math.abs(Math.sin((d+1)*(pool.indexOf(a)+1)))
   return (stars+1)/Math.sqrt(1+baseline)+Math.log1p(stars)+Math.log1p(peak)*.4+tie*(end<d-2?3:.15)
  }
  const excluded=d===day&&previous.length?previous:last
  order=pool.filter(a=>!excluded.includes(a[1])).sort((a,b)=>score(b)-score(a))
  const hero=spotlights[new Date(d*dayMs).toISOString().slice(0,10)]??order.find(a=>!heroes.includes(a[1]))??order[0]
  order=[hero,...order.filter(a=>a!==hero).slice(0,5)]
  last=order.map(a=>a[1])
  heroes=[hero[1],...heroes.slice(0,6)]
 }
 return order
}
function daily(day:number){
 let old:{day:number,ids:string[],data:string}|undefined
 try{old=JSON.parse(localStorage.getItem('gitstore.daily.v3')||'null')}catch{}
 const saved=old?.ids?.map(id=>[argus,...pool].find(a=>a[1]===id))
 if(old?.day===day&&saved?.length===6&&saved.every(Boolean))return saved as Entry[]
 return lineup(day,old?.data||history,old?.day===day-1?old.ids:[])
}
export function useDaily(){
 const [day,setDay]=useState(today)
 const [apps,setApps]=useState(()=>daily(today()))
 useEffect(()=>{
  const tick=()=>setDay(today())
  const timer=setInterval(tick,15000)
  window.addEventListener('focus',tick)
  return ()=>{clearInterval(timer);window.removeEventListener('focus',tick)}
 },[])
 useEffect(()=>{
  const selection=daily(day)
  setApps(selection)
  const key='gitstore.daily.v3'
  try{
   const old=JSON.parse(localStorage.getItem(key)||'null')
   if(old?.day===day)return
   const record={day,ids:selection.map(a=>a[1]),data:old?.data||history}
   localStorage.setItem(key,JSON.stringify(record))
   // Refresh for tomorrow so the current page never jumps during a click.
   fetch(starURL(Object.keys(picks)),{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)})
    .then(r=>r.ok?r.text():'').then(data=>{
     if(data.length<100000&&data.split('\n').length>20&&today()===day)
      localStorage.setItem(key,JSON.stringify({...record,data}))
    }).catch(()=>{})
  }catch{}
 },[day])
 return apps
}
