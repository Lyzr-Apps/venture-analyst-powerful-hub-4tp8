'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent, uploadFiles, AIAgentResponse } from '@/lib/aiAgent'
import { uploadAndTrainDocument } from '@/lib/ragKnowledgeBase'
import { FiUpload, FiSearch, FiCopy, FiCheck, FiX, FiMessageSquare, FiChevronLeft, FiChevronRight, FiFileText, FiSend, FiBook, FiClock, FiAlertCircle, FiTrash2, FiMenu } from 'react-icons/fi'

// ─── Constants ───────────────────────────────────────────────────────────────

const RESEARCH_ORCHESTRATOR_ID = '699ada384dcab70276dd3a57'
const QA_AGENT_ID = '699ada4881cd1b955343e2ff'
const RAG_ID = '699ad9fee12ce1682031411f'

const AGENTS_INFO = [
  { id: RESEARCH_ORCHESTRATOR_ID, name: 'Research Orchestrator', purpose: 'Coordinates research analysis across sub-agents' },
  { id: QA_AGENT_ID, name: 'Q&A Agent', purpose: 'Answers questions using knowledge base context' },
]

// ─── Types ───────────────────────────────────────────────────────────────────

interface InsightItem {
  insight: string
  relevance: string
  explanation: string
}

interface OrchestratorResponse {
  summary?: {
    overview?: string
    methodology?: string
    key_findings?: string[]
    conclusions?: string
    practical_implications?: string
  }
  insights?: {
    market_opportunities?: InsightItem[]
    competitive_signals?: InsightItem[]
    key_data_points?: InsightItem[]
    strategic_takeaways?: InsightItem[]
    risk_factors?: InsightItem[]
  }
  notes?: {
    executive_brief?: string
    actionable_takeaways?: string[]
    structured_outline?: string
    key_quotes_and_data?: string[]
    next_steps?: string[]
  }
}

interface QAResponse {
  answer?: string
  sources?: string[]
  confidence?: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  confidence?: string
}

