import assert from 'node:assert/strict'
import {selectDaily} from './src/selection.ts'
import feed from './docs/app/discovery.json' with {type:'json'}
const day=86400000, now=Date.parse(feed.updated)
const rows=feed.apps
const picks=selectDaily(rows,now)
assert.equal(picks.length,6)
assert.equal(new Set(picks.map(r=>r.repo.split('/')[0].toLowerCase())).size,6)
assert.notEqual(picks[0].repo,selectDaily(rows,now+day)[0].repo)
assert.deepEqual(selectDaily(rows,now+31*day),[])
const bad=[{created:new Date(now+day).toISOString()},{repo:'../invalid/target'},{stars:99},{created:new Date(now-31*day).toISOString(),stars:1000000}]
assert.deepEqual(selectDaily(bad.map(r=>({...rows[0],...r})),now),[])
assert.equal(selectDaily([rows[0],{...rows[0],repo:rows[0].repo+'-extra'}],now).length,1)
console.log('Freshness, unique authors, rotation and expiry passed')
