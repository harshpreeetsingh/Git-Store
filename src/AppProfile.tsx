import {useState} from 'react'
import type {Entry} from './catalog'
import {pictures,type Plan} from './installs'
import {logo} from './logos'
import {ExternalLink,Package,ChevronRight,ChevronLeft} from 'lucide-react'
import brand from '../src-tauri/icons/icon.png?inline'

export function AppIcon({app}:{app:Entry}){
 const local=logo(app[1])
 const media=pictures(app)?.icon
 const owner=app[1].split('/')[0]
 const avatar='https://avatars.githubusercontent.com/'+encodeURIComponent(owner)+'?s=128'
 const sources=[local,media,avatar,brand].filter(Boolean) as string[]
 const [index,setIndex]=useState(0)
 const src=sources[index]
 return <img key={src} src={src} alt="" loading="lazy" referrerPolicy="no-referrer" title={src===avatar?owner+' · GitHub avatar':app[0]} onError={()=>setIndex(Math.min(index+1,sources.length-1))}/>
}

export function AppProfile({app,plan}:{app:Entry,plan?:Plan}){
 const data=pictures(app)
 const shots=data?.images||[]
 const [photo,select]=useState(0)
 const [failed,fail]=useState(false)
 const change=(step:number)=>{select((photo+step+shots.length)%shots.length);fail(false)}
 return <>
 <div className="appLead"><div className="mark"><AppIcon app={app}/></div><div><h2 id="app-name">{app[0]}</h2>
 <a href={'https://github.com/'+app[1]} target="_blank" rel="noreferrer">{app[1]} <ExternalLink size={13}/></a></div></div>
 <p>{app[3]}</p>
 {plan&&<div className="origin">
 <div><Package size={16}/> {plan.source} · {plan.os}</div>
 <code>{plan.id}</code>
 {plan.publisher&&<div>Listed publisher · {plan.publisher}</div>}
 {plan.url&&<a href={plan.url} target="_blank" rel="noreferrer">View package <ExternalLink size={13}/></a>}
 </div>}
 {shots.length>0&&<section className="gallery" aria-label="App screenshots">
 {!failed?<img key={photo} src={shots[photo]} referrerPolicy="no-referrer" alt={app[0]+' screenshot '+(photo+1)} onError={()=>fail(true)}/>:<p>Screenshot unavailable</p>}
 <div><span>{shots[photo].includes('dl.flathub.org')?'Linux · Flathub':'Android · F-Droid'}</span>
 {shots.length>1&&<><button aria-label="Previous screenshot" onClick={()=>change(-1)}><ChevronLeft size={17}/></button>{photo+1} / {shots.length}<button aria-label="Next screenshot" onClick={()=>change(1)}><ChevronRight size={17}/></button></>}</div></section>}
 </>
}
