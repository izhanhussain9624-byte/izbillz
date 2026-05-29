"use client"

import { useState, useEffect, useRef } from "react"
import { supabase } from "@/lib/supabase/client"
import { Bill } from "@/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { toast } from "@/components/ui/use-toast"
import { Search, Download, Share2, ReceiptText, FileText, Image as ImageIcon, MessageCircle, ChevronDown, Check } from "lucide-react"
import html2canvas from "html2canvas"
import jsPDF from "jspdf"
import { format } from "date-fns"

export default function BillHistoryPage() {
  const [bills, setBills] = useState<Bill[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [selectedBillIds, setSelectedBillIds] = useState<string[]>([])
  const [showBulkDropdown, setShowBulkDropdown] = useState(false)
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showSaveDropdown, setShowSaveDropdown] = useState(false)
  const [showShareDropdown, setShowShareDropdown] = useState(false)
  const receiptRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchBills()
  }, [])

  const fetchBills = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("bills")
        .select(`
          *,
          client:clients(*),
          bill_items(
            *,
            article:articles(*)
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      setBills(data || [])
    } catch (error: any) {
      toast({ title: "Error fetching bills", description: error.message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const openReceipt = (bill: Bill) => {
    setSelectedBill(bill)
    setIsModalOpen(true)
    setShowSaveDropdown(false)
    setShowShareDropdown(false)
  }

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (selectedBillIds.includes(id)) {
      setSelectedBillIds(selectedBillIds.filter(bid => bid !== id))
    } else {
      setSelectedBillIds([...selectedBillIds, id])
    }
  }

  const toggleSelectAll = () => {
    if (selectedBillIds.length === filteredBills.length) {
      setSelectedBillIds([])
    } else {
      setSelectedBillIds(filteredBills.map(b => b.id))
    }
  }

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selectedBillIds.length} bills?`)) return
    try {
      const { error } = await supabase.from("bills").delete().in("id", selectedBillIds)
      if (error) throw error
      toast({ title: "Success", description: `${selectedBillIds.length} bills deleted.` })
      setSelectedBillIds([])
      fetchBills()
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" })
    }
  }

  const generateCanvas = async () => {
    if (!receiptRef.current) return null
    return await html2canvas(receiptRef.current, { scale: 2, useCORS: true })
  }

  const exportPDF = async () => {
    setShowSaveDropdown(false)
    const canvas = await generateCanvas()
    if (!canvas || !selectedBill) return
    try {
      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF("p", "mm", "a4")
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight)
      pdf.save(`Invoice_${selectedBill.id.substring(0, 8)}.pdf`)
      toast({ title: "Exported", description: "PDF downloaded successfully." })
    } catch (error) {
      toast({ title: "Export Error", description: "Failed to generate PDF.", variant: "destructive" })
    }
  }

  const exportImage = async () => {
    setShowSaveDropdown(false)
    const canvas = await generateCanvas()
    if (!canvas || !selectedBill) return
    try {
      const imgData = canvas.toDataURL("image/png")
      const a = document.createElement("a")
      a.href = imgData
      a.download = `Invoice_${selectedBill.id.substring(0, 8)}.png`
      a.click()
      toast({ title: "Exported", description: "Image downloaded successfully." })
    } catch (error) {
      toast({ title: "Export Error", description: "Failed to generate Image.", variant: "destructive" })
    }
  }

  const shareWhatsAppImage = async () => {
    setShowShareDropdown(false)
    const canvas = await generateCanvas()
    if (!canvas || !selectedBill) return
    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return
        const file = new File([blob], `Invoice_${selectedBill.id.substring(0, 8)}.png`, { type: "image/png" })
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Invoice ${selectedBill.id.substring(0, 8)}`,
            files: [file]
          })
        } else {
          toast({ title: "Unsupported", description: "Your browser does not support sharing files directly. Please save the image and share manually.", variant: "destructive" })
        }
      })
    } catch (error) {
      toast({ title: "Share Error", description: "Failed to share image.", variant: "destructive" })
    }
  }

  const shareWhatsAppPDF = async () => {
    setShowShareDropdown(false)
    const canvas = await generateCanvas()
    if (!canvas || !selectedBill) return
    try {
      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF("p", "mm", "a4")
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight)
      const pdfBlob = pdf.output('blob')
      const file = new File([pdfBlob], `Invoice_${selectedBill.id.substring(0, 8)}.pdf`, { type: "application/pdf" })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Invoice ${selectedBill.id.substring(0, 8)}`,
          files: [file]
        })
      } else {
        toast({ title: "Unsupported", description: "Your browser does not support sharing files directly. Please save the PDF and share manually.", variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Share Error", description: "Failed to share PDF.", variant: "destructive" })
    }
  }

  const shareWhatsAppText = () => {
    setShowShareDropdown(false)
    if (!selectedBill) return
    const text = `*Invoice: ${selectedBill.id.substring(0, 8)}*\n*Client:* ${selectedBill.client?.name}\n*Total Amount:* ₹${selectedBill.total_amount.toFixed(2)}\n*Date:* ${format(new Date(selectedBill.created_at!), "dd/MM/yyyy")}\nThank you for your business!`
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`
    window.open(url, "_blank")
  }

  const filteredBills = bills.filter(b => 
    b.client?.name.toLowerCase().includes(search.toLowerCase()) || 
    b.id.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--card-bg)] backdrop-blur-xl p-4 rounded-2xl border border-[var(--border-color)]">
        <div className="flex items-center gap-4">
          <div 
            onClick={toggleSelectAll} 
            className={`w-6 h-6 rounded-full border-2 cursor-pointer flex items-center justify-center transition-all ${selectedBillIds.length === filteredBills.length && filteredBills.length > 0 ? 'border-blue-500' : 'border-[var(--text-secondary)] hover:border-blue-500'}`}
          >
            {selectedBillIds.length === filteredBills.length && filteredBills.length > 0 && <Check className="w-4 h-4 text-blue-500" />}
          </div>
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-2xl font-black text-[var(--text-title)] tracking-tight text-center">My Bills ({bills.length})</h1>
            <p className="text-xs text-[var(--text-secondary)] font-medium text-center">Manage and export your invoices</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {selectedBillIds.length > 0 && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4">
              <Button 
                variant="destructive" 
                size="sm" 
                onClick={handleBulkDelete}
                className="font-bold rounded-xl"
              >
                Delete ({selectedBillIds.length})
              </Button>
              
              <div className="relative">
                <Button 
                  onClick={() => setShowBulkDropdown(!showBulkDropdown)}
                  className="success-gradient-btn text-white font-bold rounded-xl"
                >
                  Bulk Actions <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
                {showBulkDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                    <button 
                      onClick={() => {
                        toast({ title: "Bulk Save", description: "Browser will prompt for multiple files. Please allow." })
                        selectedBillIds.forEach(id => {
                          const b = bills.find(x => x.id === id);
                          // Sequential trigger or zip logic would go here
                        });
                        setShowBulkDropdown(false);
                      }} 
                      className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700"
                    >
                      <Download className="w-4 h-4" /> Save Selected
                    </button>
                    <button 
                      onClick={() => {
                        const text = selectedBillIds.map(id => {
                          const b = bills.find(x => x.id === id);
                          return `*Invoice: ${b?.id.substring(0, 8)}* - ₹${b?.total_amount.toFixed(2)}`;
                        }).join('\n');
                        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
                        setShowBulkDropdown(false);
                      }} 
                      className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <MessageCircle className="w-4 h-4" /> Share Selected
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="relative max-w-md mx-auto">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--text-secondary)]" />
        <Input
          placeholder="Search by client or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="glass-input pl-10 h-12 rounded-xl text-center"
        />
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : filteredBills.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-[var(--text-secondary)] font-medium">
          No finalized bills found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBills.map((bill) => (
            <div 
              key={bill.id} 
              className="relative group"
            >
              <div className="absolute top-4 left-4 z-10">
                <div 
                  onClick={(e) => toggleSelect(bill.id, e as any)} 
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer flex items-center justify-center transition-all ${selectedBillIds.includes(bill.id) ? 'border-blue-500' : 'border-[var(--text-secondary)] hover:border-blue-500'}`}
                >
                  {selectedBillIds.includes(bill.id) && <Check className="w-4 h-4 text-blue-500" />}
                </div>
              </div>
              <div 
                onClick={() => openReceipt(bill)}
                className={`glass-card rounded-2xl p-6 pl-12 cursor-pointer hover:border-emerald-500/50 transition-all ${selectedBillIds.includes(bill.id) ? 'ring-2 ring-emerald-500' : ''}`}
              >
              <div className="flex justify-between items-start mb-4 border-b border-[var(--border-color)] pb-4">
                <div className="text-center">
                  <h3 className="font-bold text-[var(--text-title)] text-lg line-clamp-1">{bill.client?.name || "Unknown Client"}</h3>
                  <p className="text-xs text-[var(--text-secondary)] font-mono opacity-70 mt-1">ID: {bill.id.substring(0, 8)}</p>
                </div>
                <div className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider">
                  Finalized
                </div>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs text-[var(--text-secondary)] font-medium mb-1">Date</p>
                  <p className="font-semibold text-[var(--text-primary)]">{format(new Date(bill.created_at!), "dd MMM yyyy")}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--text-secondary)] font-medium mb-1">Total</p>
                  <p className="font-black text-emerald-600 text-xl font-mono">₹{bill.total_amount.toFixed(2)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedBill && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-3xl glass-card border-none p-0 overflow-hidden bg-white dark:bg-slate-900">
            <div className="flex justify-between items-center p-4 border-b border-[var(--border-color)] bg-slate-50 dark:bg-slate-800/50 relative">
               <h2 className="text-lg font-bold text-[var(--text-title)] flex items-center gap-2">
                 <ReceiptText className="w-5 h-5 text-emerald-600" /> Invoice Actions
               </h2>
               <div className="flex gap-2">
                 
                 {/* Share WhatsApp Dropdown */}
                 <div className="relative">
                   <Button 
                     onClick={() => {setShowShareDropdown(!showShareDropdown); setShowSaveDropdown(false);}} 
                     size="sm" 
                     className="gap-2 h-9 bg-green-600 hover:bg-green-700 text-white border-none rounded-lg font-bold shadow-sm"
                   >
                     <MessageCircle className="w-4 h-4" /> Share <ChevronDown className="w-4 h-4" />
                   </Button>
                   {showShareDropdown && (
                     <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden">
                       <button onClick={shareWhatsAppImage} className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700">
                         <ImageIcon className="w-4 h-4" /> Share as Image
                       </button>
                       <button onClick={shareWhatsAppPDF} className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700">
                         <FileText className="w-4 h-4" /> Share as PDF
                       </button>
                       <button onClick={shareWhatsAppText} className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                         <MessageCircle className="w-4 h-4" /> Share as Text
                       </button>
                     </div>
                   )}
                 </div>

                 {/* Save Dropdown */}
                 <div className="relative">
                   <Button 
                     onClick={() => {setShowSaveDropdown(!showSaveDropdown); setShowShareDropdown(false);}} 
                     size="sm" 
                     className="gap-2 h-9 success-gradient-btn text-white border-none rounded-lg font-bold shadow-sm"
                   >
                     <Download className="w-4 h-4" /> Save <ChevronDown className="w-4 h-4" />
                   </Button>
                   {showSaveDropdown && (
                     <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden">
                       <button onClick={exportImage} className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700">
                         <ImageIcon className="w-4 h-4 text-emerald-600" /> Save as Image
                       </button>
                       <button onClick={exportPDF} className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                         <FileText className="w-4 h-4 text-rose-600" /> Save as PDF
                       </button>
                     </div>
                   )}
                 </div>

               </div>
            </div>
            
            <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar bg-slate-100" onClick={() => {setShowSaveDropdown(false); setShowShareDropdown(false);}}>
              <div ref={receiptRef} className="bg-white text-black p-8 mx-auto" style={{ width: '100%', maxWidth: '700px', minHeight: '800px', fontFamily: '"Arial", sans-serif' }}>
                
                {/* Traditional Invoice Layout */}
                <div className="text-right font-bold text-sm mb-4">Original</div>
                
                <div className="flex justify-between font-bold text-base mb-2">
                    <div>Date:- {format(new Date(selectedBill.created_at!), "dd/MM/yyyy")}</div>
                    <div>Serial No.:- {String(bills.findIndex(b => b.id === selectedBill.id) !== -1 ? bills.length - bills.findIndex(b => b.id === selectedBill.id) : 1).padStart(4, '0')}</div>
                </div>
                
                <div className="font-bold text-base mb-1">M/s. &nbsp;&nbsp;&nbsp;{selectedBill.client?.name.toUpperCase()}</div>
                <div className="font-bold text-base mb-6">Narration.</div>
                
                <table className="w-full border-collapse border-2 border-black text-sm mb-0">
                    <thead>
                        <tr className="border-b-2 border-black">
                            <th className="border-r-2 border-black p-3 text-center">Particular</th>
                            <th className="border-r-2 border-black p-3 w-28 text-center">Rate</th>
                            <th className="border-r-2 border-black p-3 w-24 text-center">Qty</th>
                            <th className="p-3 w-32 text-center">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {selectedBill.bill_items?.map((item, idx) => (
                            <tr key={idx}>
                                <td className="border-r-2 border-black p-3 font-bold align-top">{item.article?.item_name || "Item"}</td>
                                <td className="border-r-2 border-black p-3 text-right font-bold align-top">{item.unit_price.toFixed(2)}</td>
                                <td className="border-r-2 border-black p-3 text-center font-bold align-top">{item.quantity}</td>
                                <td className="p-3 text-right font-bold align-top">{item.subtotal.toFixed(2)}</td>
                            </tr>
                        ))}
                        {/* Empty space filler to push the footer down like a printed receipt */}
                        <tr style={{ height: '300px' }}>
                            <td className="border-r-2 border-black"></td>
                            <td className="border-r-2 border-black"></td>
                            <td className="border-r-2 border-black"></td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
                
                <div className="border-2 border-t-0 border-black flex text-sm">
                    <div className="w-1/2 p-4 flex flex-col justify-end">
                        <div className="font-bold mb-2">Sign of Recevier</div>
                        <div className="font-bold text-xs">Received of above goods in good</div>
                    </div>
                    <div className="w-1/2 border-l-2 border-black p-0">
                        <table className="w-full h-full font-bold">
                            <tbody>
                                <tr className="border-b border-black">
                                    <td className="p-3 border-r-2 border-black">Total Amount :-</td>
                                    <td className="p-3 text-right">{selectedBill.total_amount.toFixed(2)}</td>
                                </tr>
                                <tr className="border-b border-black">
                                    <td className="p-3 border-r-2 border-black">Discount :-</td>
                                    <td className="p-3 text-right">0.00</td>
                                </tr>
                                <tr>
                                    <td className="p-3 border-r-2 border-black">Grand Total :-</td>
                                    <td className="p-3 text-right">{selectedBill.total_amount.toFixed(2)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
