import { useSearchParams } from 'react-router-dom'
import { Bot, Phone, BookOpen, Brain, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CoachMarkusChat } from '@/components/community/CoachMarkusChat'
import { MarkusVoicePage, MarkusKnowledgePage, MarkusMemoriesPage, MarkusSkillsPage } from '@/pages/MarkusTools'

const tools = [
  { key: 'chat', label: 'Markus AI', icon: Bot },
  { key: 'voice', label: 'Voice Call', icon: Phone },
  { key: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  { key: 'memories', label: 'Memories', icon: Brain },
  { key: 'skills', label: 'Skills', icon: Sparkles },
] as const

export function DashboardMarkus() {
  const [params, setParams] = useSearchParams()
  const tool = params.get('tool') || 'chat'
  return <div className="flex h-[calc(100dvh-4rem)] min-w-0 flex-col md:h-dvh">
    <nav aria-label="Markus AI tools" className="flex shrink-0 flex-wrap gap-1 border-b border-border bg-card px-4 py-3">
      {tools.map(({ key, label, icon: Icon }) => <Button key={key} variant={tool === key ? 'secondary' : 'ghost'} size="sm" aria-pressed={tool === key} onClick={() => {
        const next = new URLSearchParams(params)
        next.set('tab', 'markus')
        if (key === 'chat') next.delete('tool'); else next.set('tool', key)
        setParams(next)
      }}><Icon className="mr-2 h-4 w-4" />{label}</Button>)}
    </nav>
    {tool === 'chat' ? <CoachMarkusChat welcome hideVoice tools /> : <div className="min-h-0 flex-1 overflow-y-auto">
      {tool === 'voice' ? <MarkusVoicePage /> : tool === 'knowledge' ? <MarkusKnowledgePage /> : tool === 'memories' ? <MarkusMemoriesPage /> : <MarkusSkillsPage />}
    </div>}
  </div>
}