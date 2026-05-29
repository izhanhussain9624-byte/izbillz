"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import { Sidebar } from "@/components/Sidebar"
import { Menu } from "lucide-react"
import GradientBarsBackground from "@/components/ui/gradient-bars-background"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem("theme") || "light"
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark")
    } else if (savedTheme === "light") {
      document.documentElement.classList.remove("dark")
    } else if (savedTheme === "system") {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      if (systemDark) {
        document.documentElement.classList.add("dark")
      } else {
        document.documentElement.classList.remove("dark")
      }
    }

    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push("/")
      } else {
        setLoading(false)
      }
    }
    checkSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.push("/")
      }
    })

    return () => subscription.unsubscribe()
  }, [router])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600"></div>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden font-inter font-medium text-[var(--text-primary)] relative">
      {/* Global Animated Gradient Bars Background in White and Gold Theme */}
      <div className="absolute inset-0 pointer-events-none -z-10">
        <GradientBarsBackground
          numBars={15}
          gradientFrom="rgba(30, 64, 175, 0.22)"
          gradientTo="transparent"
          gradientFromAlt="rgba(217, 119, 6, 0.2)"
          animationDuration={3.5}
          backgroundColor="transparent"
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)} 
        />
      )}
      
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>

      <div className="flex flex-1 flex-col overflow-hidden relative z-0">
        {/* Mobile Header */}
        <header className="flex h-16 items-center justify-between border-b border-[var(--border-color)] bg-[var(--card-bg)] backdrop-blur-[28px] px-4 md:hidden shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1d4ed8] via-[#0d9488] to-[#10b981] flex items-center justify-center shadow-md shadow-teal-500/10">
                <span className="text-white font-bold text-sm">IZ</span>
              </div>
              <h1 className="text-lg font-black text-[var(--text-title)]">IZ-STOCK</h1>
          </div>
          <button onClick={() => setSidebarOpen(true)} className="p-2 text-[var(--text-secondary)] bg-[var(--btn-hover-bg)] rounded-xl border border-[var(--border-color)]">
            <Menu className="h-6 w-6" />
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-10 w-full max-w-[1200px] mx-auto overflow-x-hidden">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
