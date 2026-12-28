/// <reference types="vite/client" />
import {ClerkProvider,SignInButton,UserButton,useAuth} from '@clerk/react'
import {useRef,useEffect,useState} from 'react'
import {FaApple,FaGithub,FaMicrosoft} from 'react-icons/fa'
import {FcGoogle} from 'react-icons/fc'
import {AuthClient,type User} from '@supabase/auth-js'
import {X} from 'lucide-react'

const key=import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const local=['localhost','127.0.0.1'].includes(location.hostname)
const url=import.meta.env.VITE_SUPABASE_URL
const publishable=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const useSupabase=local||(location.protocol==='https:' && import.meta.env.VITE_PUBLIC_AUTH_ORIGIN===location.origin)
const client=useSupabase && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && publishable?.startsWith('sb_publishable_')
 ? new AuthClient({url:url+'/auth/v1',headers:{apikey:publishable},flowType:'pkce',storage:sessionStorage,storageKey:'gitstore-account',detectSessionInUrl:true}):null
const providers=[['github','GitHub',FaGithub],['google','Google',FcGoogle],['azure','Microsoft',FaMicrosoft],['apple','Apple',FaApple]] as const

function SupabaseAccount({auth}:{auth:InstanceType<typeof AuthClient>}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [user,setUser]=useState<User|null>(null)
 const [error,setError]=useState('')
 const [available,setAvailable]=useState<Record<string,boolean>>({})
 const [busy,setBusy]=useState(false)
 useEffect(()=>{
  const {data}=auth.onAuthStateChange((_,session)=>setUser(session?.user??null))
  const abort=new AbortController()
  fetch(url+'/auth/v1/settings',{headers:{apikey:publishable},signal:abort.signal})
   .then(r=>r.ok?r.json():Promise.reject()).then(s=>setAvailable(s.external||{}))
   .catch(()=>{if(!abort.signal.aborted)setError('Could not load sign-in options. Reload to retry.')})
  if(/[?&](code|error)=/.test(location.search))auth.initialize().then(({error})=>{
   history.replaceState(null,'',location.pathname)
   if(error)setError('Sign-in was cancelled or failed. Please try again.')
   dialog.current?.showModal()
  })
  return ()=>{abort.abort();data.subscription.unsubscribe()}
 },[auth])
 async function run(action:()=>Promise<{error:unknown}>){
  setBusy(true);setError('')
  try{if((await action()).error)throw Error()}
  catch{setError('Could not complete that request. Please try again.')}
  finally{setBusy(false)}
 }
 return <>
 <button className="accountBtn" onClick={()=>dialog.current?.showModal()}>{user?'Account':'Sign in'}</button>
 <dialog className="account" ref={dialog} aria-labelledby="auth-title">
 <button className="dismissAccount" aria-label="Close account" onClick={()=>dialog.current?.close()}><X size={18}/></button>
 <h2 id="auth-title">{user?'Your account':'Sign in to GitStore'}</h2>
 {user?<><p>{user.email||user.user_metadata.full_name}</p>
 <button disabled={busy} onClick={()=>run(()=>auth.signOut({scope:'local'}))}>Sign out</button></>:<>
 {providers.map(([provider,name,Logo])=>available[provider]===true&&<button key={provider} disabled={busy} onClick={()=>run(()=>auth.signInWithOAuth({provider,options:{redirectTo:location.origin+location.pathname,scopes:provider==='azure'?'email':undefined}}))}><Logo size={20}/>Continue with {name}</button>)}
 {!providers.some(([id])=>available[id])&&!error&&<p>No sign-in providers available yet.</p>}
 <p>GitStore uses Supabase to store your account ID, email and shared profile details. Your session stays in this tab.</p></>}
 {!local&&<p><a href="../privacy.html" target="_blank" rel="noopener noreferrer" style={{color:"#58a6ff"}}>Privacy and account deletion</a></p>}
 {error&&<p role="alert">{error}</p>}
 </dialog></>
}
function Connected(){
 const {isSignedIn,isLoaded}=useAuth()
 return isSignedIn?<UserButton/>:<SignInButton mode="modal"><button className="accountBtn" disabled={!isLoaded}>Sign in</button></SignInButton>
}
export function Account(){
 const dialog=useRef<HTMLDialogElement>(null)
 if(client)return <SupabaseAccount auth={client}/>
 if((local&&key?.startsWith('pk_test_'))||(location.protocol==='https:'&&key?.startsWith('pk_live_')))
 return <ClerkProvider publishableKey={key}><Connected/></ClerkProvider>
 if(import.meta.env.PROD)return null
 return <>
 <button className="accountBtn" onClick={()=>dialog.current?.showModal()}>Sign in</button>
 <dialog className="account" ref={dialog} aria-labelledby="account-title">
 <button className="dismissAccount" aria-label="Close account" onClick={()=>dialog.current?.close()}><X size={18}/></button>
 <h2 id="account-title">Sign in to GitStore</h2>
 {([['GitHub',FaGithub],['Google',FcGoogle],['Apple',FaApple],['Microsoft',FaMicrosoft]] as const).map(([name,Logo])=><button key={name} disabled><Logo size={20}/>Continue with {name}</button>)}
 <p className="authNote">Sign-in is unavailable in this preview.</p>
 </dialog></>
}
