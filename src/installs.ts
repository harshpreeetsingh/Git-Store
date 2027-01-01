import mac from './mac.json'
import linux from './linux.json'
import ids from './winget.json'
import publishers from './publishers.json'
import media from './media.json'
import type {Entry} from './catalog'

const windows=new Map(Object.entries(ids).map(([repo,id])=>[repo.toLowerCase(),id]))
const casks=new Map(Object.entries(mac).map(([repo,id])=>[repo.toLowerCase(),id]))
const flatpaks=new Map(Object.entries(linux).map(([repo,id])=>[repo.toLowerCase(),id]))
const byPublisher=new Map(Object.entries(publishers))
const gallery=new Map(Object.entries(media).map(([repo,data])=>[repo.toLowerCase(),data]))
export const pictures=(app:Entry)=>gallery.get(app[1].toLowerCase())
export const idOf=(app:Entry)=>windows.get(app[1].toLowerCase())||''
export type Platform='Windows'|'Mac'|'Linux'|'Android'|'iOS'
export const desktopOS:Platform|undefined=navigator.userAgent.includes('GitStoreMac/')?'Mac':navigator.userAgent.includes('GitStoreLinux/')?'Linux':undefined
export function planFor(app:Entry,os:Platform){
 const key=app[1].toLowerCase()
 const id=os==='Windows'?windows.get(key):os==='Mac'?casks.get(key):os==='Linux'?flatpaks.get(key):undefined
 if(!id)return
 if(os==='Windows')return {id,os,source:'WinGet',publisher:byPublisher.get(id),command:'winget install --no-upgrade --id '+id+' --exact --source winget'}
 if(os==='Mac')return {id,os,source:'Homebrew',command:'brew install --cask '+id,url:'https://formulae.brew.sh/cask/'+id}
 return {id,os,source:'Flathub',command:'flatpak install --user flathub '+id,url:'https://flathub.org/apps/'+id}
}
export type Plan=NonNullable<ReturnType<typeof planFor>>
export function nativeInstall(plan:Plan){
 if(plan.os!==desktopOS||plan.os==='Windows')return
 location.href='gitstore-install://package/'+encodeURIComponent(plan.id)
}
