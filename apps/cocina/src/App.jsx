import React,{useEffect,useRef,useState} from 'react'
import {KitchenGate,KitchenMode} from './KitchenMode.jsx'
import {supabase,supabaseConfigured} from './supabase'

function useAuth(){
  const [session,setSession]=useState(null)
  const [profile,setProfile]=useState(null)
  const [loading,setLoading]=useState(supabaseConfigured)

  const currentUserIdRef=useRef(null)

  useEffect(()=>{
    if(!supabase){
      setLoading(false)
      return
    }

    let alive=true

    const initialize=async()=>{
      const {data,error}=await supabase.auth.getSession()

      if(!alive)return

      if(error){
        console.error('Kitchen session load error',error)

        currentUserIdRef.current=null
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }

      const next=data.session||null

      currentUserIdRef.current=next?.user?.id||null
      setSession(next)

      if(!next){
        setProfile(null)
        setLoading(false)
      }
    }

    initialize()

    const {data:{subscription}}=
      supabase.auth.onAuthStateChange((_event,next)=>{
        if(!alive)return

        const nextUserId=next?.user?.id||null
        const userChanged=
          currentUserIdRef.current!==nextUserId

        currentUserIdRef.current=nextUserId

        setSession(next||null)

        if(!next){
          setProfile(null)
          setLoading(false)
          return
        }

        /*
         * Supabase puede emitir eventos de Auth cuando el navegador
         * vuelve a esta pestaña o refresca el token.
         *
         * Si sigue siendo exactamente el mismo usuario, conservamos
         * el acceso de cocina que ya cargamos y NO mostramos otra vez
         * "Comprobando acceso...".
         */
        if(userChanged){
          setProfile(null)
          setLoading(true)
        }
      })

    return()=>{
      alive=false
      subscription.unsubscribe()
    }
  },[])

  useEffect(()=>{
    if(!supabase)return

    const user=session?.user

    if(!user){
      setProfile(null)
      setLoading(false)
      return
    }

    let alive=true

    const loadKitchenAccess=async()=>{
      setLoading(true)

      const {data,error}=await supabase
        .rpc('kyo_my_kitchen_access')

      if(!alive)return

      if(error){
        console.error(
          'Kitchen access load error',
          error
        )

        setProfile(null)
        setLoading(false)
        return
      }

      const row=Array.isArray(data)
        ? data[0]
        : data

      if(!row){
        console.error(
          'Kitchen access not found',
          {
            userId:user.id,
            email:user.email
          }
        )

        setProfile(null)
        setLoading(false)
        return
      }

      setProfile({
        kitchen_branch:row.kitchen_branch||null,
        is_admin:Boolean(row.is_admin)
      })

      setLoading(false)
    }

    loadKitchenAccess()

    return()=>{
      alive=false
    }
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

  return (
    <KitchenGate auth={auth}>
      <KitchenMode auth={auth}/>
    </KitchenGate>
  )
}
