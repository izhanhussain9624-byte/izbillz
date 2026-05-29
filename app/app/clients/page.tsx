"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase/client"
import { Client } from "@/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import { Plus, Pencil, Trash2, Search } from "lucide-react"

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [formData, setFormData] = useState({ name: "", phone: "", address: "" })

  useEffect(() => {
    fetchClients()
  }, [])

  const fetchClients = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      setClients(data || [])
    } catch (error: any) {
      toast({ title: "Error fetching clients", description: error.message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const payload = {
        user_id: user.id,
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
      }

      if (editingClient) {
        const { error } = await supabase.from("clients").update(payload).eq("id", editingClient.id)
        if (error) throw error
        toast({ title: "Success", description: "Client updated successfully." })
      } else {
        const { error } = await supabase.from("clients").insert([payload])
        if (error) throw error
        toast({ title: "Success", description: "Client added successfully." })
      }

      setIsDialogOpen(false)
      fetchClients()
    } catch (error: any) {
      toast({ title: "Error saving client", description: error.message, variant: "destructive" })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this client?")) return
    try {
      const { error } = await supabase.from("clients").delete().eq("id", id)
      if (error) throw error
      toast({ title: "Success", description: "Client deleted successfully." })
      fetchClients()
    } catch (error: any) {
      toast({ title: "Error deleting client", description: error.message, variant: "destructive" })
    }
  }

  const openDialog = (client?: Client) => {
    if (client) {
      setEditingClient(client)
      setFormData({
        name: client.name,
        phone: client.phone || "",
        address: client.address || "",
      })
    } else {
      setEditingClient(null)
      setFormData({ name: "", phone: "", address: "" })
    }
    setIsDialogOpen(true)
  }

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    (c.phone && c.phone.includes(search))
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-center md:text-left">
        <div className="flex-1">
          <h1 className="text-3xl font-black text-[var(--text-title)] tracking-tight text-center">Clients</h1>
          <p className="text-[var(--text-secondary)] font-medium text-center">Manage your customer database</p>
        </div>
        <div className="flex justify-center md:justify-end">
          <Button onClick={() => openDialog()} className="success-gradient-btn rounded-xl h-11 px-6 font-bold flex gap-2">
            <Plus className="w-5 h-5" /> Add New Client
          </Button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <div className="relative max-w-md mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--text-secondary)]" />
          <Input
            placeholder="Search clients by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass-input pl-10 h-12 rounded-xl"
          />
        </div>

        <div className="rounded-xl border border-[var(--border-color)] overflow-hidden bg-[var(--table-header-bg)]">
          <Table>
            <TableHeader className="bg-[var(--table-header-bg)]">
              <TableRow className="border-[var(--border-color)] hover:bg-transparent">
                <TableHead className="text-[var(--text-secondary)] font-bold">Client Name</TableHead>
                <TableHead className="text-[var(--text-secondary)] font-bold text-center">Phone</TableHead>
                <TableHead className="text-[var(--text-secondary)] font-bold text-center">Address</TableHead>
                <TableHead className="text-right text-[var(--text-secondary)] font-bold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    <div className="animate-spin inline-block w-6 h-6 border-2 border-current border-t-transparent text-indigo-600 rounded-full" />
                  </TableCell>
                </TableRow>
              ) : filteredClients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-[var(--text-secondary)] font-medium">
                    No clients found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredClients.map((client) => (
                  <TableRow key={client.id} className="border-[var(--row-border)] hover:bg-[var(--row-hover-bg)] transition-colors group">
                    <TableCell className="font-bold text-[var(--text-title)]">{client.name}</TableCell>
                    <TableCell className="font-medium text-[var(--text-primary)] font-mono text-center">{client.phone || '-'}</TableCell>
                    <TableCell className="text-[var(--text-secondary)] max-w-xs truncate text-center">{client.address || '-'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" onClick={() => openDialog(client)} className="h-8 w-8 hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-500/20">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(client.id)} className="h-8 w-8 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 text-rose-500">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="glass-card sm:max-w-[425px] border-none">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[var(--text-title)]">
              {editingClient ? "Edit Client" : "Add New Client"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-[var(--text-title)] font-bold">Client Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="glass-input rounded-xl"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-[var(--text-title)] font-bold">Phone Number</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="glass-input rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address" className="text-[var(--text-title)] font-bold">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="glass-input rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)} className="rounded-xl font-bold">
                Cancel
              </Button>
              <Button type="submit" className="success-gradient-btn rounded-xl font-bold">
                {editingClient ? "Update" : "Save"} Client
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
