"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Users, Package, FileText, History, Settings, LogOut } from "lucide-react"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { toast } from "@/components/ui/use-toast"

const navItems = [
  { name: "My Bills", href: "/app/billing/history", icon: History },
  { name: "Clients", href: "/app/clients", icon: Users },
  { name: "Articles", href: "/app/articles", icon: Package },
  { name: "Create Bill", href: "/app/billing/create", icon: FileText },
  { name: "Settings", href: "/app/settings", icon: Settings },
]

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast({ title: "Error signing out", description: error.message, variant: "destructive" })
    } else {
      router.push("/")
    }
  }

  return (
    <div className="flex h-full w-[260px] flex-col border-r border-[var(--border-color)] bg-gradient-to-b from-[rgba(255,255,255,0.6)] to-[rgba(238,242,255,0.4)] backdrop-blur-[28px] saturate-[220%] shadow-[var(--glass-gloss)]">
      <div className="flex flex-col px-6 py-10 border-b border-[var(--header-border)] mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1d4ed8] via-[#0d9488] to-[#10b981] flex items-center justify-center shadow-lg shadow-teal-500/20 shrink-0">
             <span className="text-white font-bold text-lg tracking-tighter">IZ</span>
          </div>
          <h2 className="text-[1.5rem] font-black tracking-tighter text-[var(--text-title)] m-0">IZ-STOCK</h2>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <nav className="flex flex-col gap-1 px-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/") && item.href !== "/app"
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-5 py-4 text-[1rem] font-bold transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
                  isActive
                    ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-color)] border-l-4 border-[var(--nav-active-color)] translate-x-1"
                    : "text-[var(--text-secondary)] hover:bg-[var(--btn-hover-bg)] hover:text-[var(--text-primary)] hover:translate-x-1.5"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
      
      <div className="mt-auto border-t border-[var(--border-color)] p-6 flex flex-col gap-4">
        <div className="text-center text-xs text-[var(--text-secondary)] font-medium">
          Created by <span className="font-bold text-[var(--text-primary)]">Izhan Hussain</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--btn-hover-bg)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-sm)]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  )
}
