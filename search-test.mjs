import assert from 'node:assert/strict'
import {matchesQuery,queryTokens,searchScore,searchText} from './src/search.ts'
import {failureHint,installHelp} from './src/hints.ts'

assert.deepEqual(queryTokens('  Power   Toys  '),['power','toys'])
assert.deepEqual(queryTokens('   '),[])

const powerToys=['PowerToys','microsoft/PowerToys','Utilities','Arrange windows, remap keys and pick colors.']
const vscode=['Visual Studio Code','microsoft/vscode','Development','Edit, debug and run code in one workspace.']
assert.match(searchText(powerToys),/microsoft\.powertoys/)
assert.equal(matchesQuery(powerToys,'Microsoft.PowerToys'),true)
assert.equal(matchesQuery(powerToys,'power toys'),true)
assert.equal(matchesQuery(vscode,'vs code'),true)
assert.equal(matchesQuery(powerToys,'vs code'),false)
assert.equal(matchesQuery(powerToys,'   '),true)
assert(searchScore(powerToys,'PowerToys')<searchScore(powerToys,'windows'))
assert(searchScore(vscode,'Visual Studio Code')<=searchScore(vscode,'code'))
const vscodium=['VSCodium','VSCodium/vscodium','Development','A community-driven binary distribution of Microsoft VS Code.']
assert(searchScore(vscode,'vs code')<searchScore(vscodium,'vs code'))

assert.equal(failureHint('Cancelled. No packages changed.'),'')
assert.match(failureHint('WinGet unavailable. Check App Installer and refresh.'),/App Installer/)
assert.match(failureHint('Microsoft.PowerToys · WinGet 0x8A150014 No package found'),/package ID/)
assert.match(installHelp('Linux'),/flathub/)
assert.match(installHelp('Mac'),/brew.sh/)
assert.match(installHelp('Windows'),/winget --version/)
console.log('Search tokens, package IDs and install hints passed')
