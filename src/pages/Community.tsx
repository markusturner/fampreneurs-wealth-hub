import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/integrations/supabase/client'
import localforage from 'localforage'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { NavHeader } from '@/components/dashboard/nav-header'
import { useToast } from '@/hooks/use-toast'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Wallet, 
  BarChart3,
  Building2,
  Shield,
  Target,
  AlertTriangle,
  
  CreditCard,
  Home,
  Briefcase,
  Bitcoin,
  FileText,
  Users,
  Lock,
  ArrowLeft,
  Upload,
  Download,
  Hash,
  MapPin,
  Phone,
  Video,
  Heart,
  Scroll,
  Landmark,
  Crown,
  Eye,
  X,
  LifeBuoy,
  Building,
  Globe,
  ArrowUpRight,
  ExternalLink,
  Star,
  Sparkles,
  Clock,
  Calendar,
  MessageSquare,
  GraduationCap,
  Award,
  CheckCircle2,
  Mail,
  Linkedin,
  Search,
  Send,
  ArrowRight,
  UserCheck,
  Check,
  Wand2 as PencilIcon
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { InvestmentChart } from '@/components/dashboard/investment-chart'
import { AssetAllocation } from '@/components/dashboard/asset-allocation'
import { AccountIntegration } from '@/components/dashboard/account-integration'
import { TransactionMonitoring } from '@/components/dashboard/transaction-monitoring'
import { Banking } from '@/components/banking/Banking'
import { FinancialReports } from '@/components/dashboard/financial-reports'
import { FamilyMemberManagement } from '@/components/dashboard/family-member-management'
import { useDfoDemo, setDfoDemo, DEMO_OFFICE_MEMBERS, DEMO_FAMILY_MEMBERS } from '@/lib/dfo-demo'
import { useIsAdminOrOwner } from '@/hooks/useIsAdminOrOwner'
import { OfficeProvider, useOptionalOffice, useOffice } from '@/components/family-office/OfficeContext'
import { OfficeReports } from '@/components/family-office/OfficeReports'
import { OfficeTaxes } from '@/components/family-office/OfficeTaxes'
import { OfficeActions } from '@/components/family-office/OfficeActions'
import { FamilyToggleBar } from '@/components/layout/FamilyToggleBar'
import { officeActions, inBooks } from '@/lib/family-office'
import { OfficeGiving } from '@/components/family-office/OfficeGiving'
import { OfficeRules } from '@/components/family-office/OfficeRules'
import { OfficeAccess } from '@/components/family-office/OfficeAccess'
import { isMarkusMemberProgram } from '@/lib/markus-member'
import { communityAccess } from '@/lib/software-navigation'


interface Investment {
  id: string
  user_id: string
  platform_id: string
  total_value: number
  cash_balance: number | null
  day_change: number | null
  day_change_percent: number | null
  positions: any
  last_updated: string | null
  created_at: string
  updated_at: string
}

interface AssetAllocationData {
  name: string
  value: number
  color: string
}

interface CommunityProps {
  showDemoToggle?: boolean
  view?: string
  onViewChange?: (view: string) => void
  bankTab?: string
  bankSection?: string
}

// The Markus AI chat now lives in the community's Markus AI category.
function markusChatHref(programName?: string | null, generator?: string) {
  const base = isMarkusMemberProgram(programName)
    ? '/workspace-community?program=markusai'
    : communityAccess(programName).primaryHref
  return `${base}${base.includes('?') ? '&' : '?'}category=coach${generator ? `&officeGenerator=${generator}` : ''}`
}

export default function Community(props: CommunityProps) {
  const office = useOptionalOffice()
  const navigate = useNavigate()
  const [view, setView] = useState('banking')
  const [bankTab, setBankTab] = useState('accounts')
  const [bankSection, setBankSection] = useState('Bank & cards')
  if (office) return <CommunityContent {...props} />
  return <OfficeProvider open={(target, tab, section) => {
    if (target === 'courses') { navigate('/courses'); return }
    setView(target)
    if (tab) setBankTab(tab)
    if (section) setBankSection(section)
  }}><div className="md:hidden"><FamilyToggleBar /></div><CommunityContent {...props} view={view} onViewChange={setView} bankTab={bankTab} bankSection={bankSection} /></OfficeProvider>
}

