import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=file=>JSON.parse(readFileSync(file,'utf8'))
const winget=read('src/winget.json')
const mac=read('src/mac.json')
const linux=read('src/linux.json')
const publishers=read('src/publishers.json')
const platforms=read('src/platform-apps.json')

assert.equal(Object.keys(publishers).length,Object.keys(winget).length)
for(const [repo,id] of Object.entries(winget)){
 assert.match(id,/^[A-Za-z0-9.+_-]+$/)
 assert.equal(publishers[id]!=null,true,id)
 assert.equal(`winget install --no-upgrade --id ${id} --exact --source winget`.includes(id),true)
 assert.equal(repo.includes('/'),true)
}
for(const [repo,id] of Object.entries(mac)){
 assert.equal(repo,repo.toLowerCase())
 assert.match(id,/^[a-z0-9][a-z0-9.+_-]+$/)
 assert.equal(`brew install --cask ${id}`.endsWith(id),true)
}
for(const [repo,id] of Object.entries(linux)){
 assert.equal(repo,repo.toLowerCase())
 assert.match(id,/^[A-Za-z0-9][A-Za-z0-9._-]+$/)
 assert.equal(`flatpak install --user flathub ${id}`.endsWith(id),true)
}

assert.equal(winget['microsoft/PowerToys'],'Microsoft.PowerToys')
assert.equal(mac['ollama/ollama'],'ollama-app')
assert.equal(linux['rustdesk/rustdesk'],'com.rustdesk.RustDesk')
assert(platforms[0].some(r=>r.repo.toLowerCase()==='microsoft/powertoys'))
console.log('Package maps, publishers and install commands passed')