interface HistoryItem {
  id: string
  title: string
  type: string
  date: string
  summaryPreview: string
  result: OrchestratorResponse
}

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_RESULT: OrchestratorResponse = {
  summary: {
    overview: 'This research paper examines the rapid growth of the electric vehicle (EV) market in Southeast Asia, focusing on adoption patterns, infrastructure development, and regulatory frameworks across key markets including Thailand, Indonesia, and Vietnam.',
    methodology: 'The study employs a mixed-methods approach combining quantitative market analysis from 2020-2024 sales data with qualitative interviews from 45 industry stakeholders across six countries.',
    key_findings: [
      'EV adoption in Southeast Asia grew by 287% year-over-year in 2023, with Thailand leading at 35% market share of new registrations.',
      'Charging infrastructure remains the primary barrier, with only 2.3 public chargers per 100 EVs compared to 8.1 in Europe.',
      'Government incentive programs have been the strongest driver of adoption, with a correlation coefficient of 0.89.',
      'Local manufacturing partnerships between Chinese and domestic automakers are accelerating price competitiveness.',
      'Consumer willingness to pay a premium for EVs has increased by 23% since 2022.',
    ],
    conclusions: 'Southeast Asia is at an inflection point in EV adoption. The combination of falling battery costs, strong government incentives, and growing environmental awareness positions the region for exponential growth. However, success hinges on addressing the charging infrastructure gap and building local supply chains.',
    practical_implications: 'Entrepreneurs should focus on charging infrastructure solutions, particularly in urban commercial zones. Battery-as-a-Service models present the strongest near-term opportunity with projected 40% ROI within 18 months.',
  },
  insights: {
    market_opportunities: [
      { insight: 'Battery swapping stations for two-wheelers', relevance: 'HIGH', explanation: 'Two-wheelers represent 80% of vehicles in Southeast Asia. Battery swapping eliminates range anxiety and reduces upfront costs, with proven models in Taiwan and China ready for adaptation.' },
      { insight: 'EV fleet management for logistics companies', relevance: 'HIGH', explanation: 'Last-mile delivery companies are under pressure to decarbonize. Total cost of ownership for electric delivery vans is already 15% lower than diesel equivalents.' },
      { insight: 'Solar-powered charging hubs in rural areas', relevance: 'MEDIUM', explanation: 'Rural areas lack grid infrastructure but have abundant solar resources. Combined EV charging and community power stations can serve dual purposes.' },
    ],
    competitive_signals: [
      { insight: 'BYD has committed $1.2B to Thai manufacturing', relevance: 'HIGH', explanation: 'This signals confidence in the Thai market and will significantly reduce import costs, making EVs competitive with ICE vehicles by 2025.' },
      { insight: 'Grab is piloting EV ride-hailing in Jakarta', relevance: 'MEDIUM', explanation: 'Platform adoption could accelerate consumer familiarity with EVs and create demand for supporting services.' },
    ],
    key_data_points: [
      { insight: '287% YoY growth in EV sales across ASEAN in 2023', relevance: 'HIGH', explanation: 'This growth rate significantly outpaces global averages and indicates strong underlying demand despite infrastructure limitations.' },
      { insight: 'Average EV price premium has dropped from 45% to 22% since 2021', relevance: 'HIGH', explanation: 'Price parity is approaching faster than predicted, driven by Chinese manufacturing scale and local incentives.' },
      { insight: 'Only 12% of EV buyers cite environmental concerns as primary motivation', relevance: 'MEDIUM', explanation: 'Cost savings and technology appeal drive more purchases than environmental concerns, suggesting marketing should emphasize economics.' },
    ],
    strategic_takeaways: [
      { insight: 'First-mover advantage in charging infrastructure is critical', relevance: 'HIGH', explanation: 'Markets are being defined now. Companies that establish networks in high-traffic locations will benefit from long-term lock-in effects.' },
      { insight: 'B2B-first strategy reduces consumer education burden', relevance: 'MEDIUM', explanation: 'Fleet operators make rational economic decisions. Proving ROI with fleet customers creates reference cases for consumer expansion.' },
    ],
    risk_factors: [
      { insight: 'Grid capacity constraints in peak hours', relevance: 'HIGH', explanation: 'Several major cities already experience brownouts. Rapid EV adoption without grid upgrades could create political backlash against EVs.' },
      { insight: 'Currency volatility affecting import costs', relevance: 'MEDIUM', explanation: 'Most EV components are priced in USD or CNY. Local currency depreciation could erase cost advantages suddenly.' },
      { insight: 'Regulatory uncertainty in emerging markets', relevance: 'LOW', explanation: 'Cambodia and Myanmar lack clear EV policy frameworks, making investment planning difficult despite market potential.' },
    ],
  },
  notes: {
    executive_brief: 'The Southeast Asian EV market presents a compelling near-term opportunity driven by strong government support, rapidly declining costs, and massive existing vehicle fleets ready for electrification. The charging infrastructure gap represents both the largest barrier and the most significant business opportunity. Companies that can solve the infrastructure challenge while maintaining capital efficiency will capture outsized market share in a region projected to become the world\'s third-largest EV market by 2030.',
    actionable_takeaways: [
      'Prioritize Thailand and Indonesia for initial market entry due to mature incentive structures.',
      'Develop partnerships with existing fuel station operators for charging infrastructure deployment.',
      'Target fleet operators for B2B-first go-to-market strategy with clear ROI models.',
      'Secure local manufacturing partnerships to benefit from import duty exemptions.',
      'Build modular, scalable charging solutions that can expand with demand.',
    ],
    structured_outline: 'I. Market Overview\n  A. Current State of EV Adoption\n    1. Regional sales data (2020-2024)\n    2. Country-by-country breakdown\n  B. Key Market Drivers\n    1. Government incentives\n    2. Cost competitiveness trends\n    3. Environmental awareness\n\nII. Infrastructure Analysis\n  A. Charging Network Coverage\n    1. Urban vs rural gaps\n    2. Public vs private charging\n  B. Grid Capacity Assessment\n    1. Current load analysis\n    2. Upgrade requirements\n\nIII. Competitive Landscape\n  A. International Players\n  B. Local Manufacturers\n  C. Supporting Ecosystem\n\nIV. Investment Opportunities\n  A. Infrastructure Plays\n  B. Manufacturing Partnerships\n  C. Service & Software Opportunities\n\nV. Risk Assessment & Mitigation',
    key_quotes_and_data: [
      '"Southeast Asia could leapfrog to electric mobility faster than any other developing region" - BloombergNEF 2024',
      'Thailand EV Incentive Package: Up to 150,000 THB subsidy + reduced excise tax from 8% to 2%',
      'Indonesia nickel reserves (21% of global supply) position it as a key battery supply chain hub',
      'Vietnam VinFast delivered 34,855 EVs in 2023, establishing domestic manufacturing credibility',
      'Total addressable market for EV charging in ASEAN estimated at $15.7B by 2030 (McKinsey)',
    ],
    next_steps: [
      'Conduct on-ground market validation in Bangkok and Jakarta within 60 days.',
      'Identify 3-5 potential local manufacturing or distribution partners.',
      'Develop a detailed financial model for charging infrastructure deployment.',
      'Engage with relevant government agencies about incentive programs.',
      'Prepare a pilot program proposal for fleet operator partnerships.',
    ],
  },
}

const SAMPLE_HISTORY: HistoryItem[] = [
  { id: '1', title: 'EV Market in Southeast Asia.pdf', type: 'Market Research', date: '2025-01-15T10:30:00Z', summaryPreview: 'This research paper examines the rapid growth of the electric vehicle market in Southeast Asia...', result: SAMPLE_RESULT },
  { id: '2', title: 'AI in Healthcare Diagnostics.pdf', type: 'Academic Paper', date: '2025-01-12T14:20:00Z', summaryPreview: 'A comprehensive review of artificial intelligence applications in medical diagnostics...', result: SAMPLE_RESULT },
  { id: '3', title: 'Fintech Disruption Report.docx', type: 'Market Research', date: '2025-01-08T09:15:00Z', summaryPreview: 'Analysis of emerging fintech trends and their impact on traditional banking infrastructure...', result: SAMPLE_RESULT },
]

