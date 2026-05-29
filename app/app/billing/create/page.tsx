"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import { Client, Article, BillItem } from "@/types"
import { useBillingStore } from "@/store/useBillingStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import { Trash2, Plus, Receipt, UserCheck, Check } from "lucide-react"

export default function CreateBillPage() {
  const router = useRouter()
  const { clientId, items, taxEnabled, setClientId, addItem, updateItem, removeItem, setTaxEnabled, clearDraft } = useBillingStore()
  
  const [clients, setClients] = useState<Client[]>([])
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [selectedArticleId, setSelectedArticleId] = useState("")
  const [selectedQty, setSelectedQty] = useState("1")
  const [selectedIndices, setSelectedIndices] = useState<number[]>([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [clientsRes, articlesRes] = await Promise.all([
        supabase.from("clients").select("*").eq("user_id", user.id).order("name"),
        supabase.from("articles").select("*").eq("user_id", user.id).order("item_name")
      ])

      if (clientsRes.error) throw clientsRes.error
      if (articlesRes.error) throw articlesRes.error

      setClients(clientsRes.data || [])
      setArticles(articlesRes.data || [])
    } catch (error: any) {
      toast({ title: "Error fetching data", description: error.message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const handleAddItem = () => {
    if (!selectedArticleId) {
      toast({ title: "Validation", description: "Please select an article.", variant: "destructive" })
      return
    }
    const qty = parseInt(selectedQty, 10)
    if (isNaN(qty) || qty <= 0) {
      toast({ title: "Validation", description: "Quantity must be at least 1.", variant: "destructive" })
      return
    }

    const article = articles.find(a => a.id === selectedArticleId)
    if (!article) return

    addItem({
      article_id: article.id,
      quantity: qty,
      unit_price: article.price,
      subtotal: qty * article.price,
      article: article
    })

    setSelectedArticleId("")
    setSelectedQty("1")
  }

  const handleUpdateItemQty = (index: number, newQtyStr: string) => {
    const qty = parseInt(newQtyStr, 10)
    if (isNaN(qty) || qty < 1) return
    const item = items[index]
    updateItem(index, { quantity: qty, subtotal: qty * item.unit_price })
  }

  const toggleSelection = (index: number) => {
    setSelectedIndices(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    )
  }

  const toggleAll = () => {
    if (selectedIndices.length === items.length) {
      setSelectedIndices([])
    } else {
      setSelectedIndices(items.map((_, i) => i))
    }
  }

  const handleRemoveSelected = () => {
    if (selectedIndices.length === 0) return
    // Remove from highest index to lowest to avoid index shifting issues
    const sorted = [...selectedIndices].sort((a, b) => b - a)
    sorted.forEach(idx => removeItem(idx))
    setSelectedIndices([])
    toast({ title: "Removed", description: `${selectedIndices.length} items removed from bill.` })
  }

  const calculateTotal = () => {
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
    const tax = taxEnabled ? subtotal * 0.18 : 0
    return { subtotal, tax, grandTotal: subtotal + tax }
  }

  const handleFinalize = async () => {
    if (!clientId) {
      toast({ title: "Validation Error", description: "Please select a client.", variant: "destructive" })
      return
    }
    if (items.length === 0) {
      toast({ title: "Validation Error", description: "Please add at least one item.", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const totals = calculateTotal()

      // 1. Insert Bill
      const { data: newBill, error: billError } = await supabase
        .from("bills")
        .insert([{
          user_id: user.id,
          client_id: clientId,
          total_amount: totals.grandTotal,
          status: "Finalized"
        }])
        .select()
        .single()

      if (billError) throw billError

      // 2. Insert Bill Items
      const itemsToInsert = items.map(item => ({
        bill_id: newBill.id,
        article_id: item.article_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        subtotal: item.subtotal
      }))

      const { error: itemsError } = await supabase.from("bill_items").insert(itemsToInsert)
      if (itemsError) throw itemsError

      // 3. Update Inventory Stock
      for (const item of items) {
        const article = articles.find(a => a.id === item.article_id)
        if (article) {
          const newStock = Math.max(0, article.stock_count - item.quantity)
          await supabase.from("articles").update({ stock_count: newStock }).eq("id", article.id)
        }
      }

      toast({ title: "Success!", description: "Bill finalized and saved to history." })
      clearDraft()
      router.push("/app/billing/history")
    } catch (error: any) {
      toast({ title: "Transaction Error", description: error.message, variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const totals = calculateTotal()

  if (loading) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div></div>
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-black text-[var(--text-title)] tracking-tight">Point of Sale</h1>
        <p className="text-[var(--text-secondary)] font-medium">Create a new invoice and manage line items</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4 text-[var(--text-title)] flex items-center justify-center gap-2">
              <UserCheck className="h-5 w-5 text-indigo-600" /> Client Details
            </h2>
            <div className="space-y-2">
              <Label className="text-[var(--text-title)] font-bold">Select Client</Label>
              <select
                className="w-full glass-input rounded-xl h-12 px-4 text-center"
                value={clientId || ""}
                onChange={(e) => setClientId(e.target.value)}
              >
                <option value="">-- Choose a client --</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4 text-[var(--text-title)] flex items-center justify-center gap-2">
              <Plus className="h-5 w-5 text-indigo-600" /> Add Line Item
            </h2>
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1 space-y-2">
                <Label className="text-[var(--text-title)] font-bold">Article</Label>
                <select
                  className="w-full glass-input rounded-xl h-12 px-4"
                  value={selectedArticleId}
                  onChange={(e) => setSelectedArticleId(e.target.value)}
                >
                  <option value="">-- Choose an article --</option>
                  {articles.map(a => (
                    <option key={a.id} value={a.id}>{a.item_name} - ₹{a.price.toFixed(2)} ({a.stock_count} in stock)</option>
                  ))}
                </select>
              </div>
              <div className="w-full sm:w-24 space-y-2">
                <Label className="text-[var(--text-title)] font-bold">Qty</Label>
                <Input
                  type="number"
                  min="1"
                  className="glass-input rounded-xl h-12"
                  value={selectedQty}
                  onChange={(e) => setSelectedQty(e.target.value)}
                />
              </div>
              <Button onClick={handleAddItem} className="w-full sm:w-auto h-12 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold px-6">
                Add
              </Button>
            </div>
          </div>

          <div className="flex justify-between items-center px-2">
            <h3 className="text-lg font-bold text-[var(--text-title)]">Line Items ({items.length})</h3>
            {selectedIndices.length > 0 && (
              <Button 
                variant="destructive" 
                size="sm" 
                onClick={handleRemoveSelected}
                className="rounded-xl flex gap-2 animate-in fade-in slide-in-from-right-4 duration-300"
              >
                <Trash2 className="h-4 w-4" /> Remove Selected ({selectedIndices.length})
              </Button>
            )}
          </div>

          <div className="glass-card rounded-2xl p-0 overflow-hidden">
             <Table>
                <TableHeader className="bg-[var(--table-header-bg)]">
                  <TableRow className="border-[var(--border-color)] hover:bg-transparent">
                    <TableHead className="w-10">
                      <div 
                        onClick={toggleAll} 
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center cursor-pointer transition-all ${selectedIndices.length === items.length && items.length > 0 ? 'bg-indigo-600 border-indigo-600' : 'border-[var(--border-color)]'}`}
                      >
                        {selectedIndices.length === items.length && items.length > 0 && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                    </TableHead>
                    <TableHead className="text-[var(--text-secondary)] font-bold">Item</TableHead>
                    <TableHead className="text-[var(--text-secondary)] font-bold text-center">Unit Price</TableHead>
                    <TableHead className="text-[var(--text-secondary)] font-bold w-24 text-center">Qty</TableHead>
                    <TableHead className="text-[var(--text-secondary)] font-bold text-right">Subtotal</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-[var(--text-secondary)] font-medium italic">
                        No items added to bill yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item, index) => {
                      const articleName = item.article?.item_name || articles.find(a => a.id === item.article_id)?.item_name || "Unknown Item"
                      return (
                        <TableRow key={index} className={`border-[var(--row-border)] hover:bg-[var(--row-hover-bg)] transition-colors group ${selectedIndices.includes(index) ? 'bg-indigo-500/5' : ''}`}>
                          <TableCell>
                            <div 
                              onClick={() => toggleSelection(index)} 
                              className={`w-5 h-5 rounded-md border-2 flex items-center justify-center cursor-pointer transition-all ${selectedIndices.includes(index) ? 'bg-indigo-600 border-indigo-600' : 'border-[var(--border-color)]'}`}
                            >
                              {selectedIndices.includes(index) && <Check className="w-3.5 h-3.5 text-white" />}
                            </div>
                          </TableCell>
                          <TableCell className="font-bold text-[var(--text-title)]">{articleName}</TableCell>
                          <TableCell className="font-medium text-[var(--text-secondary)] font-mono text-center">₹{item.unit_price.toFixed(2)}</TableCell>
                          <TableCell className="text-center">
                            <Input 
                              type="number" 
                              min="1" 
                              value={item.quantity} 
                              onChange={(e) => handleUpdateItemQty(index, e.target.value)}
                              className="w-16 h-8 text-center bg-transparent border-[var(--border-color)] font-bold mx-auto"
                            />
                          </TableCell>
                          <TableCell className="text-right font-bold text-[var(--text-title)] font-mono">₹{item.subtotal.toFixed(2)}</TableCell>
                          <TableCell>
                            <button 
                              onClick={() => {
                                removeItem(index)
                                setSelectedIndices(prev => prev.filter(i => i !== index).map(i => i > index ? i - 1 : i))
                              }} 
                              className="text-rose-500 hover:text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 p-1.5 rounded-lg transition-colors flex items-center justify-center w-8 h-8 border border-rose-500/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
             </Table>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 flex flex-col min-h-[400px] sticky top-6 shadow-xl shadow-black/5">
          <h3 className="text-xl font-bold mb-6 text-[var(--text-title)] flex items-center gap-2 border-b border-[var(--border-color)] pb-4">
            <Receipt className="h-5 w-5 text-emerald-600" /> Order Summary
          </h3>
          
          <div className="space-y-4 flex-1">
            <div className="flex justify-between items-center text-[var(--text-secondary)] font-medium">
              <span>Subtotal</span>
              <span className="font-mono text-[var(--text-primary)]">₹{totals.subtotal.toFixed(2)}</span>
            </div>
            
            <div className="flex items-center justify-between py-2">
               <Label htmlFor="tax-toggle" className="font-bold text-[var(--text-title)] cursor-pointer">Apply Tax (18%)</Label>
               <div 
                 onClick={() => setTaxEnabled(!taxEnabled)} 
                 className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${taxEnabled ? 'border-blue-500' : 'border-[var(--border-color)]'}`}
               >
                 {taxEnabled && <Check className="w-4 h-4 text-blue-500" />}
               </div>
            </div>

            {taxEnabled && (
              <div className="flex justify-between items-center text-[var(--text-secondary)] font-medium animate-in slide-in-from-top-2">
                <span>Tax (18%)</span>
                <span className="font-mono text-[var(--text-primary)]">₹{totals.tax.toFixed(2)}</span>
              </div>
            )}
          </div>

          <div className="mt-8 pt-4 border-t-2 border-dashed border-[var(--border-color)]">
            <div className="flex justify-between items-center mb-6">
              <span className="text-lg font-bold text-[var(--text-title)]">Grand Total</span>
              <span className="text-2xl font-black text-emerald-600 font-mono">₹{totals.grandTotal.toFixed(2)}</span>
            </div>
            
            <Button 
              onClick={handleFinalize} 
              disabled={saving || items.length === 0 || !clientId}
              className="w-full h-14 text-lg font-black success-gradient-btn rounded-xl"
            >
              {saving ? "Finalizing..." : "Finalize Bill"}
            </Button>
            <Button 
              variant="ghost" 
              onClick={clearDraft} 
              className="w-full mt-3 text-[var(--text-secondary)] hover:text-rose-500 hover:bg-rose-50 rounded-xl font-bold"
            >
              Clear Draft
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
