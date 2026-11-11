import React, { useState, useEffect } from 'react'
import {
  Globe,
  Save,
  HelpCircle,
  Plus,
  Trash2,
  CheckCircle2,
  Info,
  Phone,
  Building,
  Sparkles,
  ExternalLink,
  RotateCcw,
  Images,
  Edit3,
  MapPin,
  Calendar,
  Tag,
  Eye,
  Users,
  Briefcase,
  Shield,
  Image,
  FileText,
  Layers,
  X,
  Target,
  ChevronLeft,
  ChevronRight,
  Upload,
  Link as LinkIcon,
  Loader2,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cmsApi } from '../../services/api'
import {
  CmsContent,
  ActivityGalleryItem,
  CmsOfficerItem,
  CmsServiceItem,
  CmsMissionItem,
} from '../../types'
import { hasPermission } from '../../services/rbac'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'

/**
 * Kompresi gambar cerdas di sisi client menggunakan Canvas HTML5.
 * Mengompres foto berukuran 3MB-15MB menjadi ~100KB-250KB dalam <50ms.
 * Menghilangkan latensi transmisi Base64 dan mencegah server memory spike / timeout.
 */
const compressImage = (file: File, maxDimension = 1600, quality = 0.82): Promise<string> => {
  return new Promise((resolve, reject) => {
    // Untuk file SVG atau GIF animasi, jangan di-render ke canvas
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      const reader = new FileReader()
      reader.onload = (e) => resolve(e.target?.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
      return
    }

    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = (e) => {
      const img = new window.Image()
      img.onerror = () => {
        // Fallback jika decode gambar gagal
        resolve(e.target?.result as string)
      }
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(e.target?.result as string)
          return
        }

        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, width, height)

        // Gunakan WebP jika didukung (transparansi PNG + kompresi tinggi), fallback ke JPEG / PNG
        try {
          const testWebp = canvas.toDataURL('image/webp', quality)
          if (testWebp && testWebp.startsWith('data:image/webp')) {
            resolve(testWebp)
            return
          }
        } catch {
          // ignore
        }

        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
        const dataUrl = canvas.toDataURL(outputType, quality)
        resolve(dataUrl)
      }
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  })
}

interface CmsImageUploaderProps {
  label: string
  description?: string
  value: string
  onChange: (val: string) => void
  placeholder?: string
  recommendation?: string
  onResetDefault?: () => void
  defaultLabel?: string
  previewAspect?: 'square' | 'video' | 'portrait' | 'wide'
}

