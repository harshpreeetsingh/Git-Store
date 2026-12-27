import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
export default defineConfig({plugins:[viteSingleFile(),{
 name:'github-trending',
 configureServer(server){
  server.middlewares.use('/api',async(req,res,next)=>{
   const path=req.url||''
   if(!/^\/trending(\/developers)?(\/[a-zA-Z0-9+_%.-]+)?\?since=(daily|weekly|monthly)(&sponsorable=1)?$/.test(path)||path.includes('/.')||path.length>160)return next()
   res.setHeader('Content-Type','text/plain; charset=utf-8')
   res.setHeader('X-Content-Type-Options','nosniff')
   try{
    const response=await fetch('https://github.com'+path,{redirect:'error',signal:AbortSignal.timeout(12000)})
    res.statusCode=response.status
    res.end(await response.text())
   }catch{res.statusCode=502;res.end()}
  })
 }
}],clearScreen:false})
