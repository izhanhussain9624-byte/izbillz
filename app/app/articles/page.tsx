"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase/client"
import { Article } from "@/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import { Plus, Pencil, Trash2, Search } from "lucide-react"

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingArticle, setEditingArticle] = useState<Article | null>(null)
  const [formData, setFormData] = useState({ item_name: "", price: "", stock_count: "" })

  useEffect(() => {
    fetchArticles()
  }, [])

  const fetchArticles = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      setArticles(data || [])
    } catch (error: any) {
      toast({ title: "Error fetching articles", description: error.message, variant: "destructive" })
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
        item_name: formData.item_name,
        price: parseFloat(formData.price),
        stock_count: parseInt(formData.stock_count, 10),
      }

      if (editingArticle) {
        const { error } = await supabase.from("articles").update(payload).eq("id", editingArticle.id)
        if (error) throw error
        toast({ title: "Success", description: "Article updated successfully." })
      } else {
        const { error } = await supabase.from("articles").insert([payload])
        if (error) throw error
        toast({ title: "Success", description: "Article added successfully." })
      }

      setIsDialogOpen(false)
      fetchArticles()
    } catch (error: any) {
      toast({ title: "Error saving article", description: error.message, variant: "destructive" })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this article?")) return
    try {
      const { error } = await supabase.from("articles").delete().eq("id", id)
      if (error) throw error
      toast({ title: "Success", description: "Article deleted successfully." })
      fetchArticles()
    } catch (error: any) {
      toast({ title: "Error deleting article", description: error.message, variant: "destructive" })
    }
  }

  const openDialog = (article?: Article) => {
    if (article) {
      setEditingArticle(article)
      setFormData({
        item_name: article.item_name,
        price: article.price.toString(),
        stock_count: article.stock_count.toString(),
      })
    } else {
      setEditingArticle(null)
      setFormData({ item_name: "", price: "", stock_count: "" })
    }
    setIsDialogOpen(true)
  }

  const filteredArticles = articles.filter(a => a.item_name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-center md:text-left">
        <div className="flex-1">
          <h1 className="text-3xl font-black text-[var(--text-title)] tracking-tight text-center">Articles</h1>
          <p className="text-[var(--text-secondary)] font-medium text-center">Manage your inventory and stock levels</p>
        </div>
        <div className="flex justify-center md:justify-end">
          <Button onClick={() => openDialog()} className="success-gradient-btn rounded-xl h-11 px-6 font-bold flex gap-2">
            <Plus className="w-5 h-5" /> Add New Article
          </Button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <div className="relative max-w-md mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--text-secondary)]" />
          <Input
            placeholder="Search articles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass-input pl-10 h-12 rounded-xl"
          />
        </div>

        <div className="rounded-xl border border-[var(--border-color)] overflow-hidden bg-[var(--table-header-bg)]">
          <Table>
            <TableHeader className="bg-[var(--table-header-bg)]">
              <TableRow className="border-[var(--border-color)] hover:bg-transparent">
                <TableHead className="text-[var(--text-secondary)] font-bold">Item Name</TableHead>
                <TableHead className="text-[var(--text-secondary)] font-bold text-center">Price</TableHead>
                <TableHead className="text-[var(--text-secondary)] font-bold text-center">Stock</TableHead>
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
              ) : filteredArticles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-[var(--text-secondary)] font-medium">
                    No articles found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredArticles.map((article) => (
                  <TableRow key={article.id} className="border-[var(--row-border)] hover:bg-[var(--row-hover-bg)] transition-colors group">
                    <TableCell className="font-bold text-[var(--text-title)]">{article.item_name}</TableCell>
                    <TableCell className="font-semibold text-[var(--text-primary)] font-mono text-center">₹{article.price.toFixed(2)}</TableCell>
                    <TableCell className="text-center">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${article.stock_count > 10 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'}`}>
                        {article.stock_count} units
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" onClick={() => openDialog(article)} className="h-8 w-8 hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-500/20">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(article.id)} className="h-8 w-8 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 text-rose-500">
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
              {editingArticle ? "Edit Article" : "Add New Article"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="item_name" className="text-[var(--text-title)] font-bold">Item Name</Label>
              <Input
                id="item_name"
                value={formData.item_name}
                onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                className="glass-input rounded-xl"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price" className="text-[var(--text-title)] font-bold">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="glass-input rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock_count" className="text-[var(--text-title)] font-bold">Stock</Label>
                <Input
                  id="stock_count"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.stock_count}
                  onChange={(e) => setFormData({ ...formData, stock_count: e.target.value })}
                  className="glass-input rounded-xl"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)} className="rounded-xl font-bold">
                Cancel
              </Button>
              <Button type="submit" className="success-gradient-btn rounded-xl font-bold">
                {editingArticle ? "Update" : "Save"} Article
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
