"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabase/client"
import { LogOut, RefreshCw } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

export default function SettingsPage() {
  const { toast } = useToast()
  const handleLogout = async () => {
    if (confirm("Are you sure you want to sign out?")) {
      await supabase.auth.signOut()
      window.location.href = "/" // Redirect to root/login
    }
  }

  const handleRefresh = async () => {
    toast({ title: "Maintenance", description: "Starting system troubleshooting and update check..." })
    
    try {
      // 1. Unregister Service Workers
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (let registration of registrations) {
          await registration.unregister();
        }
      }
      
      // 2. Clear Caches
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (let name of cacheNames) {
          await caches.delete(name);
        }
      }

      toast({ title: "Success", description: "System troubleshooting complete! Reloading..." })
      
      setTimeout(() => {
        window.location.reload();
      }, 1500)
    } catch (err) {
      console.error("Refresh failed:", err);
      toast({ title: "Error", description: "Troubleshooting encountered an error, but reloading anyway.", variant: "destructive" })
      setTimeout(() => window.location.reload(), 2000)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text-title)] tracking-tight">System Settings</h1>
        <p className="text-[var(--text-secondary)] font-medium">Configure your application preferences</p>
      </div>

      <div className="grid gap-6">
        <div className="glass-card rounded-2xl p-8 border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-indigo-950/20 text-center">
          <h2 className="text-xl font-bold mb-2 text-indigo-600 flex items-center justify-center gap-2">
            <RefreshCw className="h-5 w-5" /> Maintenance & Updates
          </h2>
          <p className="text-[var(--text-secondary)] mb-6 font-medium">
            Refresh the software to apply new updates and troubleshoot any glitches. This will reload the application.
          </p>
          <Button 
            onClick={handleRefresh} 
            className="h-12 px-6 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5 transition-all"
          >
            Refresh Software
          </Button>
        </div>

        <div className="glass-card rounded-2xl p-8 border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20 text-center">
          <h2 className="text-xl font-bold mb-2 text-rose-600 flex items-center justify-center gap-2">
            <LogOut className="h-5 w-5" /> Logout
          </h2>
          <p className="text-[var(--text-secondary)] mb-6 font-medium">
            Securely sign out of your account. You will need to log back in to access your data.
          </p>
          <Button 
            onClick={handleLogout} 
            className="h-12 px-6 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-500/30 hover:-translate-y-0.5 transition-all"
          >
            Log Out
          </Button>
        </div>
      </div>
    </div>
  )
}
