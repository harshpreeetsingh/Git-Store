import {useEffect,useState} from 'react'
import bundled from './downloads.json'
import {argus,charts,apps,top,weekly,type Entry} from './catalog'
const catalog=new Map([...weekly,...top,...apps,...charts[0],argus].map(a=>[a[1].toLowerCase(),a]))
function entries(chart:typeof bundled.weekly){
 return chart.rows.flatMap(([repo,n])=>{
  const app=catalog.get(String(repo).toLowerCase())
  if(!app||typeof n!=='number'||!Number.isSafeInteger(n)||n<=0)return []
  return [app]
 }).slice(0,200)
}
export function useDownloads(month:boolean){
 const [data,setData]=useState(bundled)
 useEffect(()=>{
  async function refresh(){
   try{
    const response=await fetch('https://raw.githubusercontent.com/harshpreeetsingh/Git-Store/main/src/downloads.json',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
    if(!response.ok)return
    const d=await response.json()
    if(!/^\d{4}-\d\d-\d\d$/.test(d.date)||!Number.isInteger(d.sample)||d.sample<Math.min(200,bundled.sample))return
    for(const chart of [d.weekly,d.monthly]){
     if(!Array.isArray(chart.rows)||chart.rows.length>200||!entries(chart).length||typeof chart.partial!=='boolean')return
     if(!chart.rows.every((pair:unknown)=>Array.isArray(pair)&&typeof pair[0]==='string'&&Number.isSafeInteger(pair[1])&&pair[1]>0))return
     if(new Set(chart.rows.map((pair:[string,number])=>pair[0].toLowerCase())).size!==chart.rows.length)return
     if(chart.rows.some((pair:[string,number],i:number)=>i>0&&pair[1]>chart.rows[i-1][1]))return
    }
    setData(old=>old.date<d.date?d:old)
   }catch{}
  }
  refresh()
  const timer=setInterval(refresh,6*3600000)
  return ()=>clearInterval(timer)
 },[])
 const chart=month?data.monthly:data.weekly
 const totals=new Map(chart.rows.map(([repo,n])=>[String(repo).toLowerCase(),Number(n)]))
 return {rows:entries(chart),date:data.date,sample:data.sample,partial:chart.partial,count:(a:Entry)=>totals.get(a[1].toLowerCase())?.toLocaleString('en-US')}
}