const SAMPLE_CHAT: ChatMessage[] = [
  { role: 'user', content: 'What are the main barriers to EV adoption in Southeast Asia?' },
  { role: 'assistant', content: 'Based on the research, the primary barriers to EV adoption in Southeast Asia are:\n\n1. **Charging infrastructure gap** - There are only 2.3 public chargers per 100 EVs in the region, compared to 8.1 in Europe. This is the most significant barrier.\n\n2. **Higher upfront costs** - While the premium has decreased from 45% to 22% since 2021, EVs still cost more than equivalent ICE vehicles.\n\n3. **Grid capacity constraints** - Several major cities already experience brownouts, and rapid EV adoption without grid upgrades could worsen this.\n\n4. **Consumer awareness** - Only 12% of EV buyers cite environmental concerns as their primary motivation, suggesting awareness campaigns need to focus on economic benefits.\n\n5. **Regulatory uncertainty** - Countries like Cambodia and Myanmar lack clear EV policy frameworks.', sources: ['EV Market Southeast Asia Report 2024', 'BloombergNEF Analysis'], confidence: 'HIGH' },
  { role: 'user', content: 'What is the total addressable market for charging?' },
  { role: 'assistant', content: 'According to the McKinsey analysis referenced in the research, the **total addressable market for EV charging in ASEAN is estimated at $15.7 billion by 2030**.\n\nThis figure encompasses:\n- Public fast-charging stations along highways\n- Urban destination charging at commercial locations\n- Residential charging solutions\n- Fleet depot charging infrastructure\n\nThe most immediate opportunity lies in urban commercial zones, where demand is concentrated and willingness to pay is highest.', sources: ['McKinsey ASEAN EV Report', 'EV Market Southeast Asia Report 2024'], confidence: 'HIGH' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm leading-relaxed text-foreground/90">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed text-foreground/90">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed text-foreground/90">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part
  )
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function getRelevanceBadgeClasses(relevance: string): string {
  const r = (relevance ?? '').toUpperCase()
  if (r === 'HIGH') return 'bg-accent/20 text-accent border border-accent/30'
  if (r === 'MEDIUM') return 'bg-[hsl(30,50%,40%)]/20 text-[hsl(30,50%,55%)] border border-[hsl(30,50%,40%)]/30'
  return 'bg-muted text-muted-foreground border border-border'
}

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-muted rounded-lg ${className ?? ''}`} />
}

function ResultsSkeleton() {
  return (
    <div className="space-y-4 p-6">
      <SkeletonBlock className="h-5 w-3/4" />
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-5/6" />
      <SkeletonBlock className="h-4 w-full" />
      <div className="h-3" />
      <SkeletonBlock className="h-4 w-2/3" />
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-4/5" />
      <div className="h-3" />
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-3/4" />
      <SkeletonBlock className="h-4 w-5/6" />
    </div>
  )
}

function InsightCard({ item }: { item: InsightItem }) {
  return (
    <div className="border-l-2 border-accent pl-4 py-3 space-y-1.5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-foreground leading-relaxed tracking-wide">{item?.insight ?? ''}</p>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${getRelevanceBadgeClasses(item?.relevance ?? '')}`}>{(item?.relevance ?? 'N/A').toUpperCase()}</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed tracking-wide">{item?.explanation ?? ''}</p>
    </div>
  )
}

function InsightSection({ title, items }: { title: string; items: InsightItem[] }) {
  const safeItems = Array.isArray(items) ? items : []
  if (safeItems.length === 0) return null
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{title}</h4>
      {safeItems.map((item, idx) => (
        <InsightCard key={idx} item={item} />
      ))}
    </div>
  )
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* fallback silently */ }
  }, [text])

  return (
    <button onClick={handleCopy} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary hover:bg-secondary/80 rounded-lg transition-all duration-200" title={label ?? 'Copy to clipboard'}>
      {copied ? <FiCheck className="w-3.5 h-3.5 text-green-500" /> : <FiCopy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : (label ?? 'Copy')}</span>
    </button>
  )
}

