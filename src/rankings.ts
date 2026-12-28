import {useEffect,useState} from 'react'
import type {Entry} from './catalog'
import bundled from '../docs/app/rankings.json'

type Feed={updated:string,counts:Record<string,number>}
export function useRankings(){
 const [data,setData]=useState<Feed>(bundled)
 useEffect(()=>{
  async function refresh(){
   try{
    const res=await fetch('https://raw.githubusercontent.com/harshpreeetsingh/Git-Store/main/docs/app/rankings.json',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
    if(!res.ok)return
    const feed:Feed=await res.json()
    const counts=Object.values(feed.counts)
    if(counts.length<0.95*Object.keys(bundled.counts).length||counts.some(n=>!Number.isSafeInteger(n)||n<0))return
    setData(old=>Date.parse(feed.updated)>Date.parse(old.updated)?feed:old)
   }catch{}
  }
  refresh()
  const timer=setInterval(refresh,3600000)
  return ()=>clearInterval(timer)
 },[])
 return (list:readonly Entry[])=>list.map((row):Entry=>{
  const item=[...row] as [...Entry]
  item[8]=data.counts[row[1].toLowerCase()]
  return item
 }).sort((a,b)=>(b[8]??-1)-(a[8]??-1))
}
