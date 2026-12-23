import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Blocks,Monitor,Laptop,Terminal,Smartphone,Tablet,Zap,House,ChartNoAxesColumn,TrendingUp,PackageCheck,RefreshCw,Search,GitFork,ArrowRight,RotateCcw,Check,X} from 'lucide-react'
import {developerDate,charts,platformDate,top,featured,date,apps,weekly,type Entry} from './catalog'
import './style.css'

// Match the native WebView allowlist for catalog links in browser builds.
function catalogLink(raw?:string){
 if(!raw)return
 try{
  const url=new URL(raw)
  if(url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&
     ['github.com','apps.apple.com','f-droid.org','formulae.brew.sh'].includes(url.hostname))return url.href
 }catch{}
}
const systems=['Windows','Mac','Linux','Android','iOS']
const pages=['Home','Top 500','Top 200 Weekly','Installed','Updates',...systems.map(x=>'Top 200 '+x),'Top 200 Libraries & Frameworks']
const icons=[House,ChartNoAxesColumn,TrendingUp,PackageCheck,RefreshCw,Monitor,Laptop,Terminal,Smartphone,Tablet,Blocks]
const categories=['All',...new Set(apps.map(a=>a[2]).filter(c=>!["Library","Framework","Both"].includes(c)))]

import ids from './winget.json'
type Library={type:'library',state:Record<string,[string,string]>,ready:boolean,working:boolean,message:string,stage?:string,percent?:number|null}
type SelfState={type:'self',current:string,available:string,status:string,checking:boolean}
type Listener=(event:MessageEvent<Library|SelfState>)=>void
const bridge=(window as any).chrome?.webview as undefined|{postMessage:(s:string)=>void,addEventListener:(t:string,f:Listener)=>void,removeEventListener:(t:string,f:Listener)=>void}
const packages=new Map(Object.entries(ids).map(([repo,id])=>[repo.toLowerCase(),id]))
const idOf=(a:Entry)=>packages.get(a[1].toLowerCase())||''
const managed=apps.filter(a=>idOf(a))
function App(){
 const [page,setPage]=useState(0), [query,search]=useState(''), [cat,filter]=useState('All')
 const [self,setSelf]=useState<SelfState>()
 const [library,setLibrary]=useState<Library>({type:'library',state:{},ready:false,working:!!bridge,message:''})
 const {state,working,ready,message}=library
 function request(command:string){
  if(!bridge||working)return
  setLibrary(old=>({...old,working:true,message:''}))
  bridge.postMessage(command)
 }
 useEffect(()=>{
  if(!bridge)return
  const receive:Listener=e=>{if(e.data?.type==='library')setLibrary(e.data);else if(e.data?.type==='self')setSelf(e.data)}
  bridge.addEventListener('message',receive)
  bridge.postMessage('scan')
  const check=()=>bridge.postMessage('self-check')
  check();const tick=setInterval(check,21600000)
  return ()=>{clearInterval(tick);bridge.removeEventListener('message',receive)}
 },[])
 const input=useRef<HTMLInputElement>(null)
 useEffect(()=>{
  function shortcut(e:KeyboardEvent){
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault(); input.current?.focus();input.current?.select()
   }
  }
  window.addEventListener('keydown',shortcut)
  return ()=>window.removeEventListener('keydown',shortcut)
 },[])
 function go(i:number){setPage(i);filter('All');search('');window.scrollTo(0,0)}
 const installed=managed.filter(a=>state[idOf(a)])
 const updates=installed.filter(a=>state[idOf(a)][1])
 const q=query.trim().toLowerCase()
 const developer=page===10
 const platform=page>=5
 const source=platform?charts[page-5]:page===1?top:page===2?weekly:page===3?installed:page===4?updates:apps
 const visible=source.filter(a=>(cat==='All'||(developer?(a[2]==='Both'||a[2]===(cat==='Libraries'?'Library':'Framework')):cat===a[2]))&&a.slice(0,4).join(' ').toLowerCase().includes(q))
 const home=!q&&!page&&cat==='All'
 function mark(a:Entry){
  const Icon=a[4]
  return <span className="mark" style={{color:a[5],background:a[5]+'1c'}}><Icon size={26}/></span>
 }
 function action(a:Entry){
  const id=idOf(a)
  if(bridge&&id&&!developer&&(!platform||page===5)){
   const current=state[id],upgrade=current?.[1]
   const label=!ready?(working?'Checking…':'Retry'):upgrade?'Update':current?'Installed':'Install'
   return <button className="action" disabled={working||label==='Installed'} title={id+(upgrade?' → '+upgrade:'')} aria-label={label+' '+a[0]} onClick={()=>request(!ready?'scan':(upgrade?'update ':'install ')+id)}>{label==='Installed'&&<Check size={14}/>}{label}</button>
  }
  const url=catalogLink(a[9])
  if(url)return <button className="action" title={url} onClick={()=>window.open(url,"_blank","noopener,noreferrer")}>{a[10]==='iOS'?'App Store':a[10]==='Android'?'F-Droid':a[10]==='Mac'?'Homebrew':'Releases'}</button>
  return <button className="action" onClick={()=>window.open("https://github.com/"+a[1],"_blank","noopener,noreferrer")}>GitHub</button>
 }
 return <>
 <aside><strong><GitFork size={26}/>GitStore</strong>
 {[0,1,2,5,6,7,8,9,10,3,4].map(i=>{const p=pages[i];const Icon=icons[i];return <div key={p}>
 {i===10&&<small>Development</small>}{i===5&&<small>Platforms</small>}{i===3&&<small>Library</small>}
 <button aria-current={(!q||platform||page===1||page===2)&&page===i?'page':undefined} onClick={()=>go(i)}><Icon size={18}/>{i===10?<span className="devTitle">{p}</span>:p}{i===4&&updates.length>0&&<b>{updates.length}</b>}</button></div>})}
 <footer>{bridge&&self&&<div className="self"><p title={self.status}>GitStore {self.current}</p><button disabled={working||self.checking} title={self.status} onClick={()=>bridge.postMessage("self-check")}>{self.checking?"Checking…":self.status.startsWith("Check failed")?"Retry update check":"Check for updates"}</button></div>}{bridge&&<button disabled={working} onClick={()=>request('scan')}><RotateCcw size={16}/>{working?'Working…':'Refresh library'}</button>}</footer></aside>
 <main><header><label><Search size={18}/><input ref={input} placeholder={(platform||page===1||page===2)?"Search "+pages[page]+"…":"Search apps, repositories…"} aria-label={(platform||page===1||page===2)?"Search "+pages[page]:"Search all apps"} value={query} onChange={e=>{search(e.target.value);if(!developer)filter('All')}} onKeyDown={e=>{if(e.key==='Escape')search('')}}/>{query?<button aria-label="Clear search" onClick={()=>search('')}><X size={16}/></button>:<kbd>Ctrl K</kbd>}</label><span className="demo">{bridge?(working?'Working…':ready?'WinGet · '+installed.length+' installed':'WinGet unavailable'):'Preview · Open GitStore.exe to install'}</span></header>
 <article>{bridge&&self?.available&&<div className="heading offer"><strong>GitStore {self.available} available</strong><button className="primary" disabled={working||self.checking} onClick={()=>bridge.postMessage("self-install")}>Update &amp; restart</button></div>}<div className="heading"><h1>{q&&!platform&&page!==1&&page!==2?'Search results':pages[page]}</h1>
 {!q&&page===4&&updates.length>0&&<button className="primary" disabled={working||!ready} onClick={()=>request("update-all")}>Update All ({updates.length})</button>}</div>
 {page===4&&self&&<p>GitStore {self.current} · {self.status}</p>}
 {(page===3||page===4)&&<p>{bridge?'Showing supported GitStore apps detected by WinGet.':'Open GitStore.exe to manage your Windows apps.'}</p>}
 {(page<3||platform||q)?<nav>{(developer?["All","Libraries","Frameworks"]:platform?categories.filter(c=>c==="All"||source.some(a=>a[2]===c)):categories).map(c=><button key={c} aria-pressed={cat===c} onClick={()=>filter(c)}>{c}</button>)}</nav>:null}
 {home&&<>
 <section className="hero"><div className="art" aria-hidden="true"><div><Zap size={86} fill="currentColor"/></div></div>
 <small>Featured app</small><h2>PowerToys</h2><p>Give Windows a smarter window manager,<br/>a quick launcher and a color picker.</p>{action(featured[1])}</section>
 <div className="heading"><h3>Top 500</h3><button onClick={()=>go(1)}>View all <ArrowRight size={15}/></button></div>
 <section className="cards">{top.slice(0,3).map(a=><div className="card" key={a[1]}>{mark(a)}<h4><a href={"https://github.com/"+a[1]} target="_blank" rel="noreferrer" title={a[1]}>{a[0]}</a></h4><p>{a[3]}</p>{action(a)}</div>)}</section>
 <div className="heading"><h3>Top 200 Weekly</h3><button onClick={()=>go(2)}>View all <ArrowRight size={15}/></button></div></>}
 {developer&&<p>{visible.length} of 200 repositories · Ranked by GitHub stars · {developerDate}</p>}
 {platform&&!developer&&<p>{visible.length} of {source.length} installable apps {page===5&&bridge?'· '+source.filter(a=>idOf(a)).length+' with WinGet ':''}· Ranked by GitHub star events through Dec 15, 2026</p>}
 {!q&&(page===1||page===2)&&<p>Windows topic · {source.length} repos by stars {page===2?'· pushed in the last 7 days ':''}· {date}</p>}
 {(home?weekly.slice(0,5):visible).map(a=><div className="row" key={a[1]}>
 {(developer||!q)&&(home||page===1||page===2||platform)&&<em>{(developer?visible:home?weekly:source).indexOf(a)+1}</em>}
 {mark(a)}<div className="name"><h4><a href={"https://github.com/"+a[1]} target="_blank" rel="noreferrer" title={a[1]}>{a[0]}</a></h4><p>{a[1]}{a[9]?" · "+a[8]?.toLocaleString("en-US")+" star events"+(platform?"":" · "+a[10]):a[8]!=null?" · ★ "+a[8].toLocaleString("en-US"):""}</p></div>
 <span>{!q&&(page===3||page===4)?state[idOf(a)].filter(Boolean).join(' → '):a[2]}</span>{page===3&&bridge?<div className="manage">{state[idOf(a)][1]&&action(a)}<button className="action remove" disabled={working||!ready} title={idOf(a)} aria-label={'Uninstall '+a[0]} onClick={()=>request('uninstall '+idOf(a))}>Uninstall</button></div>:action(a)}</div>)}
 {!visible.length&&<section className="empty">{!q&&(page===3||page===4)?(!bridge?'Windows desktop only':working?'Checking WinGet…':!ready?'Refresh the library to retry.':page===4?'No available updates for supported apps.':'No supported apps detected.'):<>No matching apps.<button onClick={()=>go(page)}>Clear filters</button></>}</section>}
 </article></main>{message&&<div role="status"><div className="taskMessage">{message}{working&&library.stage&&<div className="transfer"><div>{library.stage}{library.percent!=null&&<b>{library.percent}%</b>}</div><progress aria-label={library.stage} max={100} value={library.percent??undefined}/></div>}</div>{!working&&<button aria-label="Dismiss" onClick={()=>setLibrary({...library,message:''})}><X size={16}/></button>}</div>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)