export const CmsImageUploader: React.FC<CmsImageUploaderProps> = ({
  label,
  description,
  value,
  onChange,
  placeholder = 'https://images.unsplash.com/...',
  recommendation,
  onResetDefault,
  defaultLabel = 'Reset Default',
  previewAspect = 'video',
}) => {
  const [mode, setMode] = useState<'upload' | 'url'>('upload')
  const [dragOver, setDragOver] = useState(false)
  const [isCompressing, setIsCompressing] = useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar yang valid (JPG, PNG, WebP, SVG)')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      alert('Ukuran gambar maksimal 15MB')
      return
    }

    try {
      setIsCompressing(true)
      const maxDim = previewAspect === 'square' ? 800 : 1600

      // Coba upload langsung ke backend untuk auto-kompresi dan penyimpanan WebP di server
      try {
        const uploadRes = await cmsApi.uploadImage(file, 'cms', maxDim, 80)
        if (uploadRes.success && uploadRes.url) {
          onChange(uploadRes.url)
          return
        }
      } catch (uploadErr) {
        console.warn('Server image upload/compress fallback to canvas:', uploadErr)
      }

      // Fallback kompresi canvas lokal jika server offline
      const compressedDataUrl = await compressImage(file, maxDim, 0.82)
      onChange(compressedDataUrl)
    } catch (err) {
      console.error('Kompresi gambar gagal, fallback:', err)
      const reader = new FileReader()
      reader.onload = (e) => {
        if (typeof e.target?.result === 'string') {
          onChange(e.target.result)
        }
      }
      reader.readAsDataURL(file)
    } finally {
      setIsCompressing(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (isCompressing) return
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const aspectClass =
    previewAspect === 'square'
      ? 'aspect-square w-24 h-24'
      : previewAspect === 'portrait'
      ? 'aspect-[3/4] w-24 h-32'
      : previewAspect === 'wide'
      ? 'aspect-[16/9] w-36 h-20'
      : 'aspect-video w-32 h-20'

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold text-stone-800">{label}</label>
          {description && <p className="text-[11px] text-stone-500 mt-0.5">{description}</p>}
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl bg-stone-100 p-0.5 border border-stone-200 text-xs shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
              mode === 'upload'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <Upload className="w-3 h-3" />
            <span>Unggah Foto</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
              mode === 'url'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <LinkIcon className="w-3 h-3" />
            <span>Tautan URL</span>
          </button>
        </div>
      </div>

      {mode === 'upload' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            if (!isCompressing) setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !isCompressing && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all ${
            isCompressing
              ? 'border-emerald-500 bg-emerald-50/50 cursor-wait'
              : dragOver
              ? 'border-emerald-600 bg-emerald-50/70 scale-[0.99]'
              : 'border-stone-300 bg-stone-50/60 hover:bg-stone-50 hover:border-emerald-500'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={isCompressing}
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0])
              }
            }}
          />
          {isCompressing ? (
            <div className="flex flex-col items-center gap-2 py-3 animate-pulse">
              <Loader2 className="w-7 h-7 text-emerald-700 animate-spin" />
              <div>
                <p className="text-xs font-bold text-stone-800">
                  Mengompresi & mengoptimalkan gambar...
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Menyesuaikan resolusi agar proses simpan dan respon web berlangsung instan
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100/70 text-emerald-800 flex items-center justify-center">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-stone-800">
                  Pilih file foto dari perangkat <span className="text-stone-400 font-normal">atau seret ke sini</span>
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Mendukung format PNG, JPG, JPEG, WebP, SVG (Maks. 15MB • Auto-kompresi cepat)
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-mono text-[#17211C] focus:outline-none focus:border-[#075D20]"
          />
          <p className="text-[11px] text-stone-400">
            Tempel tautan URL gambar dari web hosting atau path berkas publik
          </p>
        </div>
      )}

      {/* Live Preview & Actions */}
      {value && (
        <div className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200">
          <div className={`${aspectClass} rounded-lg overflow-hidden border border-stone-300 bg-white shrink-0 flex items-center justify-center shadow-2xs`}>
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                ;(e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=200&fit=crop'
              }}
            />
          </div>
          <div className="min-w-0 flex-1 text-xs w-full sm:w-auto">
            <div className="font-bold text-stone-800 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Foto Aktif Berhasil Dimuat</span>
            </div>
            <div className="text-[11px] text-stone-500 font-mono truncate max-w-xs sm:max-w-md mt-0.5">
              {value.startsWith('data:') ? 'Foto Berkas Lokal (Data Base64)' : value}
            </div>
            {recommendation && (
              <p className="text-[10px] text-emerald-800 mt-1 font-medium">{recommendation}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {onResetDefault && (
              <button
                type="button"
                onClick={onResetDefault}
                className="px-2.5 py-1 text-[11px] font-bold text-stone-600 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                {defaultLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-2.5 py-1 text-[11px] font-bold text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            >
              Hapus Foto
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

type CmsTab = 'branding' | 'hero' | 'about' | 'officers' | 'services' | 'gallery' | 'contact' | 'faqs'


export default function CmsManagement() {
  const { cmsContent, updateCmsContent, currentUser, withActionLoading, refreshAppData, refreshCmsContent } = useApp()
  const [activeTab, setActiveTab] = useState<CmsTab>('branding')
  const [isSaved, setIsSaved] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isModalSaving, setIsModalSaving] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type })
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr))
    }, 3500)
  }

  // Smooth scroll controller for horizontal tabs navigation
  const tabsScrollRef = React.useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  const checkScroll = React.useCallback(() => {
    if (tabsScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = tabsScrollRef.current
      setCanScrollLeft(scrollLeft > 8)
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8)
    }
  }, [])

  React.useEffect(() => {
    checkScroll()
    const el = tabsScrollRef.current
    if (el) {
      el.addEventListener('scroll', checkScroll)
    }
    window.addEventListener('resize', checkScroll)
    return () => {
      if (el) el.removeEventListener('scroll', checkScroll)
      window.removeEventListener('resize', checkScroll)
    }
  }, [checkScroll])

  const scrollTabs = (dir: 'left' | 'right') => {
    if (tabsScrollRef.current) {
      const delta = dir === 'left' ? -220 : 220
      tabsScrollRef.current.scrollBy({ left: delta, behavior: 'smooth' })
      setTimeout(checkScroll, 320)
    }
  }

  // Local editable draft state initialized from context
  const [draft, setDraft] = useState<CmsContent>(() => {
    const cloned = JSON.parse(JSON.stringify(cmsContent))
    if (!cloned.gallery) cloned.gallery = []
    if (!cloned.officers) cloned.officers = []
    if (!cloned.services) cloned.services = []
    if (!cloned.about) cloned.about = {}
    if (!cloned.about.missions) cloned.about.missions = []
    return cloned
  })

  // Snapshot of last saved data to detect modified tabs across tab switches
  const [savedSnapshot, setSavedSnapshot] = useState<CmsContent>(() => {
    const cloned = JSON.parse(JSON.stringify(cmsContent))
    if (!cloned.gallery) cloned.gallery = []
    if (!cloned.officers) cloned.officers = []
    if (!cloned.services) cloned.services = []
    if (!cloned.about) cloned.about = {}
    if (!cloned.about.missions) cloned.about.missions = []
    return cloned
  })

  // Cek modifikasi per tab agar user tahu menu mana saja yang sudah diubah
  const modifiedTabs = React.useMemo(() => {
    if (!savedSnapshot) {
      return {
        branding: false,
        hero: false,
        about: false,
        contact: false,
        faqs: false,
      }
    }

    const brandingDiff =
      (draft.logoUrl || '') !== (savedSnapshot.logoUrl || '') ||
      (draft.siteTitle || '') !== (savedSnapshot.siteTitle || '') ||
      (draft.tagline || '') !== (savedSnapshot.tagline || '')

    const heroDiff =
      (draft.hero?.badge || '') !== (savedSnapshot.hero?.badge || '') ||
      (draft.hero?.titleLine1 || '') !== (savedSnapshot.hero?.titleLine1 || '') ||
      (draft.hero?.titleHighlight || '') !== (savedSnapshot.hero?.titleHighlight || '') ||
      (draft.hero?.titleLine2 || '') !== (savedSnapshot.hero?.titleLine2 || '') ||
      (draft.hero?.description || '') !== (savedSnapshot.hero?.description || '') ||
      (draft.hero?.ctaText || '') !== (savedSnapshot.hero?.ctaText || '') ||
      (draft.hero?.imageUrl || '') !== (savedSnapshot.hero?.imageUrl || '') ||
      (draft.hero?.memberCountBadge || '') !== (savedSnapshot.hero?.memberCountBadge || '') ||
      (draft.hero?.taglineBadge || '') !== (savedSnapshot.hero?.taglineBadge || '')

    const aboutDiff =
      (draft.about?.badge || '') !== (savedSnapshot.about?.badge || '') ||
      (draft.about?.headline || draft.about?.title || '') !== (savedSnapshot.about?.headline || savedSnapshot.about?.title || '') ||
      (draft.about?.description || '') !== (savedSnapshot.about?.description || '') ||
      (draft.about?.imageUrl || '') !== (savedSnapshot.about?.imageUrl || '') ||
      (draft.about?.imageCaption || '') !== (savedSnapshot.about?.imageCaption || '') ||
      (draft.about?.legalNumber || '') !== (savedSnapshot.about?.legalNumber || '') ||
      (draft.about?.legalDate || '') !== (savedSnapshot.about?.legalDate || '') ||
      (draft.about?.jurisdiction || '') !== (savedSnapshot.about?.jurisdiction || '') ||
      (draft.about?.foundationPrinciple || '') !== (savedSnapshot.about?.foundationPrinciple || '') ||
      (draft.about?.vision || '') !== (savedSnapshot.about?.vision || '')

    const contactDiff =
      (draft.contact?.address || '') !== (savedSnapshot.contact?.address || '') ||
      (draft.contact?.phone || '') !== (savedSnapshot.contact?.phone || '') ||
      (draft.contact?.whatsapp || '') !== (savedSnapshot.contact?.whatsapp || '') ||
      (draft.contact?.email || '') !== (savedSnapshot.contact?.email || '') ||
      (draft.contact?.operatingHours || draft.contact?.hours || '') !== (savedSnapshot.contact?.operatingHours || savedSnapshot.contact?.hours || '') ||
      (draft.contact?.googleMapsUrl || '') !== (savedSnapshot.contact?.googleMapsUrl || '')

    const faqsDiff = JSON.stringify(draft.faqs || []) !== JSON.stringify(savedSnapshot.faqs || [])

    return {
      branding: brandingDiff,
      hero: heroDiff,
      about: aboutDiff,
      contact: contactDiff,
      faqs: faqsDiff,
    }
  }, [draft, savedSnapshot])

  const modifiedTabNames = React.useMemo(() => {
    const list: string[] = []
    if (modifiedTabs.branding) list.push('Logo & Navbar')
    if (modifiedTabs.hero) list.push('Hero & Banner')
    if (modifiedTabs.about) list.push('Tentang & Legalitas')
    if (modifiedTabs.contact) list.push('Kontak')
    if (modifiedTabs.faqs) list.push('FAQ')
    return list
  }, [modifiedTabs])

  const totalModified = modifiedTabNames.length
  const isAnyTabModified = totalModified > 0

  // Synchronize draft whenever cmsContent changes from context/backend ONLY IF no unsaved edits
  useEffect(() => {
    if (cmsContent) {
      const cloned = JSON.parse(JSON.stringify(cmsContent))
      if (!cloned.gallery) cloned.gallery = []
      if (!cloned.officers) cloned.officers = []
      if (!cloned.services) cloned.services = []
      if (!cloned.about) cloned.about = {}
      if (!cloned.about.missions) cloned.about.missions = []

      // Jika user belum melakukan perubahan draft, update draft & baseline snapshot dari server
      if (!isAnyTabModified) {
        setDraft(cloned)
        setSavedSnapshot(JSON.parse(JSON.stringify(cloned)))
      } else {
        // Jika ada perubahan draft, jangan timpa teks draft yang sedang diedit.
        // Cukup perbarui list yang dikelola modal (officers, services, gallery, missions)
        setDraft((prev) => ({
          ...prev,
          officers: cloned.officers,
          services: cloned.services,
          gallery: cloned.gallery,
          about: {
            ...prev.about,
            missions: cloned.about?.missions || [],
          },
        }))
        setSavedSnapshot((prev) => ({
          ...prev,
          officers: cloned.officers,
          services: cloned.services,
          gallery: cloned.gallery,
          about: {
            ...prev.about,
            missions: cloned.about?.missions || [],
          },
        }))
      }
    }
  }, [cmsContent, isAnyTabModified])

  // FAQ new item draft
  const [newFaqQ, setNewFaqQ] = useState('')
  const [newFaqA, setNewFaqA] = useState('')
  const [showAddFaq, setShowAddFaq] = useState(false)

  // ─── Modal States ───
  // 1. Gallery
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false)
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null)
  const [galleryForm, setGalleryForm] = useState<ActivityGalleryItem>({
    id: '',
    title: '',
    category: 'ORGANISASI',
    date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    location: 'Desa Juntinyuat, Indramayu',
    imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80',
    description: '',
    isFeatured: false,
  })

  // 2. Officer
  const [isOfficerModalOpen, setIsOfficerModalOpen] = useState(false)
  const [editingOfficerId, setEditingOfficerId] = useState<string | null>(null)
  const [officerForm, setOfficerForm] = useState<CmsOfficerItem>({
    id: '',
    fullName: '',
    positionTitle: '',
    role: 'pengurus',
    roleTag: 'Pengurus Operasional',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
    duty: '',
    skNumber: 'SK-05/KOP-PMI/V/2023',
    termStartYear: 2023,
    termEndYear: 2028,
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  })

  // 3. Service
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false)
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null)
  const [serviceForm, setServiceForm] = useState<CmsServiceItem>({
    id: '',
    code: '01',
    tag: 'Layanan Utama',
    title: '',
    desc: '',
    points: ['Poin keunggulan layanan 1', 'Poin keunggulan layanan 2'],
    footerNote: 'Tersedia bagi Anggota Aktif',
  })
  const [newServicePoint, setNewServicePoint] = useState('')

  // 4. Mission
  const [isMissionModalOpen, setIsMissionModalOpen] = useState(false)
  const [editingMissionIdx, setEditingMissionIdx] = useState<number | null>(null)
  const [missionForm, setMissionForm] = useState<CmsMissionItem>({
    num: '01',
    title: '',
    desc: '',
    tag: 'Komitmen Koperasi',
  })

  // 5. In-App Delete Confirmation Modal State (pengganti window.confirm)
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'officer' | 'service' | 'gallery' | 'mission'
    id?: string
    idx?: number
    title: string
    subtitle?: string
  } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const confirmDeleteAction = async () => {
    if (!deleteTarget || isDeleting) return
    setIsDeleting(true)
    const { type, id, idx } = deleteTarget
    try {
      if (type === 'officer' && id) {
        await executeDeleteOfficer(id)
      } else if (type === 'service' && id) {
        await executeDeleteService(id)
      } else if (type === 'gallery' && id) {
        await executeDeleteGallery(id)
      } else if (type === 'mission' && idx !== undefined) {
        await executeDeleteMission(idx)
      }
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const canManage = hasPermission(currentUser.role, 'cms.manage') || currentUser.role === 'ketua'

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (isSaving) return
    setIsSaving(true)

    const sectionsToSaveLabel = isAnyTabModified 
      ? modifiedTabNames.join(', ')
      : `Tab ${activeTab.toUpperCase()}`

    await withActionLoading(
      async () => {
        // 1. Siapkan payload lengkap untuk bulk-update
        const bulkPayload: {
          branding?: { logo_url: string; site_title?: string; tagline?: string }
          hero?: any
          about?: any
          contact?: any
          faqs?: any
        } = {}

        if (modifiedTabs.branding || activeTab === 'branding' || !isAnyTabModified) {
          bulkPayload.branding = {
            logo_url: draft.logoUrl || '/assets/logo.png',
            site_title: draft.siteTitle,
            tagline: draft.tagline,
          }
        }

        if (modifiedTabs.hero || activeTab === 'hero' || !isAnyTabModified) {
          bulkPayload.hero = {
            badge: draft.hero.badge,
            title_line1: draft.hero.titleLine1,
            title_highlight: draft.hero.titleHighlight,
            title_line2: draft.hero.titleLine2,
            description: draft.hero.description,
            cta_text: draft.hero.ctaText,
            image_url: draft.hero.imageUrl || '',
            member_count_badge: draft.hero.memberCountBadge,
            tagline_badge: draft.hero.taglineBadge,
          }
        }

        if (modifiedTabs.about || activeTab === 'about' || !isAnyTabModified) {
          bulkPayload.about = {
            badge: draft.about.badge,
            headline: draft.about.headline || draft.about.title,
            description: draft.about.description,
            image_url: draft.about.imageUrl || '',
            image_caption: draft.about.imageCaption || '',
            legal_number: draft.about.legalNumber,
            legal_date: draft.about.legalDate || '',
            jurisdiction: draft.about.jurisdiction || 'Kemenkop dan UKM Republik Indonesia',
            foundation_principle: draft.about.foundationPrinciple || 'Pancasila & UUD 1945',
            vision: draft.about.vision || '',
          }
        }

        if (modifiedTabs.contact || activeTab === 'contact' || !isAnyTabModified) {
          bulkPayload.contact = {
            address: draft.contact.address,
            phone: draft.contact.phone,
            whatsapp: draft.contact.whatsapp || draft.contact.phone,
            email: draft.contact.email,
            operating_hours: draft.contact.operatingHours || draft.contact.hours || '',
            google_maps_url: draft.contact.googleMapsUrl,
          }
        }

        if (modifiedTabs.faqs || activeTab === 'faqs' || !isAnyTabModified) {
          bulkPayload.faqs = draft.faqs || []
        }

        // 2. Kirim sekaligus ke endpoint bulkUpdate backend
        let savedNames: string[] = []
        try {
          const res = await cmsApi.bulkUpdate(bulkPayload)
          if (res.saved_sections && res.saved_sections.length > 0) {
            savedNames = res.saved_sections
          }
        } catch (bulkErr) {
          console.warn('Bulk update endpoint failed, falling back to individual calls:', bulkErr)
          const tasks: Promise<any>[] = []
          if (bulkPayload.branding) tasks.push(cmsApi.updateBranding(bulkPayload.branding))
          if (bulkPayload.hero) tasks.push(cmsApi.updateHero(bulkPayload.hero))
          if (bulkPayload.about) tasks.push(cmsApi.updateAbout(bulkPayload.about))
          if (bulkPayload.contact) tasks.push(cmsApi.updateContact(bulkPayload.contact))
          if (bulkPayload.faqs) tasks.push(cmsApi.syncFaqs(bulkPayload.faqs))
          await Promise.allSettled(tasks)
        }

        // 3. Update context state (dengan skipLoading agar modal tidak tumpuk)
        await updateCmsContent(draft, true)

        // 4. Update saved snapshot ke draft terkini
        setSavedSnapshot(JSON.parse(JSON.stringify(draft)))

        // 5. Refresh context & public live data
        await refreshAppData()
        await refreshCmsContent()

        setIsSaved(true)
        const toastMsg = savedNames.length > 0
          ? `Perubahan (${savedNames.join(', ')}) berhasil disimpan dan dipublikasikan!`
          : 'Perubahan seluruh halaman berhasil disimpan dan dipublikasikan!'
        showToast(toastMsg, 'success')
        setTimeout(() => setIsSaved(false), 3500)
      },
      {
        title: 'Menyimpan Konten CMS',
        description: `Menyimpan dan mempublikasikan seluruh perubahan (${sectionsToSaveLabel}) ke landing page...`,
        icon: 'save',
        successMessage: 'Perubahan seluruh halaman berhasil disimpan dan dipublikasikan!',
      }
    ).catch((err) => {
      console.warn('Syncing CMS to backend failed:', err)
      showToast('Perubahan disimpan di sesi lokal (sinkronisasi server offline)', 'info')
    }).finally(() => {
      setIsSaving(false)
    })
  }

  // ─── FAQ Handlers ───
  const handleAddFaq = async () => {
    if (!newFaqQ.trim() || !newFaqA.trim()) return
    const newFaqs = [...draft.faqs, { question: newFaqQ.trim(), answer: newFaqA.trim() }]
    const newDraft = { ...draft, faqs: newFaqs }
    setDraft(newDraft)
    await updateCmsContent({ faqs: newFaqs })
    try {
      await cmsApi.syncFaqs(newFaqs)
      await refreshAppData()
    } catch (err) {
      console.warn('Failed syncing faqs to server:', err)
    }
    setNewFaqQ('')
    setNewFaqA('')
    setShowAddFaq(false)
    showToast('Tanya-jawab berhasil ditambahkan', 'success')
  }

  const handleRemoveFaq = async (index: number) => {
    const newFaqs = draft.faqs.filter((_, i) => i !== index)
    const newDraft = { ...draft, faqs: newFaqs }
    setDraft(newDraft)
    await updateCmsContent({ faqs: newFaqs })
    try {
      await cmsApi.syncFaqs(newFaqs)
      await refreshAppData()
    } catch (err) {
      console.warn('Failed syncing faqs to server:', err)
    }
    showToast('Tanya-jawab dihapus dari daftar', 'info')
  }

  // ─── Gallery Handlers ───
  const handleOpenAddGallery = () => {
    setEditingGalleryId(null)
    setGalleryForm({
      id: `gal-${Date.now()}`,
      title: '',
      category: 'ORGANISASI',
      date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      location: 'Desa Juntinyuat, Indramayu',
      imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80',
      description: '',
      isFeatured: false,
    })
    setIsGalleryModalOpen(true)
  }

  const handleOpenEditGallery = (item: ActivityGalleryItem) => {
    setEditingGalleryId(item.id)
    setGalleryForm({ ...item })
    setIsGalleryModalOpen(true)
  }

  const handleSaveGalleryModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!galleryForm.title.trim() || !galleryForm.imageUrl.trim()) {
      showToast('Judul dan foto kegiatan wajib diisi', 'error')
      return
    }

    setIsModalSaving(true)
    const payload = {
      title: galleryForm.title,
      category: galleryForm.category,
      date: galleryForm.date,
      location: galleryForm.location,
      image_url: galleryForm.imageUrl,
      description: galleryForm.description,
      is_featured: galleryForm.isFeatured,
    }

    await withActionLoading(
      async () => {
        let realId = editingGalleryId || `gal-${Date.now()}`
        try {
          const res = await cmsApi.saveGallery(payload, editingGalleryId || undefined)
          if (res.data?.id) realId = String(res.data.id)
        } catch (err) {
          console.warn('Failed saving gallery to server:', err)
        }

        const currentGallery = draft.gallery || []
        let updated: ActivityGalleryItem[]
        if (editingGalleryId) {
          updated = currentGallery.map((item) =>
            item.id === editingGalleryId ? { ...galleryForm, id: realId } : item
          )
        } else {
          updated = [{ ...galleryForm, id: realId }, ...currentGallery]
        }
        const newDraft = { ...draft, gallery: updated }
        setDraft(newDraft)
        await updateCmsContent({ gallery: updated })
        await refreshAppData()
        showToast(editingGalleryId ? 'Dokumentasi galeri berhasil diperbarui!' : 'Dokumentasi berhasil ditambahkan ke galeri!', 'success')
        setIsGalleryModalOpen(false)
      },
      {
        title: editingGalleryId ? 'Memperbarui Galeri Kegiatan' : 'Menambahkan Foto ke Galeri',
        description: 'Menyimpan dokumentasi foto kegiatan koperasi ke server...',
        icon: 'save',
        successMessage: editingGalleryId ? 'Dokumentasi galeri berhasil diperbarui!' : 'Dokumentasi berhasil ditambahkan ke galeri!',
      }
    ).finally(() => {
      setIsModalSaving(false)
    })
  }

  const handleDeleteGallery = (galleryOrId: ActivityGalleryItem | string) => {
    const item = typeof galleryOrId === 'string'
      ? (draft.gallery || []).find((g) => String(g.id) === String(galleryOrId))
      : galleryOrId
    const id = typeof galleryOrId === 'string' ? galleryOrId : galleryOrId.id
    setDeleteTarget({
      type: 'gallery',
      id,
      title: item?.title || 'Dokumentasi Galeri',
      subtitle: item ? `${item.category} • ${item.date}` : 'Galeri Aktivitas',
    })
  }

  const executeDeleteGallery = async (id: string) => {
    // 1. Optimistic DOM manipulation
    const current = draft.gallery || []
    const updated = current.filter((item) => String(item.id) !== String(id))
    const newDraft = { ...draft, gallery: updated }
    setDraft(newDraft)

    // 2. Persist to context and local storage immediately
    await updateCmsContent({ gallery: updated }, true)

    // 3. Delete from backend server
    try {
      await cmsApi.deleteGallery(id)
    } catch (err) {
      console.warn('Gagal menghapus galeri di backend:', err)
    }

    // 4. Invalidate & refresh live public CMS cache
    await refreshCmsContent()
    showToast('Dokumentasi aktivitas berhasil dihapus dari galeri', 'success')
  }

  const handleToggleGalleryFeatured = async (id: string) => {
    const updated = (draft.gallery || []).map((item) =>
      item.id === id ? { ...item, isFeatured: !item.isFeatured } : item
    )
    const newDraft = { ...draft, gallery: updated }
    setDraft(newDraft)
    await updateCmsContent({ gallery: updated })
  }

  // ─── Officer Handlers ───
  const handleOpenAddOfficer = () => {
    setEditingOfficerId(null)
    setOfficerForm({
      id: `OFF-${Date.now()}`,
      fullName: '',
      positionTitle: '',
      role: 'pengurus',
      roleTag: 'Pengurus Operasional',
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
      duty: '',
      skNumber: 'SK-05/KOP-PMI/V/2023',
      termStartYear: 2023,
      termEndYear: 2028,
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    })
    setIsOfficerModalOpen(true)
  }

  const handleOpenEditOfficer = (officer: CmsOfficerItem) => {
    setEditingOfficerId(officer.id)
    setOfficerForm({ ...officer })
    setIsOfficerModalOpen(true)
  }

  const handleSaveOfficerModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!officerForm.fullName.trim() || !officerForm.positionTitle.trim()) {
      showToast('Nama lengkap dan jabatan organisasi wajib diisi', 'error')
      return
    }

    setIsModalSaving(true)
    const officerPayload = {
      fullName: officerForm.fullName,
      positionTitle: officerForm.positionTitle,
      role: officerForm.role,
      roleTag: officerForm.roleTag,
      avatarUrl: officerForm.avatarUrl,
      duty: officerForm.duty,
      skNumber: officerForm.skNumber,
      termStartYear: officerForm.termStartYear,
      termEndYear: officerForm.termEndYear,
      badgeColor: officerForm.badgeColor,
    }

    await withActionLoading(
      async () => {
        let realId = editingOfficerId
        try {
          const res = await cmsApi.saveOfficer(officerPayload, editingOfficerId || undefined)
          if (res.data?.id) realId = String(res.data.id)
        } catch (err) {
          console.warn('Failed saving officer to server:', err)
        }
        if (!realId) realId = `OFF-${Date.now()}`

        const current = draft.officers || []
        let updated: CmsOfficerItem[]
        if (editingOfficerId) {
          updated = current.map((item) =>
            item.id === editingOfficerId ? { ...officerForm, id: realId! } : item
          )
        } else {
          updated = [...current, { ...officerForm, id: realId }]
        }
        const newDraft = { ...draft, officers: updated }
        setDraft(newDraft)
        await updateCmsContent({ officers: updated })
        await refreshAppData()
        showToast(editingOfficerId ? 'Data pengurus berhasil diperbarui!' : 'Pengurus baru berhasil ditambahkan!', 'success')
        setIsOfficerModalOpen(false)
      },
      {
        title: editingOfficerId ? 'Memperbarui Susunan Pengurus' : 'Menambahkan Pengurus Baru',
        description: 'Menyimpan profil pengurus ke dalam struktur kepengurusan portal...',
        icon: 'member',
        successMessage: editingOfficerId ? 'Data pengurus berhasil diperbarui!' : 'Pengurus baru berhasil ditambahkan!',
      }
    ).finally(() => {
      setIsModalSaving(false)
    })
  }

  const handleDeleteOfficer = (officerOrId: CmsOfficerItem | string) => {
    const officer = typeof officerOrId === 'string'
      ? (draft.officers || []).find((o) => String(o.id) === String(officerOrId))
      : officerOrId
    const id = typeof officerOrId === 'string' ? officerOrId : officerOrId.id
    setDeleteTarget({
      type: 'officer',
      id,
      title: officer?.fullName || 'Pengurus Terpilih',
      subtitle: officer?.positionTitle || 'Struktur Organisasi',
    })
  }

  const executeDeleteOfficer = async (id: string) => {
    // 1. Optimistic DOM manipulation
    const current = draft.officers || []
    const updated = current.filter((item) => String(item.id) !== String(id))
    const newDraft = { ...draft, officers: updated }
    setDraft(newDraft)

    // 2. Persist to context and local storage immediately
    await updateCmsContent({ officers: updated }, true)

    // 3. Delete from backend server
    try {
      await cmsApi.deleteOfficer(id)
    } catch (err) {
      console.warn('Gagal menghapus pengurus di backend:', err)
    }

    // 4. Invalidate & refresh live public CMS cache
    await refreshCmsContent()
    showToast('Pengurus berhasil dihapus dari susunan organisasi', 'success')
  }

  // ─── Service Handlers ───
  const handleOpenAddService = () => {
    setEditingServiceId(null)
    const maxCode = (draft.services || []).reduce((max, s) => {
      const num = parseInt(s.code || '0', 10)
      return isNaN(num) ? max : Math.max(max, num)
    }, 0)
    const nextCode = String(maxCode + 1).padStart(2, '0')
    setServiceForm({
      id: `srv-${Date.now()}`,
      code: nextCode,
      tag: 'Layanan Baru',
      title: '',
      desc: '',
      points: ['Keunggulan layanan pertama', 'Keunggulan layanan kedua'],
      footerNote: 'Tersedia bagi Anggota Koperasi',
    })
    setNewServicePoint('')
    setIsServiceModalOpen(true)
  }

  const handleOpenEditService = (service: CmsServiceItem) => {
    setEditingServiceId(service.id)
    setServiceForm({ ...service, points: [...service.points] })
    setNewServicePoint('')
    setIsServiceModalOpen(true)
  }

  const handleSaveServiceModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!serviceForm.title.trim()) {
      showToast('Judul layanan wajib diisi', 'error')
      return
    }

    setIsModalSaving(true)
    const codeNum = parseInt(serviceForm.code, 10) || ((draft.services?.length || 0) + 1)
    const payload = {
      code: serviceForm.code,
      tag: serviceForm.tag,
      title: serviceForm.title,
      description: serviceForm.desc,
      points: serviceForm.points,
      footer_note: serviceForm.footerNote,
      order_index: codeNum,
    }

    await withActionLoading(
      async () => {
        let realId = editingServiceId
        try {
          const res = await cmsApi.saveService(payload, editingServiceId || undefined)
          if (res.data?.id) realId = String(res.data.id)
        } catch (err) {
          console.warn('Failed saving service to server:', err)
        }
        if (!realId) realId = `srv-${Date.now()}`

        const current = draft.services || []
        let updated: CmsServiceItem[]
        if (editingServiceId) {
          updated = current.map((item) =>
            item.id === editingServiceId ? { ...serviceForm, id: realId! } : item
          )
        } else {
          updated = [...current, { ...serviceForm, id: realId }]
        }
        // Pastikan daftar layanan diurutkan secara natural ascending berdasarkan kode layanannya
        updated.sort((a, b) => {
          const numA = parseInt(a.code || '0', 10)
          const numB = parseInt(b.code || '0', 10)
          if (!isNaN(numA) && !isNaN(numB)) return numA - numB
          return (a.code || '').localeCompare(b.code || '', undefined, { numeric: true })
        })
        const newDraft = { ...draft, services: updated }
        setDraft(newDraft)
        await updateCmsContent({ services: updated })
        await refreshAppData()
        showToast(editingServiceId ? 'Layanan berhasil diperbarui!' : 'Layanan baru berhasil ditambahkan!', 'success')
        setIsServiceModalOpen(false)
      },
      {
        title: editingServiceId ? 'Memperbarui Layanan' : 'Menambahkan Layanan Baru',
        description: 'Menyimpan spesifikasi layanan dan poin keunggulan koperasi...',
        icon: 'save',
        successMessage: editingServiceId ? 'Layanan berhasil diperbarui!' : 'Layanan baru berhasil ditambahkan!',
      }
    ).finally(() => {
      setIsModalSaving(false)
    })
  }

  const handleDeleteService = (serviceOrId: CmsServiceItem | string) => {
    const srv = typeof serviceOrId === 'string'
      ? (draft.services || []).find((s) => String(s.id) === String(serviceOrId))
      : serviceOrId
    const id = typeof serviceOrId === 'string' ? serviceOrId : serviceOrId.id
    setDeleteTarget({
      type: 'service',
      id,
      title: srv?.title || 'Layanan Terpilih',
      subtitle: srv ? `Kode: ${srv.code} • ${srv.tag}` : 'Section Layanan',
    })
  }

  const executeDeleteService = async (id: string) => {
    // 1. Optimistic DOM manipulation
    const current = draft.services || []
    const updated = current.filter((item) => String(item.id) !== String(id))
    const newDraft = { ...draft, services: updated }
    setDraft(newDraft)

    // 2. Persist to context and local storage immediately
    await updateCmsContent({ services: updated }, true)

    // 3. Delete from backend server
    try {
      await cmsApi.deleteService(id)
    } catch (err) {
      console.warn('Gagal menghapus layanan di backend:', err)
    }

    // 4. Invalidate & refresh live public CMS cache
    await refreshCmsContent()
    showToast('Layanan berhasil dihapus dari katalog', 'success')
  }

  const handleAddPointToService = () => {
    if (!newServicePoint.trim()) return
    setServiceForm((prev) => ({
      ...prev,
      points: [...prev.points, newServicePoint.trim()],
    }))
    setNewServicePoint('')
  }

  const handleRemovePointFromService = (pIdx: number) => {
    setServiceForm((prev) => ({
      ...prev,
      points: prev.points.filter((_, i) => i !== pIdx),
    }))
  }

  // ─── Mission Handlers ───
  const handleOpenAddMission = () => {
    setEditingMissionIdx(null)
    const nextNum = String((draft.about.missions?.length || 0) + 1).padStart(2, '0')
    setMissionForm({
      num: nextNum,
      title: '',
      desc: '',
      tag: 'Komitmen Koperasi',
    })
    setIsMissionModalOpen(true)
  }

  const handleOpenEditMission = (m: CmsMissionItem, idx: number) => {
    setEditingMissionIdx(idx)
    setMissionForm({ ...m })
    setIsMissionModalOpen(true)
  }

  const handleSaveMissionModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!missionForm.title.trim() || !missionForm.desc.trim()) {
      showToast('Judul dan uraian butir misi wajib diisi', 'error')
      return
    }

    setIsModalSaving(true)
    const payload = {
      num_label: missionForm.num,
      title: missionForm.title,
      description: missionForm.desc,
      tag: missionForm.tag,
    }

    await withActionLoading(
      async () => {
        const missionId = missionForm.id || undefined
        let realId = missionId
        try {
          const res = await cmsApi.saveMission(payload, missionId)
          if (res.data?.id) realId = String(res.data.id)
        } catch (err) {
          console.warn('Failed saving mission to server:', err)
        }
        if (!realId) realId = `mis-${Date.now()}`

        const current = draft.about.missions || []
        let updated: CmsMissionItem[]
        if (editingMissionIdx !== null) {
          updated = current.map((item, idx) => (idx === editingMissionIdx ? { ...missionForm, id: realId } : item))
        } else {
          updated = [...current, { ...missionForm, id: realId }]
        }
        const newAbout = { ...draft.about, missions: updated }
        const newDraft = { ...draft, about: newAbout }
        setDraft(newDraft)
        await updateCmsContent({ about: newAbout })
        await refreshAppData()
        showToast(editingMissionIdx !== null ? 'Butir misi berhasil diperbarui!' : 'Butir misi baru berhasil ditambahkan!', 'success')
        setIsMissionModalOpen(false)
      },
      {
        title: editingMissionIdx !== null ? 'Memperbarui Butir Misi' : 'Menambahkan Butir Misi',
        description: 'Menyimpan komitmen visi-misi koperasi ke portal...',
        icon: 'save',
        successMessage: editingMissionIdx !== null ? 'Butir misi berhasil diperbarui!' : 'Butir misi baru berhasil ditambahkan!',
      }
    ).finally(() => {
      setIsModalSaving(false)
    })
  }

  const handleDeleteMission = (idx: number) => {
    const m = draft.about?.missions?.[idx]
    setDeleteTarget({
      type: 'mission',
      idx,
      title: m?.title || 'Butir Misi',
      subtitle: m ? `Butir ${m.num} • ${m.tag}` : 'Visi & Misi',
    })
  }

  const executeDeleteMission = async (idx: number) => {
    const target = draft.about?.missions?.[idx]
    const current = draft.about?.missions || []
    const updated = current.filter((_, i) => i !== idx)
    const newAbout = { ...draft.about, missions: updated }
    const newDraft = { ...draft, about: newAbout }
    setDraft(newDraft)

    await updateCmsContent({ about: newAbout }, true)

    if (target?.id) {
      try {
        await cmsApi.deleteMission(target.id)
      } catch (err) {
        console.warn('Gagal menghapus misi di backend:', err)
      }
    }

    await refreshCmsContent()
    showToast('Butir misi berhasil dihapus', 'success')
  }

  return (
    <div className="space-y-6">
      {/* ─── Floating Toast Notification ─── */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md animate-in slide-in-from-top-3 duration-200 text-xs font-bold transition-all bg-white/95 text-stone-800 border-stone-200">
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
          {toast.type === 'error' && <X className="w-4 h-4 text-rose-600 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-2">
            <Globe className="w-3.5 h-3.5 text-emerald-700" />
            <span>Manajemen Konten Publik • Akses Ketua & Sekretaris</span>
          </div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            CMS Landing Page Koperasi
          </h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Kustomisasi logo navbar, hero & foto, profil legalitas & misi, struktur pengurus, layanan, galeri, dan kontak resmi.
          </p>
        </div>

        {canManage && isSaved && (
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Tersimpan ke Web!</span>
            </span>
          </div>
        )}
      </div>

      {/* ─── Banner Notifikasi Draft Multi-Tab (jika ada tab yang belum disimpan) ─── */}
      {isAnyTabModified && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs animate-fadeIn">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
          <span>
            <strong>{totalModified} menu memiliki perubahan tersimpan di draft:</strong>{' '}
            <span className="font-bold text-amber-950 underline decoration-amber-300 decoration-2">
              {modifiedTabNames.join(', ')}
            </span>
            . Anda bebas berpindah menu lain tanpa khawatir data terhapus. Gunakan tombol <strong>Simpan Perubahan</strong> di bagian bawah halaman untuk mempublikasikannya ke website.
          </span>
        </div>
      )}

      {/* ─── Tabs Navigation with Sweet Horizontal Scroll Design ─── */}
      <div className="relative group">
        {/* Left Arrow Button */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollTabs('left')}
            className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white text-stone-700 shadow-md border border-stone-200 flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-800 hover:scale-105 transition-all cursor-pointer"
            aria-label="Scroll ke kiri"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Left fade gradient mask */}
        {canScrollLeft && (
          <div className="absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-stone-50 via-stone-50/80 to-transparent pointer-events-none z-10 rounded-l-2xl" />
        )}

        {/* Scrollable Tabs Container */}
        <div
          ref={tabsScrollRef}
          className="flex items-center gap-1.5 bg-[#F8FAF7] p-1.5 rounded-2xl border border-[#DCE3DE] text-xs font-bold overflow-x-auto shadow-2xs scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            onClick={(e) => {
              setActiveTab('branding')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 relative ${
              activeTab === 'branding'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Image className="w-3.5 h-3.5 text-emerald-700" />
            <span>Logo & Navbar</span>
            {modifiedTabs.branding && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Perubahan belum disimpan" />
            )}
          </button>

          <button
            onClick={(e) => {
              setActiveTab('hero')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 relative ${
              activeTab === 'hero'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Hero & Foto Banner</span>
            {modifiedTabs.hero && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Perubahan belum disimpan" />
            )}
          </button>

          <button
            onClick={(e) => {
              setActiveTab('about')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 relative ${
              activeTab === 'about'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Building className="w-3.5 h-3.5 text-blue-700" />
            <span>Tentang & Visi Misi</span>
            {modifiedTabs.about && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Perubahan belum disimpan" />
            )}
          </button>

          <button
            onClick={(e) => {
              setActiveTab('officers')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'officers'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-700" />
            <span>Struktur Pengurus ({draft.officers?.length || 0})</span>
          </button>

          <button
            onClick={(e) => {
              setActiveTab('services')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'services'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-purple-700" />
            <span>Section Layanan ({draft.services?.length || 0})</span>
          </button>

          <button
            onClick={(e) => {
              setActiveTab('gallery')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'gallery'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Images className="w-3.5 h-3.5 text-rose-600" />
            <span>Galeri Aktivitas ({draft.gallery?.length || 0})</span>
          </button>

          <button
            onClick={(e) => {
              setActiveTab('contact')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 relative ${
              activeTab === 'contact'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <Phone className="w-3.5 h-3.5 text-emerald-700" />
            <span>Informasi Kontak</span>
            {modifiedTabs.contact && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Perubahan belum disimpan" />
            )}
          </button>

          <button
            onClick={(e) => {
              setActiveTab('faqs')
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 relative ${
              activeTab === 'faqs'
                ? 'bg-white text-emerald-950 shadow-xs font-extrabold border border-stone-200'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-stone-500" />
            <span>FAQ ({draft.faqs?.length || 0})</span>
            {modifiedTabs.faqs && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Perubahan belum disimpan" />
            )}
          </button>
        </div>

        {/* Right fade gradient mask */}
        {canScrollRight && (
          <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-stone-50 via-stone-50/80 to-transparent pointer-events-none z-10 rounded-r-2xl" />
        )}

        {/* Right Arrow Button */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollTabs('right')}
            className="absolute right-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white text-stone-700 shadow-md border border-stone-200 flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-800 hover:scale-105 transition-all cursor-pointer"
            aria-label="Scroll ke kanan"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ─── Content Editor ─── */}
      <form onSubmit={handleSave} className="space-y-6">
        
        {/* ============================================================ */}
        {/* TAB 1: LOGO PADA NAVBAR */}
        {/* ============================================================ */}
        {activeTab === 'branding' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                <Image className="w-5 h-5 text-emerald-700" />
                <span>Pengaturan Logo pada Navbar & Identitas Visual</span>
              </h2>
              <p className="text-xs text-[#526158] mt-0.5">
                Ubah logo resmi koperasi yang tampil di pojok kiri atas navigation bar seluruh halaman.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Preview Box */}
              <div className="md:col-span-4 bg-stone-50 p-5 rounded-2xl border border-stone-200 flex flex-col items-center text-center">
                <span className="text-xs font-bold text-stone-500 mb-3">Preview Logo Navbar:</span>
                <div className="w-24 h-24 rounded-full bg-white p-2 border-2 border-stone-200 shadow-sm flex items-center justify-center overflow-hidden mb-3">
                  <img
                    src={draft.logoUrl || '/assets/logo.png'}
                    alt="Preview Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).src = '/assets/logo.png'
                    }}
                  />
                </div>
                <div className="text-xs font-bold text-stone-900">Koperasi Peduli Buruh Migran</div>
                <div className="text-[10px] text-emerald-700 font-extrabold uppercase">Indramayu</div>

                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, logoUrl: '/assets/logo.png' })}
                  className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-[11px] font-bold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset ke Logo Standar</span>
                </button>
              </div>

              {/* Form Input with Dual Mode File Upload & URL */}
              <div className="md:col-span-8 space-y-4">
                <CmsImageUploader
                  label="Logo Resmi Navbar & Brand Identity *"
                  description="Unggah file foto logo langsung atau masukkan tautan URL gambar transparan (PNG/SVG/WebP)"
                  value={draft.logoUrl || ''}
                  onChange={(val) => setDraft({ ...draft, logoUrl: val })}
                  placeholder="/assets/logo.png atau https://.../logo.png"
                  recommendation="Rekomendasi: Format PNG transparan persegi 1:1 (min. 128x128px) agar tajam dan rapi di navbar desktop & mobile."
                  onResetDefault={() => setDraft({ ...draft, logoUrl: '/assets/logo.png' })}
                  defaultLabel="Reset Logo Default"
                  previewAspect="square"
                />

                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                  <span className="font-bold">Tips Optimal:</span> Disarankan gambar berformat PNG transparan rasio 1:1 (persegi) dengan resolusi minimal 128x128 piksel agar tajam saat tampil di dock navigasi desktop maupun mobile.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: HERO SECTION BESERTA FOTO */}
        {/* ============================================================ */}
        {activeTab === 'hero' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-600" />
                <span>Pengaturan Hero Section & Foto Banner Utama</span>
              </h2>
              <p className="text-xs text-[#526158] mt-0.5">
                Kelola tajuk utama, narasi singkat, tombol aksi, serta foto figur utama yang tampil di beranda website.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Teks */}
              <div className="lg:col-span-8 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Badge Kapsul Atas</label>
                  <input
                    type="text"
                    value={draft.hero.badge}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, badge: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#17211C] mb-1">Judul Baris 1</label>
                    <input
                      type="text"
                      value={draft.hero.titleLine1}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, titleLine1: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#17211C] mb-1">Highlight Emas/Hijau</label>
                    <input
                      type="text"
                      value={draft.hero.titleHighlight}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, titleHighlight: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#17211C] mb-1">Judul Baris 2</label>
                    <input
                      type="text"
                      value={draft.hero.titleLine2}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, titleLine2: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Paragraf Deskripsi Hero</label>
                  <textarea
                    rows={3}
                    value={draft.hero.description}
                    onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, description: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#17211C] mb-1">Teks Tombol CTA</label>
                    <input
                      type="text"
                      value={draft.hero.ctaText}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, ctaText: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#17211C] mb-1">Badge Jumlah Anggota</label>
                    <input
                      type="text"
                      value={draft.hero.memberCountBadge || '500+ Anggota Aktif'}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, memberCountBadge: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#17211C] mb-1">Badge Tagline Bawah Foto</label>
                    <input
                      type="text"
                      value={draft.hero.taglineBadge || 'Pemberdayaan Purna PMI & Desa'}
                      onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, taglineBadge: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                    />
                  </div>
                </div>

                <CmsImageUploader
                  label="Foto Potret Banner Hero *"
                  description="Unggah file foto banner utama atau masukkan URL gambar potret berkualitas tinggi"
                  value={draft.hero.imageUrl || ''}
                  onChange={(val) => setDraft({ ...draft, hero: { ...draft.hero, imageUrl: val } })}
                  placeholder="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop"
                  recommendation="Rekomendasi: Rasio vertikal 3:4 atau potret resolusi minimal 800x1060px untuk tampilan tajam di sebelah headline."
                  onResetDefault={() =>
                    setDraft({
                      ...draft,
                      hero: {
                        ...draft.hero,
                        imageUrl:
                          'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop',
                      },
                    })
                  }
                  defaultLabel="Foto Standar Hero"
                  previewAspect="portrait"
                />
              </div>

              {/* Right Column: Live Card Preview */}
              <div className="lg:col-span-4 bg-stone-50 p-5 rounded-2xl border border-stone-200">
                <span className="block text-xs font-bold text-stone-600 mb-3 text-center">
                  Preview Foto Banner Hero:
                </span>
                <div className="relative rounded-2xl overflow-hidden aspect-[3/4] bg-stone-900 border-2 border-white shadow-md mx-auto max-w-[240px]">
                  <img
                    src={draft.hero.imageUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop'}
                    alt="Preview Hero"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop'
                    }}
                  />
                  <div className="absolute bottom-2 left-2 right-2">
                    <div className="bg-stone-950/90 text-white text-[10px] font-bold text-center py-1.5 px-2 rounded-full border border-stone-700">
                      {draft.hero.taglineBadge || 'Pemberdayaan Purna PMI'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: SEMUA DATA SECTION TENTANG (KECUALI FOKUS PEMBERDAYAAN) */}
        {/* ============================================================ */}
        {activeTab === 'about' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                <Building className="w-5 h-5 text-blue-700" />
                <span>Section Tentang: Narasi Profil, Legalitas, Visi & Misi</span>
              </h2>
              <p className="text-xs text-[#526158] mt-0.5">
                Kelola sejarah, foto tim/komunitas, legalitas akta resmi, teks visi, dan butir-butir misi koperasi.
              </p>
            </div>

            {/* Banner Pengecualian */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Ketentuan Khusus:</span> Blok <em>"Fokus Pemberdayaan & Identitas"</em> (6 pilar komunitas desa) di bagian bawah Section Tentang adalah nilai fundamental paten yang dikunci dari perubahan CMS.
              </div>
            </div>

            {/* 1. Header & Narasi */}
            <div className="space-y-4 pt-2 border-t border-stone-100">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
                1. Profil & Narasi Sejarah
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Badge Kapsul</label>
                  <input
                    type="text"
                    value={draft.about.badge}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, badge: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Headline Judul Tentang</label>
                  <input
                    type="text"
                    value={draft.about.headline || 'Wadah Gotong Royong & Kemandirian Ekonomi Bersama'}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, headline: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#17211C] mb-1">
                  Paragraf Narasi Sejarah & Legalitas Pendirian Lengkap
                </label>
                <textarea
                  rows={4}
                  value={draft.about.description}
                  onChange={(e) => setDraft({ ...draft, about: { ...draft.about, description: e.target.value } })}
                  className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20] leading-relaxed"
                />
              </div>

              {/* Foto Tim & Komunitas */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-4">
                <CmsImageUploader
                  label="Foto Dokumentasi Tim & Komunitas *"
                  description="Unggah file foto dokumentasi kegiatan atau masukkan URL foto resolusi lanskap"
                  value={draft.about.imageUrl || ''}
                  onChange={(val) => setDraft({ ...draft, about: { ...draft.about, imageUrl: val } })}
                  placeholder="https://images.unsplash.com/photo-1522071820081-009f0129c71c"
                  recommendation="Rekomendasi: Rasio lanskap 4:3 atau 16:9 memperlihatkan kehangatan pengurus dan anggota koperasi."
                  onResetDefault={() =>
                    setDraft({
                      ...draft,
                      about: {
                        ...draft.about,
                        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c',
                      },
                    })
                  }
                  defaultLabel="Foto Standar Komunitas"
                  previewAspect="wide"
                />

                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">
                    Keterangan Badge pada Foto
                  </label>
                  <input
                    type="text"
                    value={draft.about.imageCaption || 'Legalitas Resmi Berbadan Hukum'}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, imageCaption: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-white text-xs font-medium"
                    placeholder="Contoh: Terdaftar Kemenkop UKM RI"
                  />
                </div>
              </div>
            </div>

            {/* 2. Legalitas Mini Bar */}
            <div className="space-y-4 pt-4 border-t border-stone-100">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
                2. Legalitas Hukum & Landasan
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Nomor Akta</label>
                  <input
                    type="text"
                    value={draft.about.legalNumber}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, legalNumber: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#F7F8F5] text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Tanggal Pendirian</label>
                  <input
                    type="text"
                    value={draft.about.legalDate || '17 Mei 2023'}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, legalDate: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#F7F8F5] text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Kedudukan Hukum</label>
                  <input
                    type="text"
                    value={draft.about.jurisdiction || 'Desa Juntinyuat, Indramayu'}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, jurisdiction: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#F7F8F5] text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Asas & Landasan</label>
                  <input
                    type="text"
                    value={draft.about.foundationPrinciple || 'Pancasila & UUD 1945'}
                    onChange={(e) => setDraft({ ...draft, about: { ...draft.about, foundationPrinciple: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#F7F8F5] text-xs font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* 3. Visi & Misi */}
            <div className="space-y-4 pt-4 border-t border-stone-100">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
                3. Haluan Visi & Misi Koperasi
              </h3>

              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Teks Visi Resmi Koperasi *
                </label>
                <textarea
                  rows={2}
                  value={draft.about.vision || ''}
                  onChange={(e) => setDraft({ ...draft, about: { ...draft.about, vision: e.target.value } })}
                  placeholder="Menjadi Koperasi yang dapat mewujudkan pelayanan yang optimal..."
                  className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#F7F8F5] text-xs font-medium leading-relaxed"
                />
              </div>

              {/* Misi List with Add/Edit/Delete */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-stone-800">
                    Daftar Butir Misi Koperasi ({draft.about.missions?.length || 0})
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenAddMission}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Misi</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(draft.about.missions || []).map((m, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-white border border-stone-300">
                            {m.num}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                            {m.tag}
                          </span>
                        </div>
                        <h4 className="font-bold text-xs text-stone-900">{m.title}</h4>
                        <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">{m.desc}</p>
                      </div>
                      <div className="flex justify-end gap-1 pt-2 mt-2 border-t border-stone-200/60">
                        <button
                          type="button"
                          onClick={() => handleOpenEditMission(m, idx)}
                          className="p-1 rounded text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMission(idx)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: STRUKTUR PENGURUS */}
        {/* ============================================================ */}
        {activeTab === 'officers' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-700" />
                  <span>Manajemen Struktur Pengurus & Dewan Pengawas</span>
                </h2>
                <p className="text-xs text-[#526158] mt-0.5">
                  Kelola nama pejabat, foto avatar, jabatan resmi, nomor SK, dan peran yang ditampilkan pada section struktur organisasi.
                </p>
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={handleOpenAddOfficer}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Pengurus Baru</span>
                </button>
              )}
            </div>

            {/* Officers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(draft.officers || []).map((officer) => (
                <div
                  key={officer.id}
                  className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={officer.avatarUrl}
                      alt={officer.fullName}
                      className="w-16 h-16 rounded-xl object-cover border border-stone-300 shadow-2xs shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {officer.roleTag}
                        </span>
                        <span className="text-[10px] text-stone-500 font-mono">
                          {officer.termStartYear} – {officer.termEndYear}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-sm text-stone-900 leading-snug">
                        {officer.fullName}
                      </h4>
                      <div className="text-xs font-bold text-emerald-800 mb-1">
                        {officer.positionTitle}
                      </div>
                      <p className="text-stone-600 text-xs line-clamp-2 leading-relaxed">
                        {officer.duty}
                      </p>
                      <div className="text-[10px] font-mono text-stone-400 mt-1">
                        Legalitas: {officer.skNumber}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 mt-3 border-t border-stone-200/80">
                    <button
                      type="button"
                      onClick={() => handleOpenEditOfficer(officer)}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                      title="Edit Pengurus"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOfficer(officer.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                      title="Hapus Pengurus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: SECTION LAYANAN */}
        {/* ============================================================ */}
        {activeTab === 'services' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-purple-700" />
                  <span>Manajemen Section Layanan & Unit Usaha Koperasi</span>
                </h2>
                <p className="text-xs text-[#526158] mt-0.5">
                  Kelola pilar layanan simpan pinjam, niaga sembako, pelatihan purna PMI, dan advokasi yang tampil di beranda.
                </p>
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={handleOpenAddService}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Layanan Baru</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...(draft.services || [])]
                .sort((a, b) => {
                  const numA = parseInt(a.code || '0', 10)
                  const numB = parseInt(b.code || '0', 10)
                  if (!isNaN(numA) && !isNaN(numB)) return numA - numB
                  return (a.code || '').localeCompare(b.code || '', undefined, { numeric: true })
                })
                .map((srv) => (
                <div
                  key={srv.id || srv.code}
                  className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold bg-white px-2 py-0.5 rounded border border-stone-300">
                        {srv.code}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {srv.tag}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-stone-900 mb-1.5">
                      {srv.title}
                    </h4>
                    <p className="text-stone-600 text-xs leading-relaxed mb-3 line-clamp-3">
                      {srv.desc}
                    </p>

                    <div className="space-y-1 mb-3 pt-2 border-t border-stone-200/60">
                      {srv.points.slice(0, 3).map((pt, pIdx) => (
                        <div key={pIdx} className="text-[11px] text-stone-500 flex items-start gap-1.5">
                          <span className="text-emerald-700 font-bold">✓</span>
                          <span className="truncate">{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-200">
                    <span className="text-[10px] font-bold text-stone-400 truncate max-w-[140px]">
                      {srv.footerNote}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditService(srv)}
                        className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(srv.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 6: GALERI DOKUMENTASI (UNIVERSAL) */}
        {/* ============================================================ */}
        {activeTab === 'gallery' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-5">
              <div>
                <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                  <Images className="w-5 h-5 text-rose-600" />
                  <span>Manajemen Galeri Aktivitas Koperasi</span>
                </h2>
                <p className="text-xs text-[#526158] mt-0.5">
                  Kelola foto dokumentasi kegiatan musyawarah RAT, pelatihan, dan advokasi yang tampil di carousel polaroid dan arsip foto.
                </p>
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={handleOpenAddGallery}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Dokumentasi Baru</span>
                </button>
              )}
            </div>

            {/* List of Gallery Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(draft.gallery || []).map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-white border border-[#DCE3DE] shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-stone-100 mb-3 border border-stone-200">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {item.isFeatured && (
                        <div className="absolute top-2 right-2">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500 text-stone-950 shadow-xs">
                            Unggulan
                          </span>
                        </div>
                      )}
                    </div>

                    <h3 className="font-extrabold text-sm text-[#17211C] line-clamp-2 mb-1 group-hover:text-emerald-800 transition-colors">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2 text-[11px] text-[#7A857F] mb-1 font-medium">
                      <span>🗓️ {item.date}</span>
                      <span>•</span>
                      <span className="truncate">📍 {item.location || 'Indramayu'}</span>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-stone-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleToggleGalleryFeatured(item.id)}
                      className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                        item.isFeatured
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'text-stone-500 hover:bg-stone-50 border-stone-200'
                      }`}
                    >
                      {item.isFeatured ? '★ Unggulan' : '☆ Tandai Unggulan'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditGallery(item)}
                        className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                        title="Edit Dokumentasi"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGallery(item.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Hapus Dokumentasi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 7: INFORMASI KONTAK */}
        {/* ============================================================ */}
        {activeTab === 'contact' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                <Phone className="w-5 h-5 text-emerald-700" />
                <span>Kontak Resmi, WhatsApp, Jam Kerja & Alamat Kantor</span>
              </h2>
              <p className="text-xs text-[#526158]">Saluran komunikasi resmi sekretariat koperasi yang tampil di footer & kontak section.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#17211C] mb-1">Alamat Kantor Lengkap</label>
                <textarea
                  rows={2}
                  value={draft.contact.address}
                  onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, address: e.target.value } })}
                  className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Nomor Telepon / Hotline</label>
                  <input
                    type="text"
                    value={draft.contact.phone}
                    onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, phone: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Nomor WhatsApp Resmi</label>
                  <input
                    type="text"
                    value={draft.contact.whatsapp || draft.contact.phone}
                    onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, whatsapp: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Alamat Email Resmi</label>
                  <input
                    type="email"
                    value={draft.contact.email}
                    onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, email: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Jam Operasional Layanan</label>
                  <input
                    type="text"
                    value={draft.contact.operatingHours}
                    onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, operatingHours: e.target.value } })}
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#17211C] mb-1">Tautan Google Maps / Koordinat</label>
                  <input
                    type="url"
                    value={draft.contact.googleMapsUrl || ''}
                    onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, googleMapsUrl: e.target.value } })}
                    placeholder="https://maps.google.com/..."
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 8: FAQS */}
        {/* ============================================================ */}
        {activeTab === 'faqs' && (
          <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-stone-600" />
                  <span>Pertanyaan yang Sering Diajukan (FAQ)</span>
                </h2>
                <p className="text-xs text-[#526158]">Daftar tanya jawab umum untuk membantu calon anggota memahami koperasi.</p>
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={() => setShowAddFaq(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah FAQ Baru</span>
                </button>
              )}
            </div>

            {/* Form Add New FAQ */}
            {showAddFaq && (
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-3 text-xs">
                <div className="font-bold text-emerald-900">Form Tambah FAQ Baru:</div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Pertanyaan:</label>
                  <input
                    type="text"
                    value={newFaqQ}
                    onChange={(e) => setNewFaqQ(e.target.value)}
                    placeholder="Contoh: Berapa minimal setoran simpanan sukarela?"
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-white text-stone-900 focus:outline-none focus:border-[#075D20]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Jawaban Resmi:</label>
                  <textarea
                    rows={2}
                    value={newFaqA}
                    onChange={(e) => setNewFaqA(e.target.value)}
                    placeholder="Tuliskan jawaban lengkap yang informatif..."
                    className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-white text-stone-900 focus:outline-none focus:border-[#075D20] resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddFaq(false)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-stone-600 font-bold hover:bg-stone-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleAddFaq}
                    className="px-4 py-1.5 rounded-xl bg-emerald-700 text-white font-bold hover:bg-emerald-800 cursor-pointer"
                  >
                    Simpan FAQ
                  </button>
                </div>
              </div>
            )}

            {/* List FAQs */}
            <div className="space-y-3">
              {(draft.faqs || []).map((faq, index) => (
                <div key={index} className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-stone-800">Pertanyaan #{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(index)}
                      className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Hapus FAQ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => {
                      const updated = [...draft.faqs]
                      updated[index] = { ...updated[index], question: e.target.value }
                      setDraft({ ...draft, faqs: updated })
                    }}
                    className="w-full p-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => {
                      const updated = [...draft.faqs]
                      updated[index] = { ...updated[index], answer: e.target.value }
                      setDraft({ ...draft, faqs: updated })
                    }}
                    className="w-full p-2 rounded-lg border border-stone-300 bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Save Bar for convenient saving without scrolling all the way back up */}
        {canManage && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 bg-white rounded-2xl border border-[#DCE3DE] shadow-xs">
            <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Pastikan seluruh data dan foto telah sesuai sebelum mempublikasikan ke landing page resmi.</span>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
              {isSaved && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Tersimpan!</span>
                </span>
              )}
              <Button
                variant="primary"
                size="md"
                type="submit"
                disabled={isSaving}
                icon={isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                className={`min-w-[190px] ${isAnyTabModified ? 'ring-2 ring-emerald-500/40 shadow-sm' : ''}`}
              >
                {isSaving
                  ? 'Menyimpan ke Web...'
                  : isAnyTabModified
                  ? `Simpan Semua Perubahan (${totalModified})`
                  : 'Simpan Perubahan Web'}
              </Button>
            </div>
          </div>
        )}

      </form>

      {/* ============================================================ */}
      {/* MODAL 1: ADD / EDIT GALLERY ITEM */}
      {/* ============================================================ */}
      {isGalleryModalOpen && (
        <Modal
          isOpen={isGalleryModalOpen}
          onClose={() => setIsGalleryModalOpen(false)}
          title={editingGalleryId ? 'Edit Dokumentasi Aktivitas' : 'Tambah Dokumentasi Baru'}
        >
          <form onSubmit={handleSaveGalleryModal} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Judul Kegiatan / Musyawarah *
              </label>
              <input
                type="text"
                required
                value={galleryForm.title}
                onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                placeholder="Contoh: Rapat Anggota Tahunan (RAT) Tahun Buku 2024"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Tanggal Kegiatan *
                </label>
                <input
                  type="text"
                  required
                  value={galleryForm.date}
                  onChange={(e) => setGalleryForm({ ...galleryForm, date: e.target.value })}
                  placeholder="Contoh: 15 Februari 2024"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Lokasi Kegiatan
                </label>
                <input
                  type="text"
                  value={galleryForm.location || ''}
                  onChange={(e) => setGalleryForm({ ...galleryForm, location: e.target.value })}
                  placeholder="Contoh: Balai Desa Juntinyuat"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <CmsImageUploader
              label="Foto Dokumentasi Aktivitas *"
              description="Unggah foto kegiatan atau masukkan tautan URL foto beresolusi tinggi"
              value={galleryForm.imageUrl}
              onChange={(val) => setGalleryForm({ ...galleryForm, imageUrl: val })}
              placeholder="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80"
              recommendation="Rekomendasi: Format lanskap 16:9 untuk galeri grid yang konsisten dan memukau."
              previewAspect="wide"
            />

            <label className="flex items-center gap-2 cursor-pointer text-xs text-stone-700 font-medium pt-1">
              <input
                type="checkbox"
                checked={galleryForm.isFeatured || false}
                onChange={(e) => setGalleryForm({ ...galleryForm, isFeatured: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-stone-300"
              />
              Tandai sebagai "Kegiatan Unggulan" di galeri
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                disabled={isModalSaving}
                onClick={() => setIsGalleryModalOpen(false)}
                className="h-10 px-4 active:scale-[0.98]"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={isModalSaving}
                className="h-10 px-6 active:scale-[0.98] flex items-center gap-2"
              >
                {isModalSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isModalSaving
                    ? 'Menyimpan...'
                    : editingGalleryId
                    ? 'Perbarui Foto'
                    : 'Tambahkan ke Galeri'}
                </span>
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: ADD / EDIT OFFICER */}
      {/* ============================================================ */}
      {isOfficerModalOpen && (
        <Modal
          isOpen={isOfficerModalOpen}
          onClose={() => setIsOfficerModalOpen(false)}
          title={editingOfficerId ? 'Edit Data Pengurus' : 'Tambah Pengurus Baru'}
        >
          <form onSubmit={handleSaveOfficerModal} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nama Lengkap & Gelar *
              </label>
              <input
                type="text"
                required
                value={officerForm.fullName}
                onChange={(e) => setOfficerForm({ ...officerForm, fullName: e.target.value })}
                placeholder="Contoh: Drs. H. Bambang Soedirman, M.M."
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Jabatan Organisasi *
                </label>
                <input
                  type="text"
                  required
                  value={officerForm.positionTitle}
                  onChange={(e) => setOfficerForm({ ...officerForm, positionTitle: e.target.value })}
                  placeholder="Contoh: Ketua Pengurus"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Kategori Tingkat / Role *
                </label>
                <select
                  value={officerForm.role}
                  onChange={(e) => {
                    const r = e.target.value as any
                    let tag = 'Pengurus Operasional'
                    let badge = 'bg-stone-50 text-stone-800 border-stone-300'
                    if (r === 'ketua') {
                      tag = 'Pimpinan Eksekutif Tertinggi'
                      badge = 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    } else if (r === 'pengawas') {
                      tag = 'Pengawas Independen'
                      badge = 'bg-purple-50 text-purple-800 border-purple-300'
                    } else if (r === 'sekretaris') {
                      tag = 'Administrasi & Keanggotaan'
                      badge = 'bg-blue-50 text-blue-800 border-blue-300'
                    } else if (r === 'bendahara') {
                      tag = 'Pengelola Arus Kas & Bank'
                      badge = 'bg-amber-50 text-amber-800 border-amber-300'
                    }
                    setOfficerForm({
                      ...officerForm,
                      role: r,
                      roleTag: tag,
                      badgeColor: badge,
                    })
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="ketua">Ketua Pengurus</option>
                  <option value="pengawas">Ketua Badan Pengawas</option>
                  <option value="sekretaris">Sekretaris Umum</option>
                  <option value="bendahara">Bendahara Kas</option>
                  <option value="pengurus">Pengurus / Seksi Usaha Lainnya</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomor SK Legalitas
                </label>
                <input
                  type="text"
                  value={officerForm.skNumber}
                  onChange={(e) => setOfficerForm({ ...officerForm, skNumber: e.target.value })}
                  placeholder="SK-01/KOP-PMI/V/2023"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Mulai Periode</label>
                  <input
                    type="number"
                    value={officerForm.termStartYear}
                    onChange={(e) => setOfficerForm({ ...officerForm, termStartYear: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Akhir Periode</label>
                  <input
                    type="number"
                    value={officerForm.termEndYear}
                    onChange={(e) => setOfficerForm({ ...officerForm, termEndYear: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <CmsImageUploader
              label="Foto Profil Avatar Pengurus *"
              description="Unggah foto formal pengurus atau masukkan URL foto resolusi persegi"
              value={officerForm.avatarUrl}
              onChange={(val) => setOfficerForm({ ...officerForm, avatarUrl: val })}
              placeholder="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face"
              recommendation="Rekomendasi: Foto formal setengah badan rasio persegi 1:1."
              previewAspect="square"
            />

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Tugas Pokok & Tanggung Jawab *
              </label>
              <textarea
                rows={2}
                required
                value={officerForm.duty}
                onChange={(e) => setOfficerForm({ ...officerForm, duty: e.target.value })}
                placeholder="Jelaskan peran kepengurusan dan wewenang..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                disabled={isModalSaving}
                onClick={() => setIsOfficerModalOpen(false)}
                className="h-10 px-4"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={isModalSaving}
                className="h-10 px-6 flex items-center gap-2"
              >
                {isModalSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isModalSaving ? 'Menyimpan...' : 'Simpan Data Pengurus'}</span>
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: ADD / EDIT SERVICE */}
      {/* ============================================================ */}
      {isServiceModalOpen && (
        <Modal
          isOpen={isServiceModalOpen}
          onClose={() => setIsServiceModalOpen(false)}
          title={editingServiceId ? 'Edit Layanan Koperasi' : 'Tambah Layanan Baru'}
        >
          <form onSubmit={handleSaveServiceModal} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Kode (01, 02)</label>
                <input
                  type="text"
                  required
                  value={serviceForm.code}
                  onChange={(e) => setServiceForm({ ...serviceForm, code: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1">Tag Kategori Badge</label>
                <input
                  type="text"
                  required
                  value={serviceForm.tag}
                  onChange={(e) => setServiceForm({ ...serviceForm, tag: e.target.value })}
                  placeholder="Contoh: Pembiayaan Adil"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Judul Layanan *</label>
              <input
                type="text"
                required
                value={serviceForm.title}
                onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                placeholder="Contoh: Simpan Pinjam Anggota"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Deskripsi Layanan *</label>
              <textarea
                rows={2}
                required
                value={serviceForm.desc}
                onChange={(e) => setServiceForm({ ...serviceForm, desc: e.target.value })}
                placeholder="Tuliskan uraian ringkas manfaat layanan..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Poin-Poin Keunggulan / Fitur:
              </label>
              <div className="space-y-1.5 mb-2">
                {serviceForm.points.map((pt, pIdx) => (
                  <div key={pIdx} className="flex items-center gap-2 bg-stone-50 p-2 rounded-lg border border-stone-200 text-xs">
                    <span className="text-emerald-700 font-bold">✓</span>
                    <span className="flex-1">{pt}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePointFromService(pIdx)}
                      className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newServicePoint}
                  onChange={(e) => setNewServicePoint(e.target.value)}
                  placeholder="Tambah butir keunggulan baru..."
                  className="flex-1 h-9 px-3 rounded-lg border border-stone-300 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddPointToService}
                  className="px-3 h-9 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                >
                  + Tambah Poin
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Catatan Footer Kartu</label>
              <input
                type="text"
                value={serviceForm.footerNote}
                onChange={(e) => setServiceForm({ ...serviceForm, footerNote: e.target.value })}
                placeholder="Contoh: Tersedia bagi Anggota Aktif Koperasi"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                disabled={isModalSaving}
                onClick={() => setIsServiceModalOpen(false)}
                className="h-10 px-4"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={isModalSaving}
                className="h-10 px-6 flex items-center gap-2"
              >
                {isModalSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isModalSaving ? 'Menyimpan...' : 'Simpan Layanan'}</span>
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: ADD / EDIT MISSION */}
      {/* ============================================================ */}
      {isMissionModalOpen && (
        <Modal
          isOpen={isMissionModalOpen}
          onClose={() => setIsMissionModalOpen(false)}
          title={editingMissionIdx !== null ? 'Edit Butir Misi' : 'Tambah Misi Baru'}
        >
          <form onSubmit={handleSaveMissionModal} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Nomor (01, 02)</label>
                <input
                  type="text"
                  required
                  value={missionForm.num}
                  onChange={(e) => setMissionForm({ ...missionForm, num: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1">Tag Kategori</label>
                <input
                  type="text"
                  required
                  value={missionForm.tag}
                  onChange={(e) => setMissionForm({ ...missionForm, tag: e.target.value })}
                  placeholder="Contoh: Tata Kelola Amanah"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Judul Misi *</label>
              <input
                type="text"
                required
                value={missionForm.title}
                onChange={(e) => setMissionForm({ ...missionForm, title: e.target.value })}
                placeholder="Contoh: Profesionalisme Pengelola"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Uraian Butir Misi *</label>
              <textarea
                rows={3}
                required
                value={missionForm.desc}
                onChange={(e) => setMissionForm({ ...missionForm, desc: e.target.value })}
                placeholder="Tuliskan tujuan dan pelaksanaan komitmen misi..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs leading-relaxed"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                disabled={isModalSaving}
                onClick={() => setIsMissionModalOpen(false)}
                className="h-10 px-4"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={isModalSaving}
                className="h-10 px-6 flex items-center gap-2"
              >
                {isModalSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isModalSaving ? 'Menyimpan...' : 'Simpan Butir Misi'}</span>
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* 5. Modal Konfirmasi Hapus Item CMS (Pengurus, Layanan, Galeri, Misi) */}
      {deleteTarget && (
        <Modal
          isOpen={Boolean(deleteTarget)}
          onClose={() => {
            if (!isDeleting) setDeleteTarget(null)
          }}
          title={`Konfirmasi Hapus ${
            deleteTarget.type === 'officer'
              ? 'Pengurus'
              : deleteTarget.type === 'service'
              ? 'Layanan'
              : deleteTarget.type === 'gallery'
              ? 'Dokumentasi Galeri'
              : 'Butir Misi'
          }`}
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center shrink-0 text-rose-600 mt-0.5">
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-rose-950">
                  Apakah Anda yakin ingin menghapus item ini?
                </p>
                <p className="mt-1 text-rose-800 leading-relaxed">
                  Data yang dihapus akan langsung dihilangkan dari antarmuka halaman publik dan diperbarui pada database.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
              <div className="text-xs font-bold text-stone-900">{deleteTarget.title}</div>
              {deleteTarget.subtitle && (
                <div className="text-[11px] text-stone-500 mt-0.5">{deleteTarget.subtitle}</div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-100 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDeleteAction}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isDeleting ? 'Menghapus...' : 'Ya, Hapus Sekarang'}</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  )
}
