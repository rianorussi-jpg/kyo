import React,{useEffect,useState} from 'react'
import {KitchenGate,KitchenMode} from './KitchenMode.jsx'
import {supabase,supabaseConfigured} from './supabase'

function useAuth(){
  const [session,setSession]=useState(null)
  const [profile,setProfile]=useState(null)
  const [loading,setLoading]=useState(supabaseConfigured)

  const loadProfile=async user=>{
    if(!supabase||!user){
      setProfile(null)
      return null
    }

    const {data,error}=await supabase
      .from('profiles')
      .select('*')
      .eq('id',user.id)
      .maybeSingle()

    if(error){
      console.error('Kitchen profile load error',error)
      setProfile(null)
      return null
    }

    setProfile(data||null)
    return data||null
  }

  useEffect(()=>{
    if(!supabase){
      setLoading(false)
      return
    }

    let alive=true

    supabase.auth.getSession()
      .then(({data,error})=>{
        if(!alive)return

        if(error){
          console.error('Kitchen session load error',error)
          setSession(null)
          setLoading(false)
          return
        }

        setSession(data.session||null)
        setLoading(false)
      })
      .catch(error=>{
        console.error('Kitchen session load error',error)
        if(!alive)return
        setSession(null)
        setLoading(false)
      })

    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{
      if(!alive)return

      // No hacemos llamadas async a Supabase dentro de este callback.
      // El perfil se carga en el effect separado de abajo.
      setSession(next||null)
      setLoading(false)
    })

    return()=>{
      alive=false
      subscription.unsubscribe()
    }
  },[])

  useEffect(()=>{
    loadProfile(session?.user)
  },[session?.user?.id])

  return {
    session,
    user:session?.user||null,
    profile,
    loading
  }
}

export default function App(){
  const auth=useAuth()
  return <KitchenGate auth={auth}><KitchenMode auth={auth}/></KitchenGate>
}
