import {useEffect,useState} from 'react'
import {Box} from 'lucide-react'
import type {Entry} from './catalog'
import snapshot from '../docs/app/discovery.json'
import {selectDaily} from './selection'

export function useDaily(){
 const [now,setNow]=useState(Date.now)
 const [data,setData]=useState(snapshot)
 useEffect(()=>{
  let active=true, last=0
  function refresh(){
   const time=Date.now()
   setNow(time)
   if(time-last<3600000)return
   last=time
   fetch('https://raw.githubusercontent.com/harshpreeetsingh/Git-Store/main/docs/app/discovery.json',{
    credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)
   }).then(r=>r.ok?r.json():null).then(feed=>{
    if(active&&Array.isArray(feed?.apps)&&feed.apps.length<=100&&selectDaily(feed.apps,time).length)
     setData(old=>Date.parse(feed.updated)>Date.parse(old.updated)?feed:old)
   }).catch(()=>{})
  }
  refresh()
  const timer=setInterval(refresh,60000)
  window.addEventListener('focus',refresh)
  return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh)}
 },[])
 return selectDaily(data.apps,now).map((r):Entry=>[r.repo.split('/')[1],r.repo,'New release',r.description,Box,'#4493f8','Latest',undefined,r.stars])
}
