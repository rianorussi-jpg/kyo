import React,{useEffect,useState} from 'react'
import {KitchenGate,KitchenMode} from './KitchenMode.jsx'
import {supabase,supabaseConfigured} from './supabase'

function useAuth(){
  const [session,setSession]=useState(null)
  const [profile,setProfile]=useState(null)
  const [loading,setLoading]=useState(supabaseConfigured)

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
          setProfile(null)
          setLoading(false)
          return
        }

        setSession(data.session||null)

        if(!data.session){
          setProfile(null)
          setLoading(false)
        }
      })
      .catch(error=>{
        console.error('Kitchen session load error',error)

        if(!alive)return

        setSession(null)
        setProfile(null)
        setLoading(false)
      })

    const {data:{subscription}}=
      supabase.auth.onAuthStateChange((_event,next)=>{
        if(!alive)return

        setSession(next||null)

        if(next){
          setLoading(true)
        }else{
          setProfile(null)
          setLoading(false)
        }
      })

    return()=>{
      alive=false
      subscription.unsubscribe()
    }
  },[])

  useEffect(()=>{
    if(!supabase)return

    if(!session?.user){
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
            userId:session.user.id,
            email:session.user.email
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