function CommunityContent({ showDemoToggle = true, view = 'banking', onViewChange, bankTab = 'accounts', bankSection = 'Bank & cards' }: CommunityProps) {
  const office = useOffice()
  const { user, profile } = useAuth()
  const { isAdminOrOwner: canDemo } = useIsAdminOrOwner()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [investments, setInvestments] = useState<Investment[]>([])
  const [loading, setLoading] = useState(true)
  const [familyOfficeMembers, setFamilyOfficeMembers] = useState<any[]>([])
  const [loadingMembers, setLoadingMembers] = useState(true)
  const demoMode = useDfoDemo()

  useEffect(() => {
    fetchInvestments()
    fetchFamilyOfficeMembers()
  }, [])

  const fetchFamilyOfficeMembers = async () => {
    if (!user?.id) {
      setLoadingMembers(false)
      return
    }
    
    try {
      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .eq('added_by', user.id)
        .in('status', ['active', 'invited'])
        .not('office_role', 'is', null)
        .order('created_at', { ascending: false })

      if (error) throw error
      setFamilyOfficeMembers(data || [])
    } catch (error) {
      console.error('Error fetching family office members:', error)
    } finally {
      setLoadingMembers(false)
    }
  }

  const fetchInvestments = async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    
    try {
      const { data, error } = await supabase
        .from('investment_portfolios')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setInvestments(data || [])
    } catch (error) {
      console.error('Error fetching investments:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`
  }

  const getTotalPortfolioValue = () => {
    return investments.reduce((sum, inv) => sum + inv.total_value, 0)
  }

  const getTotalDayChange = () => {
    return investments.reduce((sum, inv) => sum + (inv.day_change || 0), 0)
  }

  const getTotalCashBalance = () => {
    return investments.reduce((sum, inv) => sum + (inv.cash_balance || 0), 0)
  }

  // Get user-specific accounts balance from localStorage and connected accounts
  const getConnectedAccounts = () => {
    if (!user) return []
    
    const userKey = `connectedAccounts_${user.id}`
    const deletedKey = `deletedAccounts_${user.id}`
    
    const deletedAccounts = JSON.parse(localStorage.getItem(deletedKey) || '[]')
    const savedAccounts = JSON.parse(localStorage.getItem(userKey) || '[]')
    return savedAccounts.filter((account: any) => !deletedAccounts.includes(account.id))
  }

  const connectedAccounts = getConnectedAccounts()

  const getAccountsBalance = () => {
    return connectedAccounts.reduce((sum: number, account: any) => sum + (account.balance || 0), 0)
  }

  // Get active accounts count for current user
  const getActiveAccountsCount = () => {
    if (!user) return 0
    
    const userKey = `connectedAccounts_${user.id}`
    const deletedKey = `deletedAccounts_${user.id}`
    
    const deletedAccounts = JSON.parse(localStorage.getItem(deletedKey) || '[]')
    const savedAccounts = JSON.parse(localStorage.getItem(userKey) || '[]')
    return savedAccounts.filter((account: any) => !deletedAccounts.includes(account.id) && account.status === 'connected').length
  }

  // Generate asset allocation based on account types from accounts section
  const generateAssetAllocation = () => {
    const mockAccountTypes = [
      { name: 'Brokerage', value: 62, color: '#3b82f6' },
      { name: 'Bank', value: 18, color: '#10b981' },
      { name: 'Crypto', value: 14, color: '#f59e0b' },
      { name: 'Business', value: 6, color: '#8b5cf6' }
    ]
    return mockAccountTypes
  }

  const assetAllocationData: AssetAllocationData[] = generateAssetAllocation()

  // Generate AI insights based on portfolio performance
  const generateAIInsights = () => {
    const totalValue = getTotalPortfolioValue()
    const dayChange = getTotalDayChange()
    const insights = []

    // Performance-based insights
    if (dayChange < -10000) {
      insights.push({
        type: 'alert',
        message: `Portfolio declined by ${formatCurrency(Math.abs(dayChange))} today. Consider reviewing your risk tolerance and rebalancing.`,
        priority: 'high'
      })
    } else if (dayChange > 20000) {
      insights.push({
        type: 'opportunity',
        message: `Strong portfolio performance today (+${formatCurrency(dayChange)}). Consider taking profits on overperforming positions.`,
        priority: 'medium'
      })
    }

    // Portfolio size insights
    if (totalValue > 10000000) {
      insights.push({
        type: 'tip',
        message: 'With your portfolio size, consider diversifying into alternative investments like real estate or private equity.',
        priority: 'medium'
      })
    }

    // Cash allocation insight
    const cashBalance = getTotalCashBalance()
    const cashPercentage = totalValue > 0 ? (cashBalance / totalValue) * 100 : 0
    if (cashPercentage > 10) {
      insights.push({
        type: 'opportunity',
        message: `You have ${cashPercentage.toFixed(1)}% in cash. Consider investing excess cash for better returns.`,
        priority: 'medium'
      })
    }

    // Default insights if none generated
    if (insights.length === 0) {
      insights.push(
        {
          type: 'tip',
          message: 'Your portfolio is well-balanced. Consider regular rebalancing to maintain target allocations.',
          priority: 'low'
        },
        {
          type: 'opportunity',
          message: 'Tax-loss harvesting opportunities may be available in your taxable accounts.',
          priority: 'low'
        }
      )
    }

    return insights
  }

  const aiInsights = generateAIInsights()

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 space-y-6 max-w-7xl">
        {showDemoToggle && canDemo && (
          <div className="flex items-center justify-end gap-2">
            <span className="text-xs font-medium text-muted-foreground">View:</span>
            <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setDfoDemo(false)}
                className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${!demoMode ? 'bg-[#290a52] text-white' : 'text-muted-foreground'}`}
              >
                Live
              </button>
              <button
                type="button"
                onClick={() => setDfoDemo(true)}
                className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${demoMode ? 'bg-[#ffb500] text-[#290a52]' : 'text-muted-foreground'}`}
              >
                Demo
              </button>
            </div>
            {demoMode && (
              <Badge variant="outline" className="text-[10px] border-[#ffb500] text-[#290a52]">Sample data - nothing is saved</Badge>
            )}
          </div>
        )}
        <Tabs value={view} onValueChange={onViewChange} className="space-y-6 animate-fade-in">
          {/* Responsive Tab Navigation */}
          <div className="w-full">
            <TabsList className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 w-full h-auto gap-1">
              <TabsTrigger value="actions">Actions ({officeActions(inBooks(office.store.accounts, office.books), inBooks(office.store.transactions, office.books), office.store.records).filter(a => !office.store.records.find(r => r.kind === 'office-actions')?.data.done?.[a.id]).length})</TabsTrigger>
              <TabsTrigger value="banking">
                <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>Banking</span>
              </TabsTrigger>
              <TabsTrigger value="reports">
                <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>Reports</span>
              </TabsTrigger>
              {office.books !== 'Personal' && <TabsTrigger value="taxes">Taxes</TabsTrigger>}
              <TabsTrigger value="giving">Giving & budget</TabsTrigger>
              <TabsTrigger value="rules">Rules & activity</TabsTrigger>
              <TabsTrigger value="documents">
                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="whitespace-normal">Trust administration</span>
              </TabsTrigger>
            </TabsList>
          </div>


          <TabsContent value="banking" className="space-y-4 sm:space-y-6 animate-fade-in">
            <Banking store={office.store} initialTab={bankTab} initialSection={bankSection} books={office.books === 'All' ? 'All books' : office.books} money={office.money} />
          </TabsContent>

          <TabsContent value="reports" className="space-y-4 sm:space-y-6 animate-fade-in">
            <OfficeReports />
          </TabsContent>
          {office.books !== 'Personal' && <TabsContent value="taxes"><OfficeTaxes /></TabsContent>}
          <TabsContent value="actions"><OfficeActions /></TabsContent>
          <TabsContent value="giving"><OfficeGiving /></TabsContent>
          <TabsContent value="rules"><OfficeRules /></TabsContent>

          <TabsContent value="documents" className="space-y-6 animate-fade-in">
            <Tabs value={bankTab === 'access' ? 'access' : 'family-documents'} onValueChange={tab => office.open('documents', tab)}><TabsList className="grid grid-cols-2 w-full max-w-md"><TabsTrigger value="family-documents">Family documents</TabsTrigger><TabsTrigger value="access">Access & advisors</TabsTrigger></TabsList><TabsContent value="family-documents"><DocumentsContent /></TabsContent><TabsContent value="access"><OfficeAccess /></TabsContent></Tabs>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Mobile Bottom Navigation Spacing */}
      <div className="pb-20" />
    </div>
  )
}

