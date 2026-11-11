import React, { useState } from 'react'
import {
  Boxes,
  Plus,
  Search,
  Filter,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  Building2,
  User,
  MapPin,
  Calendar,
  X,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { InventoryItem } from '../../types'
import { formatRupiah } from '../../constants/rules'
import { hasPermission } from '../../services/rbac'
import { Button } from '../../components/ui/Button'

export default function InventoryManagement() {
  const { inventoryItems, addInventoryItem, updateInventoryItem, deleteInventoryItem, currentUser } = useApp()
  const inventory = inventoryItems || []

  // Helper safe getters for compatibility
  const getItemCode = (item: InventoryItem) => item.code || item.itemCode || ''
  const getItemPic = (item: InventoryItem) => item.responsiblePerson || item.pic || ''

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [conditionFilter, setConditionFilter] = useState<string>('ALL')

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null)

  // Form State
  const [formCode, setFormCode] = useState('')
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState<InventoryItem['category']>('ELEKTRONIK')
  const [formQuantity, setFormQuantity] = useState<number>(1)
  const [formUnit, setFormUnit] = useState('Unit')
  const [formPrice, setFormPrice] = useState<number>(0)
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formCondition, setFormCondition] = useState<InventoryItem['condition']>('BAIK')
  const [formLocation, setFormLocation] = useState('Ruang Kantor Koperasi')
  const [formResponsible, setFormResponsible] = useState(currentUser.name)
  const [formNotes, setFormNotes] = useState('')

  const canManage = hasPermission(currentUser.role, 'inventory.manage') || currentUser.role === 'ketua'
  const canCreate = canManage
  const canEdit = canManage
  const canDelete = canManage

  // Calculated Stats
  const totalAssetsValue = inventory.reduce((sum, item) => sum + (item.purchasePrice * item.quantity), 0)
  const totalUnits = inventory.reduce((sum, item) => sum + item.quantity, 0)
  const goodConditionCount = inventory.filter((item) => item.condition === 'BAIK').length
  const needsAttentionCount = inventory.filter((item) => item.condition === 'RUSAK_RINGAN' || item.condition === 'RUSAK_BERAT').length

  // Filtered List
  const filteredInventory = inventory.filter((item) => {
    const code = getItemCode(item)
    const pic = getItemPic(item)
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pic.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter
    const matchesCondition = conditionFilter === 'ALL' || item.condition === conditionFilter

    return matchesSearch && matchesCategory && matchesCondition
  })

  const resetForm = () => {
    const nextNum = String(inventory.length + 1).padStart(3, '0')
    setFormCode(`INV-${nextNum}`)
    setFormName('')
    setFormCategory('ELEKTRONIK')
    setFormQuantity(1)
    setFormUnit('Unit')
    setFormPrice(0)
    setFormDate(new Date().toISOString().split('T')[0])
    setFormCondition('BAIK')
    setFormLocation('Ruang Kantor Koperasi')
    setFormResponsible(currentUser.name)
    setFormNotes('')
  }

  const handleOpenAdd = () => {
    resetForm()
    setIsAddModalOpen(true)
  }

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item)
    setFormCode(getItemCode(item))
    setFormName(item.name)
    setFormCategory(item.category)
    setFormQuantity(item.quantity)
    setFormUnit(item.unit)
    setFormPrice(item.purchasePrice)
    setFormDate(item.purchaseDate)
    setFormCondition(item.condition)
    setFormLocation(item.location)
    setFormResponsible(getItemPic(item))
    setFormNotes(item.notes || '')
  }

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim() || !formCode.trim()) return

    const itemPayload = {
      itemCode: formCode.trim().toUpperCase(),
      code: formCode.trim().toUpperCase(),
      name: formName.trim(),
      category: formCategory,
      quantity: Number(formQuantity) || 1,
      unit: formUnit.trim() || 'Unit',
      purchasePrice: Number(formPrice) || 0,
      purchaseDate: formDate,
      condition: formCondition,
      location: formLocation.trim(),
      pic: formResponsible.trim(),
      responsiblePerson: formResponsible.trim(),
      notes: formNotes.trim() || undefined,
    }

    if (editingItem) {
      updateInventoryItem(editingItem.id, itemPayload)
      setEditingItem(null)
    } else {
      addInventoryItem(itemPayload)
      setIsAddModalOpen(false)
    }
    resetForm()
  }

  const handleDeleteConfirm = () => {
    if (deletingItem) {
      deleteInventoryItem(deletingItem.id)
      setDeletingItem(null)
    }
  }

  const getConditionBadge = (condition: InventoryItem['condition']) => {
    switch (condition) {
      case 'BAIK':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Baik
          </span>
        )
      case 'RUSAK_RINGAN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Rusak Ringan
          </span>
        )
      case 'RUSAK_BERAT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Rusak Berat
          </span>
        )
      case 'HILANG':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-300">
            Hilang
          </span>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* ─── Header Section ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-2">
            <Boxes className="w-3.5 h-3.5 text-emerald-700" />
            <span>Manajemen Aset Operasional Mitra</span>
          </div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Sistem Inventaris Koperasi
          </h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Pencatatan sarana kantor, perangkat teknologi, furniture, dan aset operasional fisik koperasi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canCreate && (
            <Button
              variant="primary"
              size="md"
              onClick={handleOpenAdd}
              icon={<Plus size={16} />}
            >
              Tambah Aset Fisik
            </Button>
          )}
        </div>
      </div>

      {/* ─── Metric Cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-[#DCE3DE] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-[#7A857F] block">Total Nilai Inventaris</span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#17211C] tracking-tight mt-1 block">
              {formatRupiah(totalAssetsValue)}
            </span>
            <span className="text-[11px] text-[#526158] mt-0.5 block">{inventory.length} item tercatat</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#075D20]">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-[#DCE3DE] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-[#7A857F] block">Total Kuantitas Fisik</span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#17211C] tracking-tight mt-1 block">
              {totalUnits} Unit
            </span>
            <span className="text-[11px] text-[#526158] mt-0.5 block">Di seluruh divisi kantor</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-[#DCE3DE] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-[#7A857F] block">Kondisi Prima (Baik)</span>
            <span className="text-xl sm:text-2xl font-extrabold text-emerald-700 tracking-tight mt-1 block">
              {goodConditionCount} Jenis
            </span>
            <span className="text-[11px] text-emerald-800 mt-0.5 block">
              {inventory.length > 0 ? Math.round((goodConditionCount / inventory.length) * 100) : 0}% operasional normal
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-[#DCE3DE] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-[#7A857F] block">Perlu Perbaikan / Servis</span>
            <span className={`text-xl sm:text-2xl font-extrabold tracking-tight mt-1 block ${needsAttentionCount > 0 ? 'text-amber-700' : 'text-[#17211C]'}`}>
              {needsAttentionCount} Jenis
            </span>
            <span className="text-[11px] text-[#526158] mt-0.5 block">Perlu tindakan pengurus</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* ─── Search & Filters Bar ─── */}
      <div className="p-4 rounded-3xl bg-white border border-[#DCE3DE] shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7A857F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari kode inventaris, nama barang, lokasi, atau penanggung jawab..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F7F8F5] border border-[#DCE3DE] text-xs sm:text-sm text-[#17211C] placeholder:text-[#7A857F] focus:outline-none focus:border-[#075D20] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#F7F8F5] border border-[#DCE3DE] text-xs">
            <Filter className="w-3.5 h-3.5 text-[#526158]" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-[#17211C] font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="ELEKTRONIK">Elektronik</option>
              <option value="FURNITURE">Furniture & Mebel</option>
              <option value="KENDARAAN">Kendaraan</option>
              <option value="DOKUMEN_ARSIP">Dokumen & Arsip</option>
              <option value="LAINNYA">Lainnya</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#F7F8F5] border border-[#DCE3DE] text-xs">
            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="bg-transparent text-[#17211C] font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Kondisi</option>
              <option value="BAIK">Kondisi Baik</option>
              <option value="RUSAK_RINGAN">Rusak Ringan</option>
              <option value="RUSAK_BERAT">Rusak Berat</option>
              <option value="HILANG">Hilang</option>
            </select>
          </div>
        </div>
      </div>

      {/* ─── Inventory Table ─── */}
      <div className="rounded-3xl bg-white border border-[#DCE3DE] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E8E4] bg-[#F7F8F5]/80 text-[#526158]">
                <th className="py-3.5 px-4 font-bold">Kode & Nama Barang</th>
                <th className="py-3.5 px-4 font-bold">Kategori</th>
                <th className="py-3.5 px-4 font-bold text-center">Jumlah</th>
                <th className="py-3.5 px-4 font-bold">Harga Perolehan</th>
                <th className="py-3.5 px-4 font-bold">Kondisi</th>
                <th className="py-3.5 px-4 font-bold">Lokasi & PIC</th>
                <th className="py-3.5 px-4 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8E4]">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#7A857F]">
                    <Boxes className="w-10 h-10 mx-auto text-[#DCE3DE] mb-2" />
                    <p className="font-medium">Tidak ada data inventaris ditemukan.</p>
                    <p className="text-[11px] mt-0.5">Coba sesuaikan kata kunci atau filter pencarian Anda.</p>
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => (
                  <tr key={item.id} className="hover:bg-emerald-50/20 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-[11px] text-[#075D20] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {getItemCode(item)}
                        </span>
                        <div>
                          <div className="font-bold text-[#17211C]">{item.name}</div>
                          {item.notes && <div className="text-[10px] text-[#7A857F] mt-0.5 truncate max-w-xs">{item.notes}</div>}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-700">
                        {item.category}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-[#17211C]">
                      {item.quantity} {item.unit}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-[#17211C]">{formatRupiah(item.purchasePrice)}</div>
                      <div className="text-[10px] text-[#7A857F]">
                        {item.purchaseDate ? `Beli: ${item.purchaseDate}` : '-'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {getConditionBadge(item.condition)}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-[#17211C] font-medium">
                        <MapPin className="w-3 h-3 text-[#7A857F]" />
                        <span>{item.location}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-[#526158] mt-0.5">
                        <User className="w-3 h-3 text-[#7A857F]" />
                        <span>PIC: {getItemPic(item)}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {canEdit && (
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Edit Aset"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => setDeletingItem(item)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Hapus Aset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Modal Tambah / Edit ─── */}
      {(isAddModalOpen || editingItem) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 border border-[#DCE3DE] shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8E4]">
              <div>
                <h3 className="font-extrabold text-lg text-[#17211C]">
                  {editingItem ? 'Edit Aset Inventaris' : 'Tambah Aset Fisik Baru'}
                </h3>
                <p className="text-xs text-[#526158]">
                  {editingItem ? `Memperbarui data ${getItemCode(editingItem)}` : 'Catat perolehan barang inventaris koperasi'}
                </p>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false)
                  setEditingItem(null)
                }}
                className="p-2 rounded-xl text-[#7A857F] hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">
                    Kode Aset <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="INV-001"
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Kategori</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  >
                    <option value="ELEKTRONIK">Elektronik</option>
                    <option value="FURNITURE">Furniture</option>
                    <option value="KENDARAAN">Kendaraan</option>
                    <option value="DOKUMEN_ARSIP">Dokumen Arsip</option>
                    <option value="LAINNYA">Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-[#17211C] block mb-1">
                  Nama Barang <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Laptop Lenovo ThinkPad Sekretariat"
                  className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Jumlah</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Satuan</label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="Unit / Set / Buah"
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Harga Beli / Satuan (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Tanggal Beli</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Kondisi</label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  >
                    <option value="BAIK">Baik</option>
                    <option value="RUSAK_RINGAN">Rusak Ringan</option>
                    <option value="RUSAK_BERAT">Rusak Berat</option>
                    <option value="HILANG">Hilang</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#17211C] block mb-1">Lokasi Aset</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Ruang Kasir / Sekretariat"
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#17211C] block mb-1">Penanggung Jawab (PIC)</label>
                <input
                  type="text"
                  value={formResponsible}
                  onChange={(e) => setFormResponsible(e.target.value)}
                  placeholder="Nama Pengurus PIC"
                  className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20]"
                />
              </div>

              <div>
                <label className="font-bold text-[#17211C] block mb-1">Catatan Tambahan (Opsional)</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Nomor seri, spesifikasi, atau riwayat garansi..."
                  className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] focus:outline-none focus:border-[#075D20] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E3E8E4]">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setIsAddModalOpen(false)
                    setEditingItem(null)
                  }}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                >
                  {editingItem ? 'Simpan Perubahan' : 'Simpan Aset Baru'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal Konfirmasi Hapus ─── */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-[#DCE3DE] shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#17211C]">Hapus Aset Inventaris?</h3>
              <p className="text-xs text-[#526158] mt-1">
                Apakah Anda yakin ingin menghapus <strong>{deletingItem.name}</strong> ({getItemCode(deletingItem)})? Tindakan ini akan tercatat dalam audit trail.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => setDeletingItem(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                fullWidth
                onClick={handleDeleteConfirm}
              >
                Ya, Hapus
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
