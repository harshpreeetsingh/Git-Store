export type Candidate={repo:string,description:string,created:string,stars:number,growth?:number}
const ms=86400000
export function selectDaily(rows:Candidate[], now:number){
 const day=new Date(now)
 const index=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/ms
 const ranked=rows.filter(r=>r&&typeof r.repo==='string'&&/^[\w-]+\/[\w.-]+$/.test(r.repo)&&
  typeof r.description==='string'&&r.description.length<=155&&r.description.trim()&&
  Number.isSafeInteger(r.stars)&&r.stars>=100&&typeof r.created==='string'&&
  Date.parse(r.created)<=now&&now-Date.parse(r.created)<=30*ms)
 const score=(r:Candidate)=>{
  const pace=r.stars/(2+(now-Date.parse(r.created))/ms)
  return typeof r.growth==='number'&&Number.isFinite(r.growth)?0.35*pace+0.65*Math.max(0,r.growth):pace
 }
 ranked.sort((a,b)=>score(b)-score(a)||a.repo.localeCompare(b.repo))
 const owners=new Set<string>()
 const pool=ranked.filter(r=>{
  const owner=r.repo.split('/')[0].toLowerCase()
  if(owners.has(owner))return false
  owners.add(owner)
  return true
 })
 if(!pool.length)return []
 // Rotate the lead among the fastest growing releases and spread mentions across creators.
 const first=pool.splice(index%Math.min(5,pool.length),1)[0]
 const start=pool.length?(index*5)%pool.length:0
 return [first,...pool.slice(start).concat(pool.slice(0,start)).slice(0,5)]
}
