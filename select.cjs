const fs=require('fs')
const charts=require('./candidates.json')
const reject=new Set(('swiftformat copilotforxcode cua battery claude-desktop-debian atom mist monolith lighttable sourcetrail kitematic beaker archwsl openface libreHardwareMonitor librehardwaremonitor windows95 shadowsocksr-csharp shadowsocksr-windows qv2ray dnspy edex-ui notable captUra devhub godot-demo-projects flipper ungit archisteamfarm bloop oni keeweb locale-emulator shadowsocks-ios bitcoin-core unsloth neovim powershell imagemagick nvtop conky xonsh monkey lovr qpdf linuxdeployqt vifm appium-desktop spectrum wewechat upterm trilium ferdi bloomrpc shadowsocks-qt5 polar-bookshelf desktop-old t3code metacubexd prompt-optimizer greenTunnel quick_redis_blog slint smarttube espeak-ng ogre bluetooth-le-spam photoeditor termux-api termux-styling termux-widget termux-boot termux-tasker osmdroid androidnetworktools busybox mpd jellyfin-androidtv android-touch-helper rxmarbles breadwallet-ios knil').toLowerCase().split(' '))
const categories=[
 ['Games',/game|emulator|chess|gaming|puzzle|sudoku|minecraft|solitaire|roguelike|platformer/],
 ['Security',/password|privacy|encrypted|authenticator|vault|firewall|security|encryption/],
 ['Design',/drawing|photo edit|graphics|image edit|illustrat|painting|design|modeling|cad\b|pixel art/],
 ['Media',/music|podcast|player|audio|video|photo|media|streaming|screenshot|camera|recording|radio|youtube/],
 ['Internet',/browser|vpn|proxy|messag|chat|social|email|mail |network|mastodon|torrent|telegram|downloader|reddit|ssh |remote desktop/],
 ['Development',/developer|debug|code editor| IDE\b|database|terminal|programming|git client|sql|coding|developer tools/],
 ['Productivity',/note|task|calendar|productivity|markdown|reader|pdf|office|todos?|writing|habit|document|time track|journal|planning|reminder|book/]]
const output=charts.map((rows,i)=>rows.filter(x=>!reject.has(x.repo.split('/')[1].toLowerCase())&&!/\b(sample browser|android tv|termux:|library demo|test harness|demonstration app)\b/i.test(x.name)&&!(i===4&&['xbmc/xbmc','trailer','trust-wallet-ios','swiftHN'].some(t=>x.repo.toLowerCase().endsWith(t.toLowerCase())))).slice(0,200).map(x=>{
 x.name=x.name.replaceAll('_',' ')
 if(!i)x.url='https://github.com/'+x.repo+'/releases'
 x.category=categories.find(([c,r])=>r.test((x.name+' '+x.description).toLowerCase()))?.[0]||'Utilities'
 return x
}))
for(let a of output){
 console.log(a.length,a.at(-1).events)
 if(a.length!==200||new Set(a.map(x=>x.repo.toLowerCase())).size!==200||a.some((x,i)=>!/^https:\/\/(github.com|apps.apple.com|formulae.brew.sh|f-droid.org)\//.test(x.url)||i&&x.events>a[i-1].events))throw Error('Invalid chart')
}
fs.writeFileSync('src/platform-apps.json',JSON.stringify(output))

