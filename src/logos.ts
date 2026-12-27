/// <reference types="vite/client" />
const images = import.meta.glob<string>('./logos/*.{png,svg}',{eager:true,import:'default',query:'?url'})
const byRepo = new Map(Object.entries(images).map(([path,url])=>[path.slice(8,-4).replace('__','/').toLowerCase(),url]))
export const logo = (repo:string)=>byRepo.get(repo.toLowerCase())
