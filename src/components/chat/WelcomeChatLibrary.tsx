import { useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Folder, FolderPlus, Loader2, MessageSquare, MessagesSquare, Plus, Search, ChevronDown, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { MarkusVoiceCall } from '@/components/chat/MarkusVoiceCall'
import { MarkusKnowledgeBase } from '@/components/chat/MarkusKnowledgeBase'
import { useAuth } from '@/contexts/AuthContext'
import type { useWelcomeChat, WelcomeConversation } from '@/hooks/useWelcomeChat'

type Chat = ReturnType<typeof useWelcomeChat>

export function WelcomeChatLibrary({ chat, onReset, onNewChat, onOpen, onOpenChange, hideVoice = false, toolbarActions, historyContainer }: { toolbarActions?: ReactNode; historyContainer?: HTMLElement | null; hideVoice?: boolean; chat: Chat; onReset: (folder?: string | null) => void; onNewChat: (folder?: string | null) => void; onOpen: (conversation: WelcomeConversation) => Promise<void>; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const setOpenState = (value: boolean) => { setOpen(value); onOpenChange?.(value || menuOpen) }
  const setMenuState = (value: boolean) => { setMenuOpen(value); onOpenChange?.(value || open) }
  const [filter, setFilter] = useState('')
  const [folder, setFolder] = useState<string | null>(null)
  const [projectDialog, setProjectDialog] = useState(false)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const historyId = useId()
  const { user } = useAuth()
  const { toast } = useToast()
  const activeProject = chat.projects.find(project => project.id === chat.projectId)
  const selectedProject = chat.projects.find(project => project.id === folder)
  const chats = chat.conversations.filter(conversation => (!folder || conversation.project_id === folder) && conversation.title.toLowerCase().includes(filter.toLowerCase()))

  const create = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim() || creating) return
    setCreating(true)
    try {
      const project = await chat.createProject(name)
      if (!project) return
      await chat.moveToProject(project.id)
      setName('')
      setProjectDialog(false)
      setOpenState(false)
    } catch {
      toast({ title: 'Could not create project', description: 'Please try again.', variant: 'destructive' })
    } finally { setCreating(false) }
  }

  const history = open && <section id={historyId} aria-label="Chat history" className={historyContainer ? 'h-full w-56 max-w-[42vw] shrink-0 border-r border-border bg-card p-3' : 'mb-3 w-full min-w-0 border-y border-border/70 py-2'}>
    <div className="mb-2 flex items-center gap-1">
      <h2 className="min-w-0 flex-1 truncate text-xs font-medium">{selectedProject?.name || 'All chats'}</h2>
      {folder && <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Back to all chats" onClick={() => setFolder(null)}><ArrowLeft /></Button>}
      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Close chats" title="Close chats" onClick={() => setOpenState(false)}><X /></Button>
    </div>
    <div className="relative mb-3"><Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search chats" placeholder="Search chats" value={filter} onChange={event => setFilter(event.target.value)} className="h-10 pl-9 text-sm" /></div>
    <div className={historyContainer ? 'h-[calc(100%-6rem)] overflow-y-auto overscroll-contain' : 'max-h-44 overflow-y-auto overscroll-contain'}>
      {chat.libraryLoading ? <div role="status" className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin" /><span className="sr-only">Loading chats</span></div> : chat.libraryError ? <div className="py-4 text-xs"><p>Could not load chats.</p><Button variant="ghost" onClick={() => void chat.refresh()}>Try again</Button></div> : <>
        {!folder && !filter && chat.projects.map(project => <Button key={project.id} variant="ghost" className="h-10 w-full justify-start gap-2 px-2 text-xs" onClick={() => setFolder(project.id)}><Folder /><span className="truncate">{project.name}</span></Button>)}
        {chats.map(conversation => <Button key={conversation.id} variant="ghost" disabled={chat.busy} className="h-10 w-full justify-start gap-2 px-2 text-left" onClick={async () => {
          try { await onOpen(conversation); if (!historyContainer) setOpenState(false) } catch { toast({ title: 'Could not open chat', description: 'Please try again.', variant: 'destructive' }) }
        }}><MessageSquare className="shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate text-xs">{conversation.title}</span></Button>)}
        {chats.length === 0 && <p className="px-2 py-5 text-xs text-muted-foreground">{filter ? 'No matching chats.' : 'No chats yet.'}</p>}
      </>}
    </div>
  </section>

  return (
    <>
      <div className="mb-2 flex min-w-0 items-center justify-between gap-1 text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1">
          {(chat.activeConversation || chat.projectId) && (
            <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" aria-label="Back to welcome" title="Back to welcome" disabled={chat.busy} onClick={() => onReset()}>
              <ArrowLeft />
            </Button>
          )}
          {historyContainer ? <Button variant="ghost" className="h-10 min-w-0 gap-1 px-2 text-xs" aria-label="All chats" aria-expanded={open} aria-controls={historyId} title="All chats" onClick={() => { setOpenState(!open); if (!open) void chat.refresh() }}><Folder /><span className="hidden sm:inline truncate">{activeProject?.name || 'All chats'}</span></Button> : <DropdownMenu open={menuOpen} onOpenChange={setMenuState}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" disabled={chat.busy} className="h-10 min-w-0 max-w-[180px] gap-1 px-2 text-xs" aria-label="Choose chat project">
                <Folder className="shrink-0" /><span className="truncate">{activeProject?.name || 'All chats'}</span><ChevronDown className="shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-64 max-w-[calc(100vw-2rem)] overflow-y-auto">
              {[{ id: null, name: 'No project' }, ...chat.projects].map(project => (
                <DropdownMenuItem key={project.id ?? 'none'} onClick={() => void chat.moveToProject(project.id).catch(() => toast({ title: 'Could not move chat', description: 'Please try again.', variant: 'destructive' }))}>
                  <span className="max-w-60 truncate">{project.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>}
        </div>
        <div className="flex shrink-0 items-center">
          {!hideVoice && <MarkusVoiceCall userId={user?.id} projectId={chat.projectId} onLive={chat.showLiveConversation} onSaved={() => void chat.refresh()} onEmpty={() => onReset()} />}
          {toolbarActions || <MarkusKnowledgeBase userId={user?.id} projects={chat.projects} projectId={chat.projectId} />}
          <Button variant="ghost" className={`h-10 gap-1.5 px-1 sm:px-2 text-xs ${open ? 'bg-muted text-foreground' : ''}`} aria-label="View chats" aria-expanded={open} aria-controls={historyId} title="Chats" disabled={chat.busy} onClick={() => { setOpenState(!open); if (!open) void chat.refresh() }}><MessagesSquare /><span className="hidden lg:inline">Chats</span></Button>
          <Button variant="ghost" size="icon" className="h-10 w-8 sm:w-10" aria-label="Add project" title="Add project" disabled={chat.busy} onClick={() => setProjectDialog(true)}><FolderPlus /></Button>
          <Button variant="ghost" size="icon" className="h-10 w-8 sm:w-10" aria-label="Start new chat" title="New chat" disabled={chat.busy} onClick={() => { onNewChat(chat.projectId); setOpenState(false) }}><Plus /></Button>
        </div>
      </div>
      {historyContainer ? createPortal(history, historyContainer) : history}
      <Dialog open={projectDialog} onOpenChange={value => { if (!creating) setProjectDialog(value) }}>
        <DialogContent className="max-w-sm"><DialogHeader><DialogTitle>New project</DialogTitle></DialogHeader>
          <form onSubmit={create} className="space-y-4"><Input aria-label="Project name" placeholder="Project name" maxLength={100} value={name} onChange={event => setName(event.target.value)} autoFocus disabled={creating} /><div className="flex justify-end gap-2"><Button type="button" variant="ghost" disabled={creating} onClick={() => setProjectDialog(false)}>Cancel</Button><Button type="submit" variant="secondary" disabled={!name.trim() || creating}>{creating ? <Loader2 className="animate-spin" /> : <Plus />}Create project</Button></div></form>
        </DialogContent>
      </Dialog>
    </>
  )
}