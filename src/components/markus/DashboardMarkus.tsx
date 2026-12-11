import { PageTutorial } from '@/components/tutorials/PageTutorial'
import { useSearchParams } from 'react-router-dom'
import { Bot, Phone, BookOpen, Brain, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CoachMarkusChat } from '@/components/community/CoachMarkusChat'
import { MarkusVoicePage, MarkusKnowledgePage, MarkusMemoriesPage, MarkusSkillsPage } from '@/pages/MarkusTools'

const tools = [
  { key: 'voice', label: 'Voice Call', icon: Phone },
  { key: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  { key: 'memories', label: 'Memories', icon: Brain },
  { key: 'skills', label: 'Skills', icon: Sparkles },
] as const

export function DashboardMarkus() {
  const [params, setParams] = useSearchParams()
  const tool = params.get('tool') || 'chat'
  const select = (key: string) => {
    const next = new URLSearchParams(params)
    next.set('tab', 'markus')
    if (key === 'chat') next.delete('tool'); else next.set('tool', key)
    setParams(next)
  }
  const toolbar = <nav aria-label="Markus AI tools" className="flex items-center">
    {tool !== 'chat' && <Button variant="ghost" size="icon" className="h-10 w-8 sm:w-10" aria-label="Back to Markus chat" title="Back to Markus chat" onClick={() => select('chat')}><Bot className="h-4 w-4" /></Button>}
    {tools.map(({ key, label, icon: Icon }) => <Button key={key} variant={tool === key ? 'secondary' : 'ghost'} size="icon" className="h-10 w-8 sm:w-10" title={label} aria-label={label} aria-pressed={tool === key} onClick={() => select(tool === key ? 'chat' : key)}><Icon className="h-4 w-4" /></Button>)}
  </nav>
  const content = tool === 'voice' ? <MarkusVoicePage /> : tool === 'knowledge' ? <MarkusKnowledgePage /> : tool === 'memories' ? <MarkusMemoriesPage /> : tool === 'skills' ? <MarkusSkillsPage /> : undefined
  return <div className="flex h-[calc(100dvh-8.25rem-env(safe-area-inset-bottom))] min-w-0 flex-col md:h-dvh">
    {tool === 'chat' && <div className="max-h-[45dvh] shrink-0 overflow-y-auto px-3 pt-3"><PageTutorial topic="markus-ai" compact /></div>}
    <CoachMarkusChat welcome hideVoice tools sidebarHistory toolbarActions={toolbar} toolContent={content} />
  </div>
}
