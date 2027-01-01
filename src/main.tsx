import {useRankings} from './rankings'
import {Account} from "./Account"
import {platformMarks} from './PlatformMarks'
import {useDownloads} from './downloadCharts'
import {useDaily} from "./daily"
import brand from "../src-tauri/icons/icon.png?inline"
import {AppIcon,AppProfile} from './AppProfile'
import {desktopOS,idOf,planFor,nativeInstall,type Platform} from './installs'
import {matchesQuery,queryTokens,searchScore} from './search'
import {failureHint,installHelp} from './hints'
import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Chip} from "./Chip"
import {Download,Sun,Moon,ExternalLink,Info,Star,Blocks,House,TrendingUp,Flame,PackageCheck,RefreshCw,Search,ArrowRight,RotateCcw,Check,X} from 'lucide-react'
import {charts,top,featured,apps,weekly,type Entry} from './catalog'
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
const systems:Platform[]=['Windows','Mac','Linux','Android','iOS']
const pages=['Home','Most Starred','Weekly','Installed','Updates',...systems,'Libraries & Frameworks','Trending','Monthly']
const icons=[House,Star,TrendingUp,PackageCheck,RefreshCw,...platformMarks,Blocks,Flame,TrendingUp]
const categories=['All',...new Set(apps.map(a=>a[2]).filter(c=>!["Library","Framework","Both"].includes(c)))]


