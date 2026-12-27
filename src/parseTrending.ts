export function parseTrending(html:string){
 const template=document.createElement('template')
 template.innerHTML=html
 const root=template.content
 const languages=Array.from(root.querySelectorAll('#select-menu-language a[href]'),a=>({
  name:a.textContent?.trim()||"", slug:a.getAttribute('href')!.split('?')[0].split('/').pop()!
 })).filter(l=>l.name && !['developers','trending',''].includes(l.slug))
 const rows=Array.from(root.querySelectorAll('article.Box-row'),row=>{
  const text=(s:string)=>row.querySelector(s)?.textContent?.trim().replace(/\s+/g,' ')||''
  const path=(s:string)=>row.querySelector(s)?.getAttribute('href')?.slice(1)||''
  const dev=!!row.id
  const repo=path(dev?':scope article h1 a':'h2 a')
  const id=dev?path('h1 a'):repo
  const people=Array.from(row.querySelectorAll('a img'),img=>({
   user:img.closest('a')!.getAttribute('href')!.slice(1),src:img.getAttribute('src')||''
  })).filter(p=>/^https:\/\/avatars\.githubusercontent\.com\//.test(p.src))
  return {id,repo,people,name:text('h1 a'),org:text('.Truncate-text'),sponsor:path('a[href^="/sponsors/"]'),
   description:text(dev?':scope article .mt-1':'p'),language:text('[itemprop=programmingLanguage]'),
   color:row.querySelector<HTMLElement>('.repo-language-color')?.style.backgroundColor||'',
   stars:text('a[href$="/stargazers"]'),forks:text('a[href$="/forks"]'),gain:text('.float-sm-right')}
 }).filter(r=>r.id)
 return {rows,languages}
}
