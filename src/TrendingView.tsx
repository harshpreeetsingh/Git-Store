import {useEffect,useState,type ReactNode} from 'react'
import {BookMarked,ChevronDown,Flame,GitFork,Star,Heart} from 'lucide-react'
import snapshot from './trending.json'
import {parseTrending} from './parseTrending'
import './trending.css'

type Row=ReturnType<typeof parseTrending>['rows'][number]
type Shelf={repos:Row[],devs:Row[],lists:{name:string,ids:string[]}[]}
const storage='gitstore.trending.v1'
const charts:Record<string,Row[]>=snapshot.charts
const github='https://github.com'
const cache=new Map<string,{rows:Row[],time:number}>()
async function load(path:string){
 const hit=cache.get(path)
 if(hit&&Date.now()-hit.time<600000)return hit.rows
 const host=(window as any).chrome?.webview
 let html=''
 if(host){
  html=await new Promise<string>(resolve=>{
   function finish(value:string){clearTimeout(timer);host.removeEventListener('message',receive);resolve(value)}
   function receive(e:MessageEvent){if(e.data?.type==='trending'&&e.data.request===path)finish(e.data.html)}
   const timer=setTimeout(()=>finish(''),15000)
   host.addEventListener('message',receive)
   host.postMessage(path)
  })
 }else if(location.protocol!=='file:'){
  const response=await fetch('/api'+path,{signal:AbortSignal.timeout(15000)})
  if(response.ok)html=await response.text()
 }
 const {rows,languages}=parseTrending(html)
 if(!languages.length)throw Error('Chart unavailable')
 cache.set(path,{rows,time:Date.now()})
 return rows
}
function Link({path,children,title}:{path:string,children:ReactNode,title?:string}){
 return <a href={github+'/'+path} target="_blank" rel="noopener noreferrer" title={title}>{children}</a>
}
export function Trending({query,actions}:{query:string,actions:(repo:string)=>ReactNode}){
 const [dev,setDev]=useState(false),[period,setPeriod]=useState('daily'),[sponsor,setSponsor]=useState(false)
 const [lang,setLang]=useState(''),[filter,setFilter]=useState(''),[menu,setMenu]=useState('')
 const [saved,setSaved]=useState(''),[draft,setDraft]=useState('')
 const [shelf,update]=useState<Shelf>(()=>{
  try{const data=localStorage.getItem(storage);if(data)return JSON.parse(data)}catch{}
  return {repos:[],devs:[],lists:['Future ideas','My stack','Inspiration'].map(name=>({name,ids:[]}))}
 })
 const [error,setError]=useState(false)
 useEffect(()=>{try{localStorage.setItem(storage,JSON.stringify(shelf))}catch{setError(true)}},[shelf])
 const base='/trending'+(dev?'/developers':'')
 const suffix='?since='+period+(dev&&sponsor?'&sponsorable=1':'')
 const path=base+(lang?'/'+lang:'')+suffix
 const [result,setResult]=useState<{path:string,rows?:Row[]}>({path:''})
 useEffect(()=>{
  let active=true
  if(!saved)load(path).then(rows=>{if(active)setResult({path,rows})}).catch(()=>{if(active)setResult({path})})
  return ()=>{active=false}
 },[path,saved])
 useEffect(()=>{
  const close=(e:Event)=>{if(!(e.target as Element).closest('.trDrop'))setMenu('')}
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu('')}
  document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape)
  return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}
 },[])
 const language=snapshot.languages.find(l=>l.slug===lang)?.name
 const live=result.path===path?result.rows:undefined
 const key=dev?'devs':'repos'
 const rows=saved?shelf[key].filter(r=>saved==='all'||shelf.lists[Number(saved)]?.ids.includes(r.id)):
  live??(charts[base+suffix]||[]).filter(r=>!lang||(!dev&&(r.language||'Unknown languages')===language))
 function toggle(r:Row,on:boolean){
  update({...shelf,[key]:on?shelf[key].filter(x=>x.id!==r.id):[r,...shelf[key]],
   lists:on&&!dev?shelf.lists.map(l=>({...l,ids:l.ids.filter(id=>id!==r.id)})):shelf.lists})
 }
 function assign(r:Row,index:number){
  const lists=shelf.lists.slice()
  const list=lists[index]||{name:draft.trim(),ids:[]}
  lists[index]={...list,ids:list.ids.includes(r.id)?list.ids.filter(id=>id!==r.id):[...list.ids,r.id]}
  update({...shelf,lists,repos:shelf.repos.some(x=>x.id===r.id)?shelf.repos:[r,...shelf.repos]})
  setDraft('')
 }
 const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const matches=rows.map((r,i)=>({r,i})).filter(({r})=>{
  if(!tokens.length)return true
  const text=[r.id,r.name,r.org,r.repo,r.description,r.language,...r.people.map(p=>p.user)].join(' ').toLowerCase()
  return tokens.every(token=>text.includes(token))
 })
 return <article className="trend">
 <div className="trLinks">{['Explore','Topics','Trending','Collections','Events','Sponsors'].map(name=>name==='Trending'?<b key={name}>Trending</b>:<Link key={name} path={name==='Sponsors'?'sponsors/explore':name.toLowerCase()}>{name}</Link>)}</div>
 <h1>Trending</h1>
 <p>{dev?'Meet the developers behind popular projects.':'Discover repositories gaining stars on GitHub.'} <Link path={path.slice(1)}>View on GitHub ↗</Link></p>
 <div className="trBar">
 <div className="trPair">{['Repositories','Developers'].map((name,i)=><button key={name} aria-pressed={dev===!!i} onClick={()=>{setDev(!!i);setSaved('');setMenu('')}}>{name}</button>)}</div>
 {!saved&&<>
 <div className="trDrop"><button aria-expanded={menu==='lang'} onClick={()=>{setFilter('');setMenu(menu==='lang'?'':'lang')}}>Language: {language||'Any'} <ChevronDown size={14}/></button>
 {menu==='lang'&&<div className="trMenu"><input autoFocus placeholder="Filter languages" aria-label="Filter languages" value={filter} onChange={e=>setFilter(e.target.value)}/>
 <div>{[{name:'Any',slug:''},...snapshot.languages].filter(l=>l.name.toLowerCase().includes(filter.toLowerCase())).map(l=><button key={l.slug} onClick={()=>{setLang(l.slug);setMenu('')}}>{l.name}</button>)}</div></div>}</div>
 <select aria-label="Date range" value={period} onChange={e=>setPeriod(e.target.value)}><option value="daily">Today</option><option value="weekly">This week</option><option value="monthly">This month</option></select>
 {dev&&<select aria-label="Sponsorable" value={Number(sponsor)} onChange={e=>setSponsor(e.target.value==='1')}><option value="0">Sponsorable: All</option><option value="1">Sponsorable only</option></select>}</>}
 <select aria-label="Saved on device" value={saved} onChange={e=>setSaved(e.target.value)}><option value="">Trending</option><option value="all">{dev?'Following':'Starred'}</option>{!dev&&shelf.lists.map((l,i)=><option key={i} value={i}>{l.name}</option>)}</select>
 </div>
 <div className="trNote">{saved?'Saved entries':live?'GitHub Trending':result.path!==path?'Refreshing…':'Snapshot · '+new Date(snapshot.date).toLocaleDateString()+(lang?' · Limited results':'')} · {error?'Storage unavailable': 'Stars, lists and follows are saved on this device.'}</div>
 {!matches.length&&<p>{!saved&&!live&&lang?'This language chart requires a live connection.':'No matching entries.'}</p>}
 {matches.map(({r,i})=>{
 const on=shelf[key].some(x=>x.id===r.id)
 const faces=r.people.map(p=><Link key={p.user} path={p.user} title={'@'+p.user}><img loading="lazy" referrerPolicy="no-referrer" src={p.src} alt={'@'+p.user} width={dev?48:22} height={dev?48:22}/></Link>)
 return <div key={r.id} className={'trRow '+(dev?'trDev':'')}>
 {dev?<><div className="trPerson">{i+1}{faces}<div><Link path={r.id}>{r.name||r.id}</Link><div>@{r.id}</div></div></div>
 <div>{r.repo?<><div className="trPopular"><Flame size={15} color="#f78166"/> Popular repo</div><Link path={r.repo}>{r.repo.split('/').pop()}</Link><p>{r.description}</p></>:r.org}</div></>:
 <div><div className="trTitle"><BookMarked size={17}/><Link path={r.repo}>{r.repo.split('/')[0]} / <b>{r.repo.split('/')[1]}</b></Link></div><p>{r.description}</p></div>}
 <div className="trActions">{r.sponsor&&<Link path={r.sponsor}><Heart size={15}/> Sponsor</Link>}
 <div className="trPair"><button aria-pressed={on} onClick={()=>toggle(r,on)}>{!dev&&<Star size={15} fill={on?'#e3b341':'none'}/>}{dev?on?'Following':'Follow':on?'Starred':'Star'}</button>
 {!dev&&<div className="trDrop"><button aria-label={'Lists for '+r.id} aria-expanded={menu===r.id} onClick={()=>{setMenu(menu===r.id?'':r.id);setDraft('')}}><ChevronDown size={15}/></button>
 {menu===r.id&&<div className="trMenu"><b>Lists</b><div>{shelf.lists.map((l,j)=><button key={j} role="checkbox" aria-checked={l.ids.includes(r.id)} onClick={()=>assign(r,j)}>{l.ids.includes(r.id)?'☑':'☐'} {l.name}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();assign(r,shelf.lists.length)}}><input placeholder="New list name" maxLength={48} required value={draft} onChange={e=>setDraft(e.target.value)}/><button className="primary" disabled={!draft.trim()||shelf.lists.some(l=>l.name===draft.trim())}>+ Create list</button></form>
 <Link path={r.repo}>Star on GitHub ↗</Link></div>}</div>}</div>{!dev&&actions(r.repo)}</div>
 {!dev&&<div className="trMeta">{r.language&&<span><i style={{background:r.color}}/>{r.language}</span>}<Link path={r.repo+'/stargazers'} title="Stars"><Star size={15}/>{r.stars}</Link><Link path={r.repo+'/forks'} title="Forks"><GitFork size={15}/>{r.forks}</Link>{faces.length>0&&<span>Built by {faces}</span>}<span><Star size={15}/>{r.gain}</span></div>}
 </div>})}
 </article>
}
