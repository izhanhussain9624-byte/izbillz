"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import { toast } from "@/components/ui/use-toast"
import { AuthComponent } from "@/components/ui/sign-up"

export default function AuthPage() {
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.push("/app")
      }
    })
  }, [router])

  const handleAuth = async (emailStr: string, passwordStr: string, isSignUp: boolean) => {
    try {
      const { error } = isSignUp
        ? await supabase.auth.signUp({ email: emailStr, password: passwordStr })
        : await supabase.auth.signInWithPassword({ email: emailStr, password: passwordStr })

      if (error) throw error

      if (!isSignUp) {
        toast({ title: "Welcome back!", description: "Successfully logged in." })
        router.push("/app")
      } else {
        toast({ title: "Account created", description: "Please check your email to verify your account." })
      }
    } catch (error: any) {
      toast({ title: "Authentication Error", description: error.message, variant: "destructive" })
      throw error // Re-throw to be caught by AuthComponent
    }
  }

  return (
    <AuthComponent 
      brandName="IZ-STOCK" 
      logo={
        <div className="bg-gradient-to-br from-rose-600 to-amber-500 rounded-xl p-1.5 shadow-lg shadow-rose-500/30">
          <span className="text-white font-bold text-xs tracking-tighter px-1">IZ</span>
        </div>
      }
      onAuth={handleAuth}
    />
  )
}