// Documents content component (moved from Documents page)
function DocumentsContent() {
  const { profile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { store } = useOffice()
  const settings = store.records.find(r => r.kind === 'office-document-settings')
  const [textValues, setTextValues] = useState<Record<string, string>>({})
  useEffect(() => { setTextValues(settings?.data.values || {}) }, [settings?.id, settings?.version])
  const [uploadingDocument, setUploadingDocument] = useState<string | null>(null)
  const [uploadedDocuments, setUploadedDocuments] = useState<{[key: string]: {storageKey: string, name: string, type: string}}>(() => {
    // Load lightweight metadata index from localStorage
    const saved = localStorage.getItem('uploadedDocuments')
    if (!saved) return {}
    try {
      const parsed = JSON.parse(saved)
      const normalized: {[key: string]: {storageKey: string, name: string, type: string}} = {}
      Object.keys(parsed).forEach((k) => {
        const v = parsed[k]
        normalized[k === "Will" ? "Pour Over Will" : k] = {
          storageKey: v.storageKey || '',
          name: v.name,
          type: v.type,
        }
      })
      return normalized
    } catch {
      return {}
    }
  })
  const [previewDocument, setPreviewDocument] = useState<{name: string, url: string, type: string} | null>(null)

  const handleUpload = (documentName: string) => {
    if (store.demo) return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.mp4,.mov'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        setUploadingDocument(documentName)
        try {
          const storageKey = `uploadedDocuments/${documentName}`
          // Store the file blob in IndexedDB via localforage (avoids localStorage quota issues)
          await localforage.setItem(storageKey, file)
          const meta = { storageKey, name: file.name, type: file.type || 'application/octet-stream' }
          setUploadedDocuments(prev => {
            const updated = { ...prev, [documentName]: meta }
            try {
              localStorage.setItem('uploadedDocuments', JSON.stringify(updated))
            } catch (err) {
              console.error('Failed to persist metadata to localStorage', err)
              toast({
                title: 'Storage limit reached',
                description: 'Saved file locally but could not persist metadata. You may need to clear space.',
                variant: 'destructive',
              })
            }
            return updated
          })
          const existing = store.records.find(r => r.kind === 'office-document' && r.data.slot === documentName)
          await store.saveRecord('office-document', {slot: documentName, name: file.name, savedOnDevice: true}, existing)
        } catch (err) {
          console.error('Failed to save file', err)
          toast({
            title: 'Upload failed',
            description: 'We could not save this file locally. Try a smaller file or contact support.',
            variant: 'destructive',
          })
        } finally {
          setUploadingDocument(null)
        }
      }
    }
    input.click()
  }

  const handleDownload = async (documentName: string) => {
    if (store.demo) return toast({title: "Sample document", description: "Switch to Live to open your documents."})
    const meta = uploadedDocuments[documentName]
    if (!meta?.storageKey) {
      toast({ title: 'File unavailable', description: 'Please re-upload this document to download it.' })
      return
    }
    const blob = await localforage.getItem<Blob>(meta.storageKey)
    if (blob) {
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = meta.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 0)
    } else {
      toast({ title: 'File not found', description: 'Please re-upload this document.' })
    }
  }

  const handleReplace = (documentName: string) => {
    handleUpload(documentName) // Reuse upload logic to replace
  }

  const handleDelete = async (documentName: string) => {
    if (store.demo) return
    const meta = uploadedDocuments[documentName]
    if (meta?.storageKey) {
      try {
        // Remove from IndexedDB
        await localforage.removeItem(meta.storageKey)
        // Remove from state and localStorage
        setUploadedDocuments(prev => {
          const updated = { ...prev }
          delete updated[documentName]
          try {
            localStorage.setItem('uploadedDocuments', JSON.stringify(updated))
          } catch (err) {
            console.error('Failed to update localStorage after delete', err)
          }
          return updated
        })
        toast({
          title: 'Document deleted',
          description: 'The document has been successfully removed.',
        })
      } catch (err) {
        console.error('Failed to delete file', err)
        toast({
          title: 'Delete failed',
          description: 'Could not delete the document. Please try again.',
          variant: 'destructive',
        })
      }
    }
  }

  const handlePreview = async (documentName: string) => {
    if (store.demo) return toast({title: "Sample document", description: "Switch to Live to open your documents."})
    const meta = uploadedDocuments[documentName]
    if (!meta?.storageKey) {
      toast({ title: 'Preview unavailable', description: 'Please re-upload this document to preview it.' })
      return
    }
    const blob = await localforage.getItem<Blob>(meta.storageKey)
    if (blob) {
      const url = URL.createObjectURL(blob)
      setPreviewDocument({ name: documentName, url, type: meta.type })
    } else {
      toast({ title: 'File not found', description: 'Please re-upload this document.' })
    }
  }

  const documentCategories = [
    {
      title: "Trust Documents",
      icon: Landmark,
      documents: [
        { name: "Family Trust Document", icon: FileText, type: "file" },
        { name: "Business Trust Document", icon: Building2, type: "file" },
        { name: "Tax-Exempt Trust Document", icon: Shield, type: "file" }
      ]
    },
    {
      title: "Business Documents",
      icon: Building2,
      documents: ['Holding company', 'Real estate holding company', 'Management company', 'Operating company'].flatMap(company => [
        { name: `${company} Articles`, icon: FileText, type: 'file' },
        { name: `${company} Operating agreement`, icon: FileText, type: 'file' },
        { name: `${company} EIN letter`, icon: Hash, type: 'file' }
      ])
    },
    {
      title: "Certificates & Legal",
      icon: Shield,
      documents: [
        { name: "Power of Attorney Document", icon: FileText, type: "file" },
        { name: "Trademark Certificate", icon: Crown, type: "file" },
        { name: "Pour Over Will", icon: FileText, type: "file" },
        { name: "Healthcare Directive", icon: Heart, type: "file" },
        { name: "Healthcare Directive HIPAA Release", icon: Shield, type: "file" },
        { name: "Deeds", icon: FileText, type: "file" }
      ]
    },
    {
      title: "EIN Numbers",
      icon: Hash,
      documents: [
        { name: "Family Trust EIN Number", icon: Hash, type: "text" },
        { name: "Business Trust EIN Number", icon: Hash, type: "text" },
        { name: "Tax-Exempt EIN Number", icon: Hash, type: "text" },
        ...['Holding company', 'Real estate holding company', 'Management company', 'Operating company'].map(company => ({name: `${company} EIN Number`, icon: Hash, type: 'text'}))
      ]
    },
    {
      title: "Addresses",
      icon: MapPin,
      documents: [
        { name: "Family Trust Address", icon: MapPin, type: "text" },
        { name: "Business Trust Address", icon: MapPin, type: "text" },
        { name: "Tax-Exempt Address", icon: MapPin, type: "text" }
      ]
    },
    {
      title: "Phone Numbers",
      icon: Phone,
      documents: [
        { name: "Family Trust Phone Number", icon: Phone, type: "text" },
        { name: "Business Trust Phone Number", icon: Phone, type: "text" },
        { name: "Tax-Exempt Phone Number", icon: Phone, type: "text" }
      ]
    },
    {
      title: "Legacy Documents",
      icon: Heart,
      documents: [
        { name: "Legacy Video", icon: Video, type: "file" },
        { name: "The Life-Legacy Letter", icon: Heart, type: "file" },
        { name: "Sorry I Died On You Letter", icon: Heart, type: "file" },
        { name: "Family Constitution", icon: Scroll, type: "file" },
        { name: "Family Identity Manual", icon: FileText, type: "file" },
        { name: "Family Crest", icon: Crown, type: "file" },
        { name: "Family Corporate Seal", icon: Shield, type: "file" }
      ]
    }
  ]

  const visibleDocuments = store.demo ? Object.fromEntries(store.records.filter(r => r.kind === "office-document").map(r => [r.data.slot, {name:r.data.name,storageKey:"",type:"application/pdf"}])) : uploadedDocuments

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0 max-w-full">
      <div className="animate-fade-in">
        <h3 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">Family Documents</h3>
        <p className="text-muted-foreground text-sm">Uploaded files stay on this device. Typed details save to your account. Uploads do not fill your Family Constitution automatically.</p>
        <div className="flex flex-wrap gap-4 mt-4 text-sm">
          <label className="flex items-center gap-2"><Checkbox checked={!!settings?.data.parentCompany} disabled={store.demo} onCheckedChange={value => void store.saveRecord('office-document-settings', {...settings?.data, parentCompany:value === true}, settings)} />This is my parent company</label>
          <label className="flex items-center gap-2"><Checkbox checked={!!settings?.data.businessTrustHolding} disabled={store.demo} onCheckedChange={value => void store.saveRecord('office-document-settings', {...settings?.data, businessTrustHolding:value === true}, settings)} />My business trust is my holding company</label>
        </div>
      </div>
      
      <div className="grid gap-4 sm:gap-6">
        {documentCategories.map((category, categoryIndex) => {
          const CategoryIcon = category.icon
          const iconColors: Record<string,string> = {"Trust Documents":"text-accent","Business Documents":"text-foreground","Certificates & Legal":"text-success","EIN Numbers":"text-foreground","Addresses":"text-accent","Phone Numbers":"text-destructive","Legacy Documents":"text-secondary"}
          const iconColor = iconColors[category.title] || 'text-foreground'
          
          return (
            <Card key={category.title} className="min-w-0 animate-fade-in border-2 hover:border-primary/20 transition-all duration-300">
              <CardHeader className="pb-3 sm:pb-4 md:pb-6">
                <CardTitle className="flex items-center space-x-2 sm:space-x-3 text-base sm:text-lg md:text-xl">
                  <CategoryIcon className={`h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 ${iconColor}`} />
                  <span>{category.title}</span>
                </CardTitle>
                <p className="text-xs text-muted-foreground">{category.documents.filter(d => d.type === 'text' ? !!textValues[d.name] : !!visibleDocuments[d.name]).length} of {category.documents.length} uploaded or filled</p>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-2 min-w-0">
                  {category.documents.map((document) => {
                    const DocumentIcon = document.icon
                    const isUploading = uploadingDocument === document.name
                    const isUploaded = visibleDocuments[document.name]
                    
                    return (
                      <div
                        key={document.name}
                        className={`flex flex-wrap min-w-0 items-center justify-between gap-2 p-3 sm:p-4 md:p-5 rounded-lg sm:rounded-xl border-2 transition-all duration-300 ${
                          isUploaded 
                            ? 'bg-success/5 border-success/30 hover:border-success/50'
                            : 'bg-card hover:bg-accent/30 border-border hover:border-primary/30'
                        }`}
                      >
                        <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4 flex-1 min-w-0">
                          <DocumentIcon className={`h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 flex-shrink-0 ${
                            isUploaded ? 'text-success' : 'text-muted-foreground'
                          }`} />
                          <div className="min-w-0 flex-1">
                            <span className="text-xs sm:text-sm md:text-base font-medium block break-words">
                              {settings?.data.parentCompany && document.name.startsWith('Holding company') ? document.name.replace('Holding company','Parent company') : document.name}
                            </span>
                            {isUploaded && (
                              <span className="text-xs text-success truncate block mt-0.5 sm:mt-1">
                                {visibleDocuments[document.name].name}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                          {!isUploaded && ['Family Crest','Family Identity Manual'].includes(document.name) && <Button variant="secondary" size="sm" disabled={store.demo} onClick={() => navigate(markusChatHref(profile?.program_name, document.name === 'Family Crest' ? 'crest' : 'identity-manual'))}><PencilIcon />Generate</Button>}
                          {document.type === 'text' ? <Input className="w-32 sm:w-48" aria-label={document.name} value={textValues[document.name] || ''} disabled={store.demo} onChange={e => setTextValues(v => ({...v,[document.name]:e.target.value}))} onBlur={() => void store.saveRecord('office-document-settings', {...settings?.data, values:textValues}, settings)} /> : isUploaded ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handlePreview(document.name)}
                                className="h-8 w-8 sm:h-9 sm:w-9 p-0 rounded-lg hover:bg-primary/10"
                                title="Preview"
                              >
                                <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={store.demo}
                                onClick={() => handleReplace(document.name)}
                                className="h-8 w-8 sm:h-9 sm:w-9 p-0 rounded-lg border-2"
                                title="Replace"
                              >
                                <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </Button>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleDownload(document.name)}
                                className="h-8 w-8 sm:h-9 sm:w-9 p-0 rounded-lg"
                                title="Download"
                              >
                                <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={store.demo}
                                onClick={() => handleDelete(document.name)}
                                className="h-8 w-8 sm:h-9 sm:w-9 p-0 rounded-lg"
                                title="Delete"
                              >
                                <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUpload(document.name)}
                              disabled={isUploading || store.demo}
                              className="h-8 px-2.5 sm:h-9 sm:px-4 md:h-10 md:px-6 rounded-lg border-2 hover:border-primary/50 font-medium text-xs sm:text-sm"
                              title="Upload"
                            >
                              {isUploading ? (
                                <div className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              ) : (
                                <>
                                  <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                                  <span className="hidden xs:inline">Upload</span>
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Enhanced Preview Dialog */}
      <Dialog open={!!previewDocument} onOpenChange={(open) => { if (!open) { if (previewDocument?.url?.startsWith('blob:')) { URL.revokeObjectURL(previewDocument.url) } setPreviewDocument(null) } }}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] flex flex-col bg-background border-2 animate-scale-in">
          <DialogHeader className="pb-4 sm:pb-6">
            <DialogTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl font-bold">
              <Eye className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              {previewDocument?.name}
            </DialogTitle>
            <DialogDescription className="text-sm sm:text-base text-muted-foreground">
              Preview of uploaded document: {previewDocument?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-auto min-h-0 bg-muted/20 border-2 rounded-lg p-2 sm:p-4">
            {previewDocument && (
              <div className="w-full h-full">
                {previewDocument.type.startsWith('image/') ? (
                  <img 
                    src={previewDocument.url} 
                    alt={previewDocument.name}
                    className="max-w-full h-auto mx-auto rounded-lg shadow-lg"
                  />
                ) : previewDocument.type.startsWith('video/') ? (
                  <video 
                    src={previewDocument.url} 
                    controls
                    className="max-w-full h-auto mx-auto rounded-lg shadow-lg"
                  />
                ) : previewDocument.type === 'application/pdf' ? (
                  <embed 
                    src={previewDocument.url} 
                    type="application/pdf"
                    className="w-full h-full min-h-[400px] sm:min-h-[600px] rounded-lg"
                  />
                ) : (
                  <div className="text-center py-12 sm:py-20">
                    <FileText className="h-16 w-16 sm:h-20 sm:w-20 mx-auto mb-4 sm:mb-6 text-muted-foreground" />
                    <p className="text-base sm:text-lg text-muted-foreground mb-4 sm:mb-6 px-4">
                      Preview not available for this file type. Use the download button to view the file.
                    </p>
                    <Button 
                      onClick={() => handleDownload(previewDocument.name)}
                      className="px-6 py-2 sm:px-8 sm:py-3 text-sm sm:text-base"
                      size="lg"
                    >
                      <Download className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                      Download File
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}