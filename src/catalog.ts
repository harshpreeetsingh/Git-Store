import {CodeXml, Clapperboard, AudioLines, Zap, ShieldCheck, Terminal, PenTool, Globe, NotebookPen, Box, Film, Camera, FolderSync, MessagesSquare, KeyRound} from 'lucide-react'

export const featured = [
 ['Visual Studio Code','microsoft/vscode','Development','Edit, debug and run code in one workspace.',CodeXml,'#249fff','1.98','1.96'],
 ['PowerToys','microsoft/PowerToys','Utilities','Arrange windows, remap keys and pick colors.',Zap,'#ac89ff','0.91'],
 ['OBS Studio','obsproject/obs-studio','Media','Record your screen and stream live video.',Clapperboard,'#c7d3e2','31.1','30.2'],
 ['Bitwarden','bitwarden/clients','Security','Keep passwords in an encrypted vault.',ShieldCheck,'#538aff','2025.4','2025.4'],
 ['Audacity','audacity/audacity','Media','Record and edit multitrack audio.',AudioLines,'#f7ac43','3.7'],
 ['Windows Terminal','microsoft/terminal','Development','Work across multiple shells in tabs.',Terminal,'#4bd6b0','1.22','1.21'],
 ['Krita','KDE/krita','Design','Draw and paint with customizable brushes.',PenTool,'#f489bb','5.2'],
 ['Brave','brave/brave-browser','Internet','Browse with built-in tracker blocking.',Globe,'#ff8255','1.77'],
 ['Joplin','laurent22/joplin','Productivity','Organize notes and tasks with Markdown.',NotebookPen,'#74b6ff','3.2','3.2'],
 ['7-Zip','ip7z/7zip','Utilities','Compress and extract archives.',Box,'#e0cb99','24.09'],
 ['Shotcut','mltframework/shotcut','Media','Cut and arrange video on a timeline.',Film,'#42c3d8','25.01'],
 ['ShareX','ShareX/ShareX','Utilities','Capture and annotate screenshots.',Camera,'#ed7891','17.0'],
 ['Syncthing','syncthing/syncthing','Productivity','Sync folders directly between devices.',FolderSync,'#55c1fe','1.29'],
 ['Signal','signalapp/Signal-Desktop','Internet','Send private messages from your desktop.',MessagesSquare,'#7298ff','7.42'],
 ['KeePassXC','keepassxreboot/keepassxc','Security','Manage passwords in a local database.',KeyRound,'#7cc679','2.7']
] as const

import snapshot from './github.json'
export type Entry = readonly [string,string,string,string,typeof Box,string,string,string?,number?,string?,string?]
const category=(tags:string)=>/video|audio|music|media/.test(tags)?'Media':/editor|terminal|coding|developer|programming|ide\b/.test(tags)?'Development':/browser|network|vpn|proxy/.test(tags)?'Internet':/password|security|encryption/.test(tags)?'Security':/design|drawing|image/.test(tags)?'Design':/notes|productivity|todo/.test(tags)?'Productivity':'Utilities'
function entry(r:typeof snapshot.top[number]):Entry{
 const known=featured.find(a=>a[1].toLowerCase()===r.repo.toLowerCase())
 const c=known?.[2]??category(r.tags)
 const style=known??featured.find(a=>a[2]===c)!
 return [known?.[0]??r.repo.split('/')[1],r.repo,c,known?.[3]??(r.description||r.repo),style[4],style[5],known?.[6]??'Demo',known?.[7],r.stars]
}
export const top=snapshot.top.map(entry),weekly=snapshot.week.map(entry)
import developer from './developer.json'
export const developerDate=developer.date
const devEntries=developer.rows.map((r):Entry=>{
 const tags=r.tags.split(' ')
 const kind=tags.includes('library')?(tags.includes('framework')?'Both':'Library'):'Framework'
 return [r.repo.split('/')[1],r.repo,kind,r.description,kind==='Library'?Box:CodeXml,kind==='Library'?'#ac89ff':'#55c1fe','Demo',undefined,r.stars]
})
import extra from './moreApps.json'
export const extras=extra.map(([name,repo,description]):Entry=>[name,repo,category(description.toLowerCase()),description,Box,'#4493f8','Latest',undefined,undefined,'https://github.com/'+repo+'/releases','Windows'])
import listings from './platform-apps.json'
const platformApps=listings.map((rows,i)=>rows.map((r):Entry=>{
 const original=featured.find(a=>a[1].toLowerCase()===r.repo.toLowerCase())
 const style=original??featured.find(a=>a[2]===r.category)
 return [r.name,r.repo,r.category,r.description,style?.[4]??Box,style?.[5]??'#55c1fe',original?.[6]??'Demo',original?.[7],r.events,r.url,['Windows','Mac','Linux','Android','iOS'][i]]
}))
export const charts=[...platformApps,devEntries]
export const platformDate=snapshot.platformDate
export const argus:Entry=['Argus','Ray-lea/Argus','Utilities','What made your PC freeze last night? Rewind up to 30 days and see which apps used the most CPU and memory.',Zap,'#7adfab','Latest',undefined,undefined,'https://github.com/Ray-lea/Argus/releases/latest','Windows']
export const apps=[...new Map<string,Entry>([...platformApps.flat().reverse(),...featured,...extras,argus].map(a=>[a[1].toLowerCase(),a])).values()]
export const initial=Object.fromEntries(apps.map(a=>[a[1],a[7]])) as Record<string,string|undefined>
export const date=snapshot.date
