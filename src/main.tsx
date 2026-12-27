import {platformMarks} from './PlatformMarks'
import {useDownloads} from './downloadCharts'
import {useDaily} from "./daily"
import brand from "../src-tauri/icons/icon.png?inline"
import {logo} from "./logos"
import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Chip} from "./Chip"
import {Download,Sun,Moon,ExternalLink,Info,Star,Blocks,House,TrendingUp,Flame,PackageCheck,RefreshCw,Search,ArrowRight,RotateCcw,Check,X} from 'lucide-react'
import {argus,developerDate,charts,platformDate,top,featured,date,apps,weekly,type Entry} from './catalog'
import './style.css'
import {Trending} from './TrendingView'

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
const pages=['Home','Most Starred','Weekly','Installed','Updates',...systems,'Libraries & Frameworks','Trending','Monthly']
const icons=[House,Star,TrendingUp,PackageCheck,RefreshCw,...platformMarks,Blocks,Flame,TrendingUp]
const categories=['All',...new Set(apps.map(a=>a[2]).filter(c=>!["Library","Framework","Both"].includes(c)))]

import ids from './winget.json'
type Library={type:'library',state:Record<string,[string,string]>,ready:boolean,working:boolean,message:string,stage?:string,percent?:number|null}
type SelfState={type:'self',current:string,available:string,status:string,checking:boolean}
type Listener=(event:MessageEvent<Library|SelfState>)=>void
const bridge=(window as any).chrome?.webview as undefined|{postMessage:(s:string)=>void,addEventListener:(t:string,f:Listener)=>void,removeEventListener:(t:string,f:Listener)=>void}
const packages=new Map(Object.entries(ids).map(([repo,id])=>[repo.toLowerCase(),id]))
const idOf=(a:Entry)=>packages.get(a[1].toLowerCase())||''
const isArgus=(a:Entry)=>a[1].toLowerCase()===argus[1].toLowerCase()
const managed=[...new Map([...top,...weekly,...apps].filter(a=>idOf(a)).map(a=>[idOf(a),a])).values()]
function App(){
 const [page,setPage]=useState(location.hash==="#trending"?11:0), [query,search]=useState(''), [cat,filter]=useState('All')
 const [direct,setDirect]=useState(false)
 const [spotlight,...mentions]=useDaily()
 const [details,show]=useState<Entry>()
 const modal=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(details)modal.current?.showModal()},[details])
 const [light,setLight]=useState(()=>{try{return localStorage.getItem('theme')==='light'}catch{return false}})
 useEffect(()=>{
  document.documentElement.dataset.theme=light?'light':'dark'
  try{localStorage.setItem('theme',light?'light':'dark')}catch{}
 },[light])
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
 function go(i:number){if(location.hash==="#trending"&&location.protocol!=="file:")history.replaceState(null,"",location.pathname+location.search);setDirect(false);setPage(i);filter('All');search('');window.scrollTo(0,0)}
 const installed=managed.filter(a=>state[idOf(a)])
 const updates=installed.filter(a=>state[idOf(a)][1])
 const q=query.trim().toLowerCase()
 const developer=page===10
 const platform=page>=5&&page<=10
 const downloads=useDownloads(page===12)
 const downloadPage=page===2||page===12
 const source=platform?charts[page-5]:page===1?top:downloadPage?downloads.rows:page===3?installed:page===4?updates:apps
 const visible=source.filter(a=>(!direct||!!idOf(a)||isArgus(a))&&(cat==='All'||(developer?(a[2]==='Both'||a[2]===(cat==='Libraries'?'Library':'Framework')):cat===a[2]))&&a.slice(0,4).join(' ').toLowerCase().includes(q))
 const home=!q&&!page&&cat==='All'
 function mark(a:Entry){
  const src=logo(a[1])||"https://avatars.githubusercontent.com/"+encodeURIComponent(a[1].split("/")[0])+"?s=96"
  return <button aria-label={"Details for "+a[0]} onClick={()=>show(a)} className="mark"><img key={src} src={src} alt="" loading="lazy" referrerPolicy="no-referrer" title={logo(a[1])?a[0]:a[1].split("/")[0]+" · GitHub avatar"} onError={e=>{if(e.currentTarget.src!==brand)e.currentTarget.src=brand}}/></button>
 }
 const [copyStatus,setCopyStatus]=useState('Copy command')
 function supportsInstall(a:Entry){return !!idOf(a)&&!developer&&(!platform||page===5)}
 function action(a:Entry,inDialog=false){
  const id=idOf(a)
  const url=catalogLink(a[9])
  const github=<button className="repoLink" title={"https://github.com/"+a[1]} onClick={()=>window.open("https://github.com/"+a[1],"_blank","noopener,noreferrer")}>GitHub<ExternalLink size={13}/></button>
  if(isArgus(a))return <div className="appActions">{github}<button className="install" aria-label="Install Argus" disabled={working} title="Install Argus for Windows" onClick={()=>bridge?request('install-argus'):show(argus)}><Download size={15}/>Install</button></div>
  if(supportsInstall(a)){
   const current=state[id],upgrade=current?.[1]
   const label=!bridge?'Install':!ready?(working?'Checking…':'Retry'):upgrade?'Update':current?'Installed':'Install'
   const install=<button className="install" disabled={working||label==='Installed'} title={bridge?id+(upgrade?' → '+upgrade:''):'Install on Windows'} aria-label={label+' '+a[0]} onClick={()=>{
    if(!bridge){show(a);return}
    request(!ready?'scan':(upgrade?'update ':'install ')+id)
   }}>{label==='Installed'?<Check size={15}/>:label==='Install'?<Download size={15}/>:null}{label}</button>
   if(page===3||page===4)return install
   return <div className="appActions">{github}{install}</div>
  }
  if(downloadPage||(home&&downloads.count(a)&&!url&&!inDialog))return <div className="appActions">{github}<button className="repoLink" onClick={()=>window.open("https://github.com/"+a[1]+"/releases","_blank","noopener,noreferrer")}>Releases<ExternalLink size={13}/></button></div>
  if(url)return <button className="action" title={url} onClick={()=>window.open(url,"_blank","noopener,noreferrer")}>{a[10]==='iOS'?'App Store':a[10]==='Android'?'F-Droid':a[10]==='Mac'?'Homebrew':'Releases'}<ExternalLink size={13}/></button>
  if(!developer&&!inDialog)return <div className="appActions">{github}<button className="options" onClick={()=>show(a)} title="Check installation options"><Download size={15}/>Install options</button></div>
  return github
 }
 const wordmark=<strong><img className="brand" src={brand} alt=""/>GitStore</strong>
 const navigation=<aside aria-label="Store navigation"><small>Discover</small>
 {[0,1,2,12,5,6,7,8,9,11,10,3,4].map(i=>{const p=pages[i];const Icon=icons[i];return <div key={p}>
 {i===11&&<small>Developer’s Section</small>}{i===5&&<small>Platforms</small>}{i===3&&<small>Library</small>}
 <button aria-label={p} aria-current={page===i?'page':undefined} onClick={()=>go(i)}><Icon size={18}/>{i===10?<span className="devTitle">{p}</span>:p}{i===4&&updates.length>0&&<b>{updates.length}</b>}</button></div>})}
 <footer>{bridge&&self&&<div className="self"><p title={self.status}>GitStore {self.current}</p><button disabled={working||self.checking} title={self.status} onClick={()=>bridge.postMessage("self-check")}>{self.checking?"Checking…":self.status.startsWith("Check failed")?"Retry update check":"Check for updates"}</button></div>}{bridge&&<button disabled={working} onClick={()=>request('scan')}><RotateCcw size={16}/>{working?'Working…':'Refresh library'}</button>}</footer></aside>
 return <>
 <header>{wordmark}<label><Search size={18}/><input ref={input} placeholder={(page===11||platform||page===1||downloadPage)?"Search "+pages[page]+"…":"Search apps, repositories…"} aria-label={(page===11||platform||page===1||downloadPage)?"Search "+pages[page]:"Search all apps"} value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')search('')}}/>{query?<button aria-label="Clear search" onClick={()=>search('')}><X size={16}/></button>:<kbd>Ctrl K</kbd>}</label><span className="demo" title={bridge?undefined:"Open GitStore.exe on Windows to install apps"}>{bridge?(working?'Working…':ready?'WinGet · '+installed.length+' installed':'WinGet unavailable'):'GitStore · 1.00.00'}</span><button className="theme" aria-label={light?'Use dark theme':'Use light theme'} onClick={()=>setLight(!light)}>{light?<Moon size={18}/>:<Sun size={18}/>}</button></header>
 {navigation}
 <main>
 {page===11?<Trending query={query} actions={repo=>{const a=managed.find(x=>x[1].toLowerCase()===repo.toLowerCase());return a?action(a):null}}/>:<article>{bridge&&self?.available&&<div className="heading offer"><strong>GitStore {self.available} available</strong><button className="primary" disabled={working||self.checking} onClick={()=>bridge.postMessage("self-install")}>Update &amp; restart</button></div>}<div className="heading"><h1>{q&&!platform&&page!==1&&!downloadPage?'Search results':page===0?'Discover':pages[page]}</h1>{(q||cat!=='All')&&<span className="count">{visible.length} results</span>}
 {!q&&page===4&&updates.length>0&&<button className="primary" disabled={working||!ready} onClick={()=>request("update-all")}>Update All ({updates.length})</button>}</div>
 {page===4&&self&&<p>GitStore {self.current} · {self.status}</p>}
 {(page===3||page===4)&&<p>{bridge?'Showing supported GitStore apps detected by WinGet.':'Open GitStore.exe to manage your Windows apps.'}</p>}
 {(page<3||downloadPage||platform||q)?<nav>{(page===1||downloadPage)&&<button aria-pressed={direct} onClick={()=>setDirect(!direct)}><Download size={14}/>Direct install only</button>}{(developer?["All","Libraries","Frameworks"]:platform?categories.filter(c=>c==="All"||source.some(a=>a[2]===c)):categories).map(c=><button key={c} aria-pressed={cat===c} onClick={()=>filter(c)}>{c}</button>)}</nav>:null}
 {home&&<>
 <section className="hero">
 <Chip app={spotlight}/>
 <div className="feature"><small><Star aria-hidden="true" size={21} fill="currentColor"/> App of the day</small>
 <h2>{spotlight[0]}</h2><p>{spotlight[3]}</p>{spotlight===argus&&<div className="surge"><Star size={14}/>11,333 stars this week on GitHub</div>}
 <div className="controls">{action(spotlight)}</div></div>
 </section>
 <div className="heading"><h3>Special mentions</h3></div>
 <section className="mentions" aria-label="Special mentions">{mentions.map(a=><div className="mention" key={a[1]}>
 {mark(a)}<div className="name"><h4><button onClick={()=>show(a)}>{a[0]}</button></h4><p>{a[3]}</p></div>{action(a)}
 </div>)}</section>
 <div className="heading"><h3>Essential tools</h3><button onClick={()=>go(5)}>Windows apps <ArrowRight size={15}/></button></div>
 <section className="cards">{[featured[0],featured[2],featured[3]].map(a=><div className="card" key={a[1]}>
 <div className="summary">{mark(a)}<div><h4><button onClick={()=>show(a)}>{a[0]}</button></h4><span>{a[2]}</span></div></div>
 <p>{a[3]}</p><div className="controls">{action(a)}<button onClick={()=>show(a)} aria-label={'More about '+a[0]}><Info size={17}/></button></div></div>)}</section>
 <div className="heading"><h3>Weekly chart <span className="count">Installer downloads · {downloads.date}{downloads.partial?" · Partial":""}</span></h3><button onClick={()=>go(2)}>View all <ArrowRight size={15}/></button></div></>}
 {developer&&<p>{visible.length} of 200 repositories · Ranked by GitHub stars · {developerDate}</p>}
 {platform&&!developer&&<p>{visible.length} of {source.length} installable apps {page===5&&bridge?'· '+source.filter(a=>idOf(a)).length+' with WinGet ':''}· Ranked by GitHub star events through Dec 15, 2026</p>}
 {!q&&page===1&&<p>Windows topic · {source.length} repos by stars · {date}</p>}
 {downloadPage&&<p>Windows installer downloads on GitHub · Last {page===12?30:7} days · {downloads.date} UTC · {source.length} ranked from {downloads.sample} tracked repositories{downloads.partial&&<><br/>Partial coverage while daily counts accumulate. Older installers without a baseline are excluded.</>}</p>}
 {(home?downloads.rows.slice(0,5):visible).map(a=><div className="row" key={a[1]}>
 {(developer||!q)&&(home||page===1||downloadPage||platform)&&<em>{(developer?visible:home?downloads.rows:source).indexOf(a)+1}</em>}
 {mark(a)}<div className="name"><h4><a href={"https://github.com/"+a[1]} target="_blank" rel="noreferrer" title={a[1]}>{a[0]}</a></h4><p>{home||downloadPage?"↓ "+downloads.count(a)+" downloads · "+a[1]:a[1]}{home||downloadPage?"":a[9]?" · "+a[8]?.toLocaleString("en-US")+" star events"+(platform?"":" · "+a[10]):a[8]!=null?" · ★ "+a[8].toLocaleString("en-US"):""}</p></div>
 <span>{!q&&(page===3||page===4)?state[idOf(a)].filter(Boolean).join(' → '):a[2]}</span>{page===3&&bridge?<div className="manage">{state[idOf(a)][1]&&action(a)}<button className="action remove" disabled={working||!ready} title={idOf(a)} aria-label={'Uninstall '+a[0]} onClick={()=>request('uninstall '+idOf(a))}>Uninstall</button></div>:action(a)}</div>)}
 {!visible.length&&<section className="empty">{!q&&(page===3||page===4)?(!bridge?'Windows desktop only':working?'Checking WinGet…':!ready?'Refresh the library to retry.':page===4?'No available updates for supported apps.':'No supported apps detected.'):<>No matching apps.<button onClick={()=>go(page)}>Clear filters</button></>}</section>}
 </article>}</main>
 <dialog ref={modal} aria-labelledby="app-name" onClose={()=>{show(undefined);setCopyStatus('Copy command')}} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
 {details&&<div className="panel">
 <div className="heading"><small>{details[2]}</small><button aria-label="Close details" onClick={()=>modal.current?.close()}><X size={18}/></button></div>
 <h2 id="app-name">{details[0]}</h2><p>{details[3]}</p>
 <a href={"https://github.com/"+details[1]} target="_blank" rel="noreferrer">{details[1]} <ExternalLink size={14}/></a>
 {!isArgus(details)&&!developer&&!supportsInstall(details)&&!details[9]&&<div className="installHelp"><h4>Install options</h4><p>No direct Windows package is listed in GitStore. Check the project’s instructions first. Some repositories are guides or source code only.</p>
 <p><a href={"https://github.com/"+details[1]+"#readme"} target="_blank" rel="noreferrer">Read instructions ↗</a> · <a href={"https://github.com/"+details[1]+"/releases"} target="_blank" rel="noreferrer">Check releases ↗</a></p></div>}
 {supportsInstall(details)&&catalogLink(details[9])&&<p><a href={catalogLink(details[9])} target="_blank" rel="noreferrer">View releases ↗</a></p>}
 {details[8]!=null&&<p><Star size={14}/> {details[8].toLocaleString("en-US")} {details[9]?'star events':'stars'}</p>}
 {idOf(details)&&(!platform||page===5)&&<p>WinGet package · <code>{idOf(details)}</code></p>}
 {!bridge&&isArgus(details)?<div className="installHelp">
 <h4>Install Argus on Windows</h4><p>In GitStore for Windows, choose Install to start the verified setup wizard. In a browser, choose your processor and run the installer on your PC.</p>
 {['x64','arm64'].map(cpu=><p key={cpu}><a href={'https://github.com/Ray-lea/Argus/releases/download/v0.9.2/Argus_0.9.2_'+cpu+'-setup.exe'} target="_blank" rel="noreferrer">Install for {cpu==='x64'?'Intel or AMD (x64)':'Windows on ARM (ARM64)'} ↗</a></p>)}</div>:
 !bridge&&supportsInstall(details)?<div className="installHelp">
 <h4>Install on Windows</h4>
 <p>Open GitStore.exe, search for {details[0]}, then click Install and confirm. Direct installation requires the Windows app.</p>
 <a href="https://github.com/harshpreeetsingh/Git-Store/releases/latest" target="_blank" rel="noreferrer">Get GitStore for Windows ↗</a>
 <p>Already have WinGet? Run this in Windows Terminal.</p>
 <code>winget install --no-upgrade --id {idOf(details)} --exact --source winget</code>
 <button className="repoLink" onClick={async()=>{
  try{await navigator.clipboard.writeText('winget install --no-upgrade --id '+idOf(details)+' --exact --source winget');setCopyStatus('Copied')}
  catch{setCopyStatus('Select and copy the command above')}
 }}>{copyStatus}</button></div>:
 <div onClick={e=>{if((e.target as Element).closest('button'))modal.current?.close()}}>{action(details,true)}</div>}
 </div>}</dialog>{message&&<div role="status"><div className="taskMessage">{message}{working&&library.stage&&<div className="transfer"><div>{library.stage}{library.percent!=null&&<b>{library.percent}%</b>}</div><progress aria-label={library.stage} max={100} value={library.percent??undefined}/></div>}</div>{!working&&<button aria-label="Dismiss" onClick={()=>setLibrary({...library,message:''})}><X size={16}/></button>}</div>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)