type Library={type:'library',state:Record<string,[string,string]>,ready:boolean,working:boolean,message:string,stage?:string,percent?:number|null}
type SelfState={type:'self',current:string,available:string,status:string,checking:boolean}
type Listener=(event:MessageEvent<Library|SelfState>)=>void
const bridge=(window as any).chrome?.webview as undefined|{postMessage:(s:string)=>void,addEventListener:(t:string,f:Listener)=>void,removeEventListener:(t:string,f:Listener)=>void}
const allApps=[...new Map([...top,...weekly,...apps].map(a=>[a[1].toLowerCase(),a])).values()]
const managed=[...new Map(allApps.filter(a=>idOf(a)).map(a=>[idOf(a),a])).values()]
function App(){
 const [page,setPage]=useState(location.hash==="#trending"?11:0), [query,search]=useState(''), [cat,filter]=useState('All')
 const [direct,setDirect]=useState(false)
 const [welcome,setWelcome]=useState(()=>{try{return localStorage.getItem('gitstore.welcome')!=='1'}catch{return true}})
 const shortcut=typeof navigator!=='undefined'&&/Mac|iPhone|iPad|iPod/.test(navigator.platform||navigator.userAgent)?'⌘ K':'Ctrl K'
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
 function go(i:number){if(location.hash==="#trending"&&location.protocol!=="file:")history.replaceState(null,"",location.pathname+location.search);setDirect(i===1);setPage(i);filter('All');search('');window.scrollTo(0,0)}
 const installed=managed.filter(a=>state[idOf(a)])
 const updates=installed.filter(a=>state[idOf(a)][1])
 const q=queryTokens(query).join(' ')
 const developer=page===10
 const platform=page>=5&&page<=10
 const downloads=useDownloads(page===12)
 const downloadPage=page===2||page===12
 const target:Platform=page>=5&&page<=9?systems[page-5]:desktopOS||'Windows'
 const plan=(a:Entry)=>developer?undefined:planFor(a,target)
 const rank=useRankings()
 const source=platform?rank(charts[page-5]):page===1?rank(top):downloadPage?downloads.rows:page===3?installed:page===4?updates:page===0&&q?allApps:apps
 const visible=source.filter(a=>(!direct||!!plan(a))&&(cat==='All'||(developer?(a[2]==='Both'||a[2]===(cat==='Libraries'?'Library':'Framework')):cat===a[2]))&&matchesQuery(a,q)).sort((a,b)=>q?searchScore(a,q)-searchScore(b,q):0)
 const home=!q&&!page&&cat==='All'
 function creator(a:Entry){
  const owner=a[1].split('/')[0]
  return <a href={'https://github.com/'+owner} target="_blank" rel="noreferrer">{owner}</a>
 }
 function mark(a:Entry){
  return <button aria-label={"Details for "+a[0]} onClick={()=>show(a)} className="mark"><AppIcon key={a[1]} app={a}/></button>
 }
 const [copyStatus,setCopyStatus]=useState('Copy command')
 const selected=details?plan(details):undefined
 function action(a:Entry,inDialog=false){
  const id=idOf(a)
  const url=catalogLink(a[9])
  const github=<button className="repoLink" title={"https://github.com/"+a[1]} onClick={()=>window.open("https://github.com/"+a[1],"_blank","noopener,noreferrer")}>GitHub<ExternalLink size={13}/></button>
  const pkg=plan(a)
  if(pkg&&pkg.os!=='Windows'){
   return <div className="appActions">{github}<button className="install" title={pkg.source+' · '+pkg.id} aria-label={'Install '+a[0]} onClick={()=>desktopOS===pkg.os?nativeInstall(pkg):show(a)}><Download size={15}/>Install</button></div>
  }
  if(pkg){
   const current=state[id],upgrade=current?.[1]
   const label=!bridge?'Install':!ready?(working?'Checking…':'Retry'):upgrade?'Update':current?'Installed':'Install'
   const install=<button className="install" disabled={working||label==='Installed'} title={bridge?id+(upgrade?' → '+upgrade:''):'Install on Windows'} aria-label={label+' '+a[0]} onClick={()=>{
    if(!bridge){show(a);return}
    request(!ready?'scan':(upgrade?'update ':'install ')+id)
   }}>{label==='Installed'?<Check size={15}/>:label==='Install'?<Download size={15}/>:null}{label}</button>
   if(page===3||page===4)return install
   return <div className="appActions">{github}{install}</div>
  }
  if(downloadPage)return <div className="appActions">{github}<button className="repoLink" onClick={()=>window.open("https://github.com/"+a[1]+"/releases","_blank","noopener,noreferrer")}>Releases<ExternalLink size={13}/></button></div>
  if(url)return <button className="action" title={url} onClick={()=>window.open(url,"_blank","noopener,noreferrer")}>{a[10]==='iOS'?'App Store':a[10]==='Android'?'F-Droid':a[10]==='Mac'?'Homebrew':'Releases'}<ExternalLink size={13}/></button>
  if([spotlight,...mentions].some(item=>item?.[1]===a[1]))return <div className="appActions">{github}<button className="repoLink" onClick={()=>window.open('https://github.com/'+a[1]+'/releases','_blank','noopener,noreferrer')}>Releases<ExternalLink size={13}/></button></div>
  return github
 }
 const wordmark=<strong><img className="brand" src={brand} alt=""/>GitStore</strong>
 const navigation=<aside aria-label="Store navigation"><small>Discover</small>
 {[0,1,2,12,5,6,7,8,9,11,10,...(bridge?[3,4]:[])].map(i=>{const p=pages[i];const Icon=icons[i];return <div key={p}>
 {i===11&&<small>Developer’s Section</small>}{i===5&&<small>Platforms</small>}{i===3&&<small>Library</small>}
 <button aria-label={p} aria-current={page===i?'page':undefined} onClick={()=>go(i)}><Icon size={18}/>{i===10?<span className="devTitle">{p}</span>:p}{i===4&&updates.length>0&&<b>{updates.length}</b>}</button></div>})}
 <footer>{bridge&&self&&<div className="self"><p title={self.status}>GitStore {self.current}</p><button disabled={working||self.checking} title={self.status} onClick={()=>bridge.postMessage("self-check")}>{self.checking?"Checking…":self.status.startsWith("Check failed")?"Retry update check":"Check for updates"}</button></div>}{bridge&&<button disabled={working} onClick={()=>request('scan')}><RotateCcw size={16}/>{working?'Working…':'Refresh library'}</button>}</footer></aside>
 return <>
 <header>{wordmark}<label><Search size={18}/><input ref={input} placeholder={(page===11||platform||page===1||downloadPage)?"Search "+pages[page]+"…":"Search apps, repositories…"} aria-label={(page===11||platform||page===1||downloadPage)?"Search "+pages[page]:"Search all apps"} value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')search('')}}/>{query.trim()?<button aria-label="Clear search" onClick={()=>search('')}><X size={16}/></button>:<kbd>{shortcut}</kbd>}</label><span className="demo">{bridge?(working?'Working…':ready?'WinGet · '+installed.length+' installed':'WinGet unavailable'):'GitStore · 1.00.03'}</span><Account/><button className="theme" aria-label={light?'Use dark theme':'Use light theme'} onClick={()=>setLight(!light)}>{light?<Moon size={18}/>:<Sun size={18}/>}</button></header>
 {navigation}
 <main>
 {page===11?<Trending query={query} actions={repo=>{const a=allApps.find(x=>x[1].toLowerCase()===repo.toLowerCase());return a&&plan(a)?action(a):null}}/>:<article>{bridge&&self?.available&&<div className="heading offer"><strong>GitStore {self.available} available</strong><button className="primary" disabled={working||self.checking} onClick={()=>bridge.postMessage("self-install")}>Update &amp; restart</button></div>}<div className="heading"><h1>{q&&!platform&&page!==1&&!downloadPage?'Search results':page===0?'Discover':pages[page]}</h1>{(q||cat!=='All')&&<span className="count">{visible.length} results</span>}
 {!q&&page===4&&updates.length>0&&<button className="primary" disabled={working||!ready} onClick={()=>request("update-all")}>Update All ({updates.length})</button>}</div>
 {page===4&&self&&<p>GitStore {self.current} · {self.status}</p>}
 {(page<3||downloadPage||platform||q)?<nav>{(page===1||downloadPage||page>=5&&page<=7||page===0&&!!q)&&<button aria-pressed={direct} onClick={()=>setDirect(!direct)}><Download size={14}/>Direct install only</button>}{page===1&&<button aria-pressed={!direct} onClick={()=>setDirect(false)}>All repositories</button>}{(developer?["All","Libraries","Frameworks"]:platform?categories.filter(c=>c==="All"||source.some(a=>a[2]===c)):categories).map(c=><button key={c} aria-pressed={cat===c} onClick={()=>filter(c)}>{c}</button>)}</nav>:null}
 {home&&<>
 {welcome&&<section className="welcome">
 <div><strong>Browse, then confirm the package</strong>
 <p>Press {shortcut} to search by app name, repository or package ID. Open a listing to review the GitHub project before installing. On the web, copy the WinGet, Homebrew or Flatpak command. Desktop builds ask for confirmation first.</p></div>
 <button onClick={()=>{setWelcome(false);try{localStorage.setItem('gitstore.welcome','1')}catch{}}}>Got it</button>
 </section>}
 {spotlight&&<>
 <section className="hero">
 <Chip app={spotlight}/>
 <div className="feature"><small><Star aria-hidden="true" size={21} fill="currentColor"/> App of the day</small>
 <h2><button className="heroName" onClick={()=>show(spotlight)}>{spotlight[0]}</button></h2><p>{spotlight[3]}</p><div className="surge">By {creator(spotlight)} · ★ {spotlight[8]?.toLocaleString("en-US")} · Created in the last 30 days</div>
 <div className="controls">{action(spotlight)}</div></div>
 </section>
 {mentions.length>0&&<>
 <div className="heading"><h3>Special mentions</h3></div>
 <section className="mentions" aria-label="Special mentions">{mentions.map(a=><div className="mention" key={a[1]}>
 {mark(a)}<div className="name"><h4><button onClick={()=>show(a)}>{a[0]}</button></h4><p>{a[3]}</p><div className="maker">By {creator(a)} · ★ {a[8]?.toLocaleString("en-US")}</div></div>{action(a)}
 </div>)}</section></>}
 </>}
 <div className="heading"><h3>Essential tools</h3><button onClick={()=>go(5)}>Windows apps <ArrowRight size={15}/></button></div>
 <section className="cards">{[featured[0],featured[2],featured[3]].map(a=><div className="card" key={a[1]}>
 <div className="summary">{mark(a)}<div><h4><button onClick={()=>show(a)}>{a[0]}</button></h4><span>{a[2]}</span></div></div>
 <p>{a[3]}</p><div className="controls">{action(a)}<button onClick={()=>show(a)} aria-label={'More about '+a[0]}><Info size={17}/></button></div></div>)}</section>
 </>}
 {!home&&visible.map(a=><div className="row" key={a[1]}>
 {(developer||!q)&&(page===1||downloadPage||platform)&&<em>{(developer||direct?visible:source).indexOf(a)+1}</em>}
 {mark(a)}<div className="name"><h4><a href={"https://github.com/"+a[1]} target="_blank" rel="noreferrer" title={'View '+a[0]} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();show(a)}}}>{a[0]}</a></h4><p>{downloadPage?"↓ "+downloads.count(a)+" downloads · "+a[1]:a[1]}{downloadPage?"":a[9]&&!platform&&a[8]!=null?" · "+a[8].toLocaleString("en-US")+" star events"+(platform?"":" · "+a[10]):a[8]!=null?" · ★ "+a[8].toLocaleString("en-US"):a[9]&&!platform&&a[10]?" · "+a[10]:""}</p></div>
 <span>{!q&&(page===3||page===4)?state[idOf(a)].filter(Boolean).join(' → '):a[2]}</span>{page===3&&bridge?<div className="manage">{state[idOf(a)][1]&&action(a)}<button className="action remove" disabled={working||!ready} title={idOf(a)} aria-label={'Uninstall '+a[0]} onClick={()=>request('uninstall '+idOf(a))}>Uninstall</button></div>:action(a)}</div>)}
 {!home&&!visible.length&&<section className="empty">{!q&&(page===3||page===4)?(working?'Checking WinGet…':!ready?'Refresh the library to retry.':page===4?'No available updates for supported apps.':'No supported apps detected.'):<>No matching apps.<button onClick={()=>go(page)}>Clear filters</button></>}</section>}
 </article>}</main>
 <dialog ref={modal} aria-labelledby="app-name" onClose={()=>{show(undefined);setCopyStatus('Copy command')}} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
 {details&&<div className="panel">
 <div className="heading"><small>{details[2]}</small><button aria-label="Close details" onClick={()=>modal.current?.close()}><X size={18}/></button></div>
 <AppProfile key={details[1]} app={details} plan={selected}/>
 {details[8]!=null&&<p><Star size={14}/> {details[8].toLocaleString("en-US")} {details[9]&&!platform?'star events':'stars'}</p>}
 {selected&&!(selected.os==='Windows'?bridge:desktopOS===selected.os)?<div className="installHelp">
 <h4>Install on {selected.os}</h4>
 <p>Open GitStore on {selected.os}, select {details[0]} and confirm the package from {selected.source}. {selected.os==='Windows'?'Requires WinGet.':selected.os==='Mac'?'Requires Homebrew.':'Requires Flatpak and the Flathub remote.'}</p>
 <a href="https://github.com/harshpreeetsingh/Git-Store/releases/latest" target="_blank" rel="noreferrer">Get GitStore for {selected.os} ↗</a>
 <p>Or use this command in your terminal.</p><code>{selected.command}</code>
 <p className="hint">{installHelp(selected.os)}</p>
 <button className="repoLink" onClick={async()=>{
  try{await navigator.clipboard.writeText(selected.command);setCopyStatus('Copied')}
  catch{setCopyStatus('Select and copy the command above')}
 }}>{copyStatus}</button></div>:
 <div className="primaryActions" onClick={e=>{if((e.target as Element).closest('button'))modal.current?.close()}}>{action(details,true)}</div>}
 </div>}</dialog>{message&&<div role="status"><div className="taskMessage">{message}{!working&&failureHint(message)&&<p className="hint">{failureHint(message)}</p>}{working&&library.stage&&<div className="transfer"><div>{library.stage}{library.percent!=null&&<b>{library.percent}%</b>}</div><progress aria-label={library.stage} max={100} value={library.percent??undefined}/></div>}</div>{!working&&<button aria-label="Dismiss" onClick={()=>setLibrary({...library,message:''})}><X size={16}/></button>}</div>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)