function AgentStatusDot({ isActive }: { isActive: boolean }) {
  return (
    <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  // -- State: Sidebar & Layout
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // -- State: Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false)

  // -- State: Upload & Input
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [uploadedAssetIds, setUploadedAssetIds] = useState<string[]>([])
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [pastedText, setPastedText] = useState('')
  const [researchType, setResearchType] = useState<'Academic Paper' | 'Market Research'>('Market Research')
  const [isDragging, setIsDragging] = useState(false)

  // -- State: Analysis
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<OrchestratorResponse | null>(null)
  const [analysisError, setAnalysisError] = useState('')
  const [activeTab, setActiveTab] = useState<'summary' | 'insights' | 'notes'>('summary')

  // -- State: History
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [historySearch, setHistorySearch] = useState('')

  // -- State: Q&A Drawer
  const [qaOpen, setQaOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [kbUploading, setKbUploading] = useState(false)
  const [kbStatus, setKbStatus] = useState('')
  const [kbFileName, setKbFileName] = useState('')

  // -- State: Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // -- Refs
  const fileInputRef = useRef<HTMLInputElement>(null)
  const kbFileInputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // -- Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('researchflow_history')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch { /* ignore parse errors */ }
  }, [])

  // -- Save history to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem('researchflow_history', JSON.stringify(history))
    } catch { /* ignore quota errors */ }
  }, [history])

  // -- Scroll chat to bottom when messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, chatLoading])

  // -- Apply sample data
  useEffect(() => {
    if (showSampleData) {
      setAnalysisResult(SAMPLE_RESULT)
      setHistory(SAMPLE_HISTORY)
      setChatMessages(SAMPLE_CHAT)
      setUploadedFileName('EV Market in Southeast Asia.pdf')
      setResearchType('Market Research')
    } else {
      setAnalysisResult(null)
      setChatMessages([])
      setUploadedFileName('')
      setUploadedAssetIds([])
      setPastedText('')
      setUploadedFile(null)
      setUploadStatus('')
      setUploadError('')
      setAnalysisError('')
      try {
        const saved = localStorage.getItem('researchflow_history')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed)) setHistory(parsed)
          else setHistory([])
        } else {
          setHistory([])
        }
      } catch { setHistory([]) }
    }
  }, [showSampleData])

  // -- Handlers: File upload for analysis
  const handleFileSelect = useCallback(async (file: File) => {
    setUploadedFile(file)
    setUploadedFileName(file.name)
    setUploadStatus('Uploading...')
    setUploadError('')
    setUploadedAssetIds([])

    try {
      const result = await uploadFiles(file)
      if (result.success && Array.isArray(result.asset_ids) && result.asset_ids.length > 0) {
        setUploadedAssetIds(result.asset_ids)
        setUploadStatus('File uploaded successfully.')
      } else {
        setUploadError(result.error ?? result.message ?? 'Upload failed. Please try again.')
        setUploadStatus('')
      }
    } catch (err) {
      setUploadError('Upload failed. Please check your connection.')
      setUploadStatus('')
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
    if (e.target) e.target.value = ''
  }, [handleFileSelect])

  const clearUpload = useCallback(() => {
    setUploadedFile(null)
    setUploadedFileName('')
    setUploadedAssetIds([])
    setUploadStatus('')
    setUploadError('')
  }, [])

  // -- Handlers: Analyze
  const handleAnalyze = useCallback(async () => {
    if (!pastedText.trim() && uploadedAssetIds.length === 0) {
      setAnalysisError('Please upload a file or paste content to analyze.')
      return
    }

    setAnalyzing(true)
    setAnalysisError('')
    setAnalysisResult(null)
    setActiveTab('summary')
    setActiveAgentId(RESEARCH_ORCHESTRATOR_ID)

    let message = ''
    if (pastedText.trim()) {
      message = `Research Type: ${researchType}\n\nContent:\n${pastedText}`
    } else {
      message = `Research Type: ${researchType}\n\nPlease analyze the uploaded research document.`
    }

    try {
      const result: AIAgentResponse = await callAIAgent(
        message,
        RESEARCH_ORCHESTRATOR_ID,
        { assets: uploadedAssetIds.length > 0 ? uploadedAssetIds : undefined }
      )

      if (result.success && result.response?.result) {
        const data = result.response.result as OrchestratorResponse
        setAnalysisResult(data)

        const newItem: HistoryItem = {
          id: Date.now().toString(),
          title: uploadedFileName || 'Pasted Research',
          type: researchType,
          date: new Date().toISOString(),
          summaryPreview: (typeof data?.summary?.overview === 'string' ? data.summary.overview : '').slice(0, 200),
          result: data,
        }
        setHistory(prev => [newItem, ...prev])
      } else {
        setAnalysisError(result.error ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setAnalysisError('An unexpected error occurred. Please try again.')
    }

    setAnalyzing(false)
    setActiveAgentId(null)
  }, [pastedText, uploadedAssetIds, researchType, uploadedFileName])

  // -- Handlers: History
  const loadHistoryItem = useCallback((item: HistoryItem) => {
    setAnalysisResult(item.result)
    setUploadedFileName(item.title)
    setResearchType(item.type === 'Academic Paper' ? 'Academic Paper' : 'Market Research')
    setActiveTab('summary')
    setMobileMenuOpen(false)
  }, [])

  const deleteHistoryItem = useCallback((id: string) => {
    setHistory(prev => prev.filter(h => h.id !== id))
  }, [])

  const filteredHistory = history.filter(h =>
    h.title.toLowerCase().includes(historySearch.toLowerCase()) ||
    h.type.toLowerCase().includes(historySearch.toLowerCase())
  )

  // -- Handlers: KB Upload
  const handleKBUpload = useCallback(async (file: File) => {
    setKbUploading(true)
    setKbStatus('Uploading to knowledge base...')
    setKbFileName(file.name)

    try {
      const result = await uploadAndTrainDocument(RAG_ID, file)
      if (result.success) {
        setKbStatus('Document uploaded to knowledge base successfully.')
      } else {
        setKbStatus(result.error ?? 'Knowledge base upload failed.')
      }
    } catch {
      setKbStatus('Knowledge base upload failed. Please try again.')
    }

    setKbUploading(false)
  }, [])

  const handleKBFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleKBUpload(file)
    if (e.target) e.target.value = ''
  }, [handleKBUpload])

  // -- Handlers: Q&A Chat
  const handleAskQuestion = useCallback(async () => {
    if (!question.trim()) return

    const userMsg: ChatMessage = { role: 'user', content: question }
    setChatMessages(prev => [...prev, userMsg])
    setQuestion('')
    setChatLoading(true)
    setActiveAgentId(QA_AGENT_ID)

    try {
      const result: AIAgentResponse = await callAIAgent(question, QA_AGENT_ID)

      if (result.success && result.response?.result) {
        const qaData = result.response.result as QAResponse
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: qaData?.answer ?? 'No answer found.',
          sources: Array.isArray(qaData?.sources) ? qaData.sources : [],
          confidence: qaData?.confidence ?? 'N/A',
        }
        setChatMessages(prev => [...prev, assistantMsg])
      } else {
        setChatMessages(prev => [...prev, {
          role: 'assistant' as const,
          content: 'Sorry, I could not process your question. Please try again.',
          sources: [],
          confidence: 'N/A',
        }])
      }
    } catch {
      setChatMessages(prev => [...prev, {
        role: 'assistant' as const,
        content: 'An error occurred. Please try again.',
        sources: [],
        confidence: 'N/A',
      }])
    }

    setChatLoading(false)
    setActiveAgentId(null)
  }, [question])

  const handleChatKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleAskQuestion()
    }
  }, [handleAskQuestion])

  // -- Build text for copy actions
  const buildSummaryText = useCallback(() => {
    const s = analysisResult?.summary
    if (!s) return ''
    const findings = Array.isArray(s.key_findings) ? s.key_findings : []
    return [
      'OVERVIEW', s.overview ?? '', '',
      'METHODOLOGY', s.methodology ?? '', '',
      'KEY FINDINGS', ...findings.map((f, i) => `${i + 1}. ${f}`), '',
      'CONCLUSIONS', s.conclusions ?? '', '',
      'PRACTICAL IMPLICATIONS', s.practical_implications ?? '',
    ].join('\n')
  }, [analysisResult])

  const buildInsightsText = useCallback(() => {
    const ins = analysisResult?.insights
    if (!ins) return ''
    const sections: [string, InsightItem[] | undefined][] = [
      ['Market Opportunities', ins.market_opportunities],
      ['Competitive Signals', ins.competitive_signals],
      ['Key Data Points', ins.key_data_points],
      ['Strategic Takeaways', ins.strategic_takeaways],
      ['Risk Factors', ins.risk_factors],
    ]
    return sections.map(([title, items]) => {
      const safe = Array.isArray(items) ? items : []
      if (safe.length === 0) return ''
      return `${title.toUpperCase()}\n${safe.map(it => `[${it.relevance}] ${it.insight}\n  ${it.explanation}`).join('\n\n')}`
    }).filter(Boolean).join('\n\n---\n\n')
  }, [analysisResult])

  const buildNotesText = useCallback(() => {
    const n = analysisResult?.notes
    if (!n) return ''
    const takeaways = Array.isArray(n.actionable_takeaways) ? n.actionable_takeaways : []
    const quotes = Array.isArray(n.key_quotes_and_data) ? n.key_quotes_and_data : []
    const steps = Array.isArray(n.next_steps) ? n.next_steps : []
    return [
      'EXECUTIVE BRIEF', n.executive_brief ?? '', '',
      'ACTIONABLE TAKEAWAYS', ...takeaways.map((t, i) => `${i + 1}. ${t}`), '',
      'STRUCTURED OUTLINE', n.structured_outline ?? '', '',
      'KEY QUOTES & DATA', ...quotes.map(q => `- ${q}`), '',
      'NEXT STEPS', ...steps.map((s, i) => `${i + 1}. ${s}`),
    ].join('\n')
  }, [analysisResult])

  // -- Determine what to show
  const hasResults = analysisResult !== null
  const canAnalyze = (pastedText.trim().length > 0 || uploadedAssetIds.length > 0) && !analyzing

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans tracking-wide leading-relaxed">
        {/* ── HEADER ─────────────────────────────────────────────── */}
        <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
          <div className="flex items-center justify-between px-4 h-14 lg:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors">
                <FiMenu className="w-5 h-5" />
              </button>
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hidden lg:flex p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors" title="Toggle sidebar">
                {sidebarOpen ? <FiChevronLeft className="w-4 h-4" /> : <FiChevronRight className="w-4 h-4" />}
              </button>
              <div className="flex items-center gap-2.5">
                <FiBook className="w-5 h-5 text-accent" />
                <h1 className="text-lg font-semibold text-foreground tracking-wide">ResearchFlow AI</h1>
              </div>
              {history.length > 0 && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-semibold bg-accent/20 text-accent rounded-full">{history.length} {history.length === 1 ? 'paper' : 'papers'}</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {/* Sample Data Toggle */}
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs text-muted-foreground hidden sm:inline">Sample Data</span>
                <div className="relative">
                  <input type="checkbox" className="sr-only" checked={showSampleData} onChange={() => setShowSampleData(prev => !prev)} />
                  <div className={`w-9 h-5 rounded-full transition-colors duration-200 ${showSampleData ? 'bg-accent' : 'bg-muted'}`} />
                  <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-foreground transition-transform duration-200 ${showSampleData ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </label>
            </div>
          </div>
        </header>

        <div className="flex h-[calc(100vh-3.5rem)]">
          {/* ── SIDEBAR ─────────────────────────────────────────── */}
          {/* Mobile overlay */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
          )}

          <aside className={`${sidebarOpen ? 'lg:w-72' : 'lg:w-0'} ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:relative z-30 lg:z-auto h-[calc(100vh-3.5rem)] w-72 bg-card border-r border-border transition-all duration-300 overflow-hidden flex flex-col`}>
            <div className="p-3 border-b border-border">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input type="text" placeholder="Search history..." value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-sm bg-muted/50 border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent" />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {filteredHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full px-4 text-center">
                  <FiFileText className="w-8 h-8 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">No research analyzed yet.</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">Upload your first paper to get started.</p>
                </div>
              ) : (
                filteredHistory.map(item => (
                  <button key={item.id} onClick={() => loadHistoryItem(item)} className="w-full text-left p-3 rounded-lg hover:bg-secondary/80 transition-colors group">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] px-1.5 py-0.5 bg-accent/15 text-accent rounded font-medium">{item.type}</span>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <FiClock className="w-2.5 h-2.5" />
                            {formatDate(item.date)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">{item.summaryPreview}</p>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); deleteHistoryItem(item.id) }} className="p-1 text-muted-foreground/0 group-hover:text-muted-foreground hover:text-destructive rounded transition-all" title="Delete">
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          {/* ── MAIN CONTENT ────────────────────────────────────── */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-4 lg:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* ── LEFT COLUMN: Upload & Controls (40%) ── */}
                <div className="lg:col-span-2 space-y-5">
                  {/* Upload Dropzone */}
                  <div className="bg-card rounded-lg border border-border shadow-sm">
                    <div className="p-4 border-b border-border">
                      <h2 className="text-sm font-semibold text-foreground tracking-wide">Upload Research</h2>
                    </div>
                    <div className="p-4 space-y-4">
                      {/* Dropzone */}
                      <div
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onClick={() => fileInputRef.current?.click()}
                        className={`relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200 ${isDragging ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50 hover:bg-secondary/30'}`}
                      >
                        <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={handleFileInputChange} />
                        <FiUpload className={`w-8 h-8 mx-auto mb-3 transition-colors ${isDragging ? 'text-accent' : 'text-muted-foreground/50'}`} />
                        <p className="text-sm text-foreground font-medium">Drop your research paper here</p>
                        <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, or TXT files accepted</p>
                      </div>

                      {/* Upload status */}
                      {uploadedFileName && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-secondary/50 rounded-lg">
                          <div className="flex items-center gap-2 min-w-0">
                            <FiFileText className="w-4 h-4 text-accent shrink-0" />
                            <span className="text-sm text-foreground truncate">{uploadedFileName}</span>
                          </div>
                          <button onClick={clearUpload} className="p-1 text-muted-foreground hover:text-destructive rounded transition-colors shrink-0">
                            <FiX className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      {uploadStatus && <p className="text-xs text-green-500">{uploadStatus}</p>}
                      {uploadError && <p className="text-xs text-destructive flex items-center gap-1"><FiAlertCircle className="w-3 h-3" />{uploadError}</p>}

                      {/* Divider */}
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                        <div className="relative flex justify-center"><span className="bg-card px-3 text-xs text-muted-foreground">or paste text</span></div>
                      </div>

                      {/* Textarea */}
                      <textarea
                        value={pastedText}
                        onChange={(e) => setPastedText(e.target.value)}
                        placeholder="Paste your research content here..."
                        rows={5}
                        className="w-full px-3 py-2.5 text-sm bg-muted/30 border border-border rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-accent resize-none leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* Research Type Selector */}
                  <div className="bg-card rounded-lg border border-border shadow-sm">
                    <div className="p-4 border-b border-border">
                      <h2 className="text-sm font-semibold text-foreground tracking-wide">Research Type</h2>
                    </div>
                    <div className="p-4">
                      <div className="flex gap-2">
                        {(['Academic Paper', 'Market Research'] as const).map(type => (
                          <button
                            key={type}
                            onClick={() => setResearchType(type)}
                            className={`flex-1 px-4 py-2.5 text-sm rounded-lg font-medium transition-all duration-200 ${researchType === type ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Analyze Button */}
                  <button
                    onClick={handleAnalyze}
                    disabled={!canAnalyze}
                    className="w-full py-3 px-4 bg-accent text-accent-foreground font-semibold rounded-lg transition-all duration-200 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2 tracking-wide"
                  >
                    {analyzing ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                        Processing your research...
                      </>
                    ) : (
                      <>
                        <FiBook className="w-4 h-4" />
                        Analyze Research
                      </>
                    )}
                  </button>

                  {analysisError && (
                    <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <FiAlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-destructive">{analysisError}</p>
                        <button onClick={handleAnalyze} className="text-xs text-destructive underline mt-1 hover:no-underline">Retry</button>
                      </div>
                    </div>
                  )}

                  {/* Agent Status Panel */}
                  <div className="bg-card rounded-lg border border-border shadow-sm">
                    <div className="p-4 border-b border-border">
                      <h2 className="text-sm font-semibold text-foreground tracking-wide">Agents</h2>
                    </div>
                    <div className="p-3 space-y-2">
                      {AGENTS_INFO.map(agent => (
                        <div key={agent.id} className="flex items-center gap-2.5 px-2 py-1.5">
                          <AgentStatusDot isActive={activeAgentId === agent.id} />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-foreground">{agent.name}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── RIGHT COLUMN: Results (60%) ── */}
                <div className="lg:col-span-3">
                  <div className="bg-card rounded-lg border border-border shadow-md min-h-[500px] flex flex-col">
                    {/* Tab Bar */}
                    <div className="flex items-center justify-between border-b border-border px-4">
                      <div className="flex">
                        {([
                          { key: 'summary' as const, label: 'Summary' },
                          { key: 'insights' as const, label: 'Key Insights' },
                          { key: 'notes' as const, label: 'Structured Notes' },
                        ]).map(tab => (
                          <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-4 py-3.5 text-sm font-medium transition-colors relative ${activeTab === tab.key ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
                          >
                            {tab.label}
                            {activeTab === tab.key && <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-accent rounded-full" />}
                          </button>
                        ))}
                      </div>
                      {hasResults && (
                        <CopyButton
                          text={activeTab === 'summary' ? buildSummaryText() : activeTab === 'insights' ? buildInsightsText() : buildNotesText()}
                          label="Copy"
                        />
                      )}
                    </div>

                    {/* Tab Content */}
                    <div className="flex-1 overflow-y-auto">
                      {analyzing ? (
                        <div>
                          <div className="px-6 pt-5 pb-2">
                            <p className="text-sm text-accent font-medium flex items-center gap-2">
                              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                              Processing your research...
                            </p>
                          </div>
                          <ResultsSkeleton />
                        </div>
                      ) : !hasResults ? (
                        <div className="flex flex-col items-center justify-center h-full min-h-[400px] px-6 text-center">
                          <FiBook className="w-12 h-12 text-muted-foreground/30 mb-4" />
                          <p className="text-base text-muted-foreground font-medium">No Analysis Yet</p>
                          <p className="text-sm text-muted-foreground/60 mt-1 max-w-sm">Upload a research paper or paste content to begin analysis. Results will appear here organized by summary, insights, and notes.</p>
                        </div>
                      ) : (
                        <>
                          {/* Summary Tab */}
                          <div className={activeTab === 'summary' ? 'block' : 'hidden'}>
                            <div className="p-6 space-y-6">
                              {/* Overview */}
                              {analysisResult?.summary?.overview && (
                                <div>
                                  <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Overview</h3>
                                  <div className="text-sm leading-relaxed text-foreground/90">{renderMarkdown(analysisResult.summary.overview)}</div>
                                </div>
                              )}

                              {/* Methodology */}
                              {analysisResult?.summary?.methodology && (
                                <div>
                                  <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Methodology</h3>
                                  <div className="text-sm leading-relaxed text-foreground/90">{renderMarkdown(analysisResult.summary.methodology)}</div>
                                </div>
                              )}

                              {/* Key Findings */}
                              {(() => {
                                const findings = Array.isArray(analysisResult?.summary?.key_findings) ? analysisResult.summary.key_findings : []
                                if (findings.length === 0) return null
                                return (
                                  <div>
                                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Key Findings</h3>
                                    <ul className="space-y-2.5">
                                      {findings.map((finding, idx) => (
                                        <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/90">
                                          <span className="w-5 h-5 rounded-full bg-accent/20 text-accent flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">{idx + 1}</span>
                                          <span>{finding}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )
                              })()}

                              {/* Conclusions */}
                              {analysisResult?.summary?.conclusions && (
                                <div>
                                  <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Conclusions</h3>
                                  <div className="text-sm leading-relaxed text-foreground/90">{renderMarkdown(analysisResult.summary.conclusions)}</div>
                                </div>
                              )}

                              {/* Practical Implications */}
                              {analysisResult?.summary?.practical_implications && (
                                <div className="bg-accent/5 border border-accent/20 rounded-lg p-4">
                                  <h3 className="text-xs font-semibold uppercase tracking-widest text-accent mb-2">Practical Implications</h3>
                                  <div className="text-sm leading-relaxed text-foreground/90">{renderMarkdown(analysisResult.summary.practical_implications)}</div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Insights Tab */}
                          <div className={activeTab === 'insights' ? 'block' : 'hidden'}>
                            <div className="p-6 space-y-8">
                              <InsightSection title="Market Opportunities" items={analysisResult?.insights?.market_opportunities as InsightItem[]} />
                              <InsightSection title="Competitive Signals" items={analysisResult?.insights?.competitive_signals as InsightItem[]} />
                              <InsightSection title="Key Data Points" items={analysisResult?.insights?.key_data_points as InsightItem[]} />
                              <InsightSection title="Strategic Takeaways" items={analysisResult?.insights?.strategic_takeaways as InsightItem[]} />
                              <InsightSection title="Risk Factors" items={analysisResult?.insights?.risk_factors as InsightItem[]} />
                            </div>
                          </div>

                          {/* Notes Tab */}
                          <div className={activeTab === 'notes' ? 'block' : 'hidden'}>
                            <div className="p-6 space-y-6">
                              {/* Executive Brief */}
                              {analysisResult?.notes?.executive_brief && (
                                <div>
                                  <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Executive Brief</h3>
                                  <div className="text-sm leading-relaxed text-foreground/90">{renderMarkdown(analysisResult.notes.executive_brief)}</div>
                                </div>
                              )}

                              {/* Actionable Takeaways */}
                              {(() => {
                                const takeaways = Array.isArray(analysisResult?.notes?.actionable_takeaways) ? analysisResult.notes.actionable_takeaways : []
                                if (takeaways.length === 0) return null
                                return (
                                  <div>
                                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Actionable Takeaways</h3>
                                    <ol className="space-y-2">
                                      {takeaways.map((item, idx) => (
                                        <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/90">
                                          <span className="w-5 h-5 rounded-full bg-accent/20 text-accent flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">{idx + 1}</span>
                                          <span>{item}</span>
                                        </li>
                                      ))}
                                    </ol>
                                  </div>
                                )
                              })()}

                              {/* Structured Outline */}
                              {analysisResult?.notes?.structured_outline && (
                                <div>
                                  <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Structured Outline</h3>
                                  <pre className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap font-mono bg-muted/30 p-4 rounded-lg border border-border overflow-x-auto">{analysisResult.notes.structured_outline}</pre>
                                </div>
                              )}

                              {/* Key Quotes & Data */}
                              {(() => {
                                const quotes = Array.isArray(analysisResult?.notes?.key_quotes_and_data) ? analysisResult.notes.key_quotes_and_data : []
                                if (quotes.length === 0) return null
                                return (
                                  <div>
                                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Key Quotes & Data</h3>
                                    <ul className="space-y-2">
                                      {quotes.map((quote, idx) => (
                                        <li key={idx} className="text-sm leading-relaxed text-foreground/90 border-l-2 border-accent/40 pl-3 py-1">{quote}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )
                              })()}

                              {/* Next Steps */}
                              {(() => {
                                const steps = Array.isArray(analysisResult?.notes?.next_steps) ? analysisResult.notes.next_steps : []
                                if (steps.length === 0) return null
                                return (
                                  <div className="bg-accent/5 border border-accent/20 rounded-lg p-4">
                                    <h3 className="text-xs font-semibold uppercase tracking-widest text-accent mb-3">Next Steps</h3>
                                    <ol className="space-y-2">
                                      {steps.map((step, idx) => (
                                        <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/90">
                                          <span className="w-5 h-5 rounded-full bg-accent/20 text-accent flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">{idx + 1}</span>
                                          <span>{step}</span>
                                        </li>
                                      ))}
                                    </ol>
                                  </div>
                                )
                              })()}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>

        {/* ── Q&A FLOATING ACTION BUTTON ────────────────────────── */}
        {!qaOpen && (
          <button
            onClick={() => setQaOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-accent text-accent-foreground rounded-full shadow-lg shadow-accent/25 flex items-center justify-center hover:scale-105 transition-transform duration-200 ring-2 ring-accent/30 ring-offset-2 ring-offset-background"
            title="Open Q&A"
          >
            <FiMessageSquare className="w-5 h-5" />
          </button>
        )}

        {/* ── Q&A DRAWER ────────────────────────────────────────── */}
        {qaOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/30 lg:bg-transparent" onClick={() => setQaOpen(false)} />
            <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col">
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <FiMessageSquare className="w-4 h-4 text-accent" />
                  <h2 className="text-sm font-semibold text-foreground tracking-wide">Research Q&A</h2>
                </div>
                <button onClick={() => setQaOpen(false)} className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg transition-colors">
                  <FiX className="w-4 h-4" />
                </button>
              </div>

              {/* Context Badge */}
              {uploadedFileName && (
                <div className="px-4 py-2 border-b border-border bg-secondary/30">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FiFileText className="w-3 h-3" />
                    <span>Context: <span className="text-foreground font-medium">{uploadedFileName}</span></span>
                  </div>
                </div>
              )}

              {/* KB Upload Area */}
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2 mb-2">
                  <FiUpload className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Upload document to Knowledge Base</span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => kbFileInputRef.current?.click()} disabled={kbUploading} className="px-3 py-1.5 text-xs bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50">
                    {kbUploading ? 'Uploading...' : 'Choose File'}
                  </button>
                  <input ref={kbFileInputRef} type="file" className="hidden" accept=".pdf,.docx,.txt" onChange={handleKBFileChange} />
                  {kbFileName && <span className="text-xs text-muted-foreground truncate">{kbFileName}</span>}
                </div>
                {kbStatus && (
                  <p className={`text-xs mt-1.5 ${kbStatus.includes('success') ? 'text-green-500' : kbStatus.includes('fail') || kbStatus.includes('error') ? 'text-destructive' : 'text-muted-foreground'}`}>{kbStatus}</p>
                )}
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.length === 0 && !chatLoading && (
                  <div className="flex flex-col items-center justify-center h-full text-center px-4">
                    <FiMessageSquare className="w-8 h-8 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Ask questions about your research</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">Upload a document to the knowledge base first, then ask away.</p>
                  </div>
                )}

                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-lg px-3.5 py-2.5 ${msg.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-secondary/80 text-secondary-foreground'}`}>
                      <div className="text-sm leading-relaxed">{msg.role === 'assistant' ? renderMarkdown(msg.content) : msg.content}</div>
                      {msg.role === 'assistant' && (
                        <div className="mt-2 pt-2 border-t border-border/50 space-y-1">
                          {msg.confidence && msg.confidence !== 'N/A' && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-muted-foreground">Confidence:</span>
                              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${getRelevanceBadgeClasses(msg.confidence)}`}>{msg.confidence}</span>
                            </div>
                          )}
                          {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                            <div>
                              <span className="text-[10px] text-muted-foreground">Sources: </span>
                              {msg.sources.map((src, si) => (
                                <span key={si} className="text-[10px] text-accent">{si > 0 ? ', ' : ''}{src}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-secondary/80 rounded-lg px-4 py-3">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 animate-spin text-accent" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                        <span className="text-sm text-muted-foreground">Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="border-t border-border p-3">
                <div className="flex items-end gap-2">
                  <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                    placeholder="Ask a question..."
                    rows={1}
                    className="flex-1 px-3 py-2.5 text-sm bg-muted/30 border border-border rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-accent resize-none leading-relaxed"
                  />
                  <button
                    onClick={handleAskQuestion}
                    disabled={!question.trim() || chatLoading}
                    className="p-2.5 bg-accent text-accent-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  >
                    <FiSend className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ErrorBoundary>
  )
}
