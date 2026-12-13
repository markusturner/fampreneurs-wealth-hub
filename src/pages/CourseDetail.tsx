import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  ChevronDown,
  ChevronLeft,
  CheckCircle2,
  Circle,
  Pencil,
  FileText,
  Link as LinkIcon,
  ExternalLink,
  Download,
  Play,
  Clock,
  BookOpen,
  Star,
  Users,
  Heart,
  ArrowLeft,
  Trash2,
  X,
  RefreshCw,
  GripVertical,
  Lock,
  Shield,
  FileBox,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { AddModuleDialog } from '@/components/classroom/AddModuleDialog'
import { ModuleRestrictDialog } from '@/components/classroom/ModuleRestrictDialog'
import { ProgramRestrictPicker } from '@/components/classroom/ProgramRestrictPicker'
import { profileProgramCodes, programLabel, ProgramCode } from '@/lib/programs'
import { AddResourceDialog } from '@/components/classroom/AddResourceDialog'
import { EditResourceDialog } from '@/components/classroom/EditResourceDialog'
import { EditCourseDialog } from '@/components/classroom/EditCourseDialog'
import { useIsAdminOrOwner } from '@/hooks/useIsAdminOrOwner'
import { LessonTranscriptPanel } from '@/components/classroom/LessonTranscriptPanel'
import { WalkthroughLessonVideo, WALKTHROUGH_VIDEO_URL } from '@/components/tutorials/WalkthroughLessonVideo'
import walkthroughTranscript from '@/components/tutorials/walkthrough-transcript.json'
import { CourseComments } from '@/components/classroom/CourseComments'
import { LessonRichTextEditor } from '@/components/classroom/LessonRichTextEditor'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  DndContext,
  closestCenter,
  pointerWithin,
  type CollisionDetection,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  useDroppable,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// Drop indicator line component
function DropIndicatorLine() {
  return (
    <div className="relative h-1 w-full z-20" aria-hidden="true">
      <div className="absolute left-3 right-3 top-0 h-1 rounded-full bg-accent shadow-sm">
        <div className="absolute -left-1 -top-0.5 w-2 h-2 rounded-full bg-accent" />
        <div className="absolute -right-1 -top-0.5 w-2 h-2 rounded-full bg-accent" />
      </div>
    </div>
  )
}

interface Module {
  id: string
  title: string
  description: string | null
  order_index: number
  required_programs?: string[] | null
  lessons: Lesson[]
}

interface Lesson {
  id: string
  title: string
  description: string | null
  content: string | null
  video_url: string | null
  video_type: string
  order_index: number | null
  module_id: string | null
  duration_seconds: number | null
  completed: boolean
  community_ids: string[]
  required_programs?: string[] | null
}

interface Resource {
  id: string
  title: string
  resource_type: string
  url: string | null
  file_path: string | null
}

interface LinkedSop {
  id: string
  title: string
  link_type: string
}

interface Course {
  id: string
  title: string
  description: string | null
  image_url: string | null
  status: string
  instructor?: string | null
  duration?: string | null
  level?: string | null
}
interface SortableLessonItemProps {
  lesson: Lesson
  globalIdx: number
  isSelected: boolean
  isAdminOrOwner: boolean
  showDropBefore: boolean
  showDropAfter: boolean
  isLocked?: boolean
  lockTooltip?: string
  onSelect: (lesson: Lesson) => void
  onEdit: (lesson: Lesson) => void
}

function SortableLessonItem({ lesson, globalIdx, isSelected, isAdminOrOwner, showDropBefore, showDropAfter, isLocked, lockTooltip, onSelect, onEdit }: SortableLessonItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lesson.id, disabled: !isAdminOrOwner })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  }

  return (
    <>
      {showDropBefore && <DropIndicatorLine />}
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          'flex items-start gap-2 w-full transition-colors group border-l-2',
          isDragging && 'bg-accent/15 border-accent shadow-sm',
          isSelected
            ? 'bg-secondary/10 border-secondary'
            : 'hover:bg-accent/40 border-transparent'
        )}
      >
        {isAdminOrOwner && (
          <div
            {...attributes}
            {...listeners}
            className="flex h-10 w-8 shrink-0 touch-none select-none items-center justify-center cursor-grab active:cursor-grabbing text-accent opacity-70 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={e => e.stopPropagation()}
            title="Drag lesson"
            aria-label={`Drag ${lesson.title}`}
          >
            <GripVertical className="h-5 w-5" />
          </div>
        )}
        <div
          onClick={() => onSelect(lesson)}
          role="button"
          tabIndex={0}
          style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', width: '100%', padding: isAdminOrOwner ? '10px 16px 10px 0' : '10px 16px', textAlign: 'left' as const, cursor: 'pointer' }}
          className="flex-1"
        >
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '20px', height: '20px', borderRadius: '50%',
            fontSize: '10px', fontWeight: 'bold', flexShrink: 0, marginTop: '2px',
            backgroundColor: lesson.completed ? '#FFB500' : isSelected ? '#290a52' : '#e5e7eb',
            color: lesson.completed ? '#000' : isSelected ? '#fff' : '#6b7280',
          }}>
            {lesson.completed
              ? <CheckCircle2 className="h-3 w-3" />
              : <span>{globalIdx}</span>
            }
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', color: '#290a52', fontSize: '12px', fontWeight: 500, lineHeight: '1.4', wordBreak: 'break-word', opacity: isLocked ? 0.55 : 1 }}>
              {lesson.title}
            </span>
            {isLocked && (
              <p className="text-[10px] mt-0.5 flex items-center gap-1" style={{ color: '#290a52' }}>
                <Lock className="h-2.5 w-2.5" /> Locked
              </p>
            )}

            {!isLocked && lesson.duration_seconds && (
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {Math.floor(lesson.duration_seconds / 60)} min
              </p>
            )}
          </div>
          {isAdminOrOwner && (
            <button
              onClick={e => { e.stopPropagation(); onEdit(lesson) }}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-accent"
            >
              <Pencil className="h-3 w-3 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>
      {showDropAfter && <DropIndicatorLine />}
    </>
  )
}

// Sortable wrapper for modules - provides ref + transform + exposes drag handle props via render
function SortableModuleWrapper({ moduleId, disabled, isDragging, children }: { moduleId: string; disabled: boolean; isDragging: boolean; children: (handleProps: { attributes: any; listeners: any }) => React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: `module-drag-${moduleId}`, disabled })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  }

  return (
    <div ref={setNodeRef} style={style}>
      {children({ attributes, listeners })}
    </div>
  )
}

export default function CourseDetail() {
  const { courseId } = useParams<{ courseId: string }>()
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { isAdminOrOwner } = useIsAdminOrOwner()
  const lessonVideoRef = useRef<HTMLVideoElement | null>(null)

  const userPrograms = useMemo<ProgramCode[]>(() => profileProgramCodes(profile?.program_name), [profile?.program_name])
  const isProgramLocked = useCallback((required?: string[] | null) => {
    if (isAdminOrOwner) return false
    if (!required || required.length === 0) return false
    return !required.some(r => userPrograms.includes(r as ProgramCode))
  }, [isAdminOrOwner, userPrograms])
  const lockLabel = (required?: string[] | null) =>
    (required || []).map(r => programLabel(r)).join(', ')

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<Module[]>([])
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const selectedLessonIdRef = useRef<string | null>(null)
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [initialLoad, setInitialLoad] = useState(true)
  const [openModules, setOpenModules] = useState<Set<string>>(new Set())
  const [progressPercent, setProgressPercent] = useState(0)
  const [totalLessons, setTotalLessons] = useState(0)
  const [userRating, setUserRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)

  // Mobile: null = module list view, lesson = lesson detail view
  const [mobileView, setMobileView] = useState<'modules' | 'lesson'>('modules')

  const [showAddModule, setShowAddModule] = useState(false)
  const [addingLessonModuleId, setAddingLessonModuleId] = useState<string | null>(null)
  const [renamingModuleId, setRenamingModuleId] = useState<string | null>(null)
  const [renameModuleTitle, setRenameModuleTitle] = useState('')
  const [showAddResource, setShowAddResource] = useState(false)
  const [showEditCourse, setShowEditCourse] = useState(false)
  const [editingResource, setEditingResource] = useState<Resource | null>(null)
  const [activeDragLessonId, setActiveDragLessonId] = useState<string | null>(null)
  const [overLessonId, setOverLessonId] = useState<string | null>(null)
  const [lessonDropPosition, setLessonDropPosition] = useState<'before' | 'after'>('before')
  const [dragType, setDragType] = useState<'lesson' | 'module' | null>(null)
  const [activeDragModuleId, setActiveDragModuleId] = useState<string | null>(null)
  const [overModuleId, setOverModuleId] = useState<string | null>(null)

  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  // Inline editing state
  const [isEditingLesson, setIsEditingLesson] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editVideoUrl, setEditVideoUrl] = useState('')
  const [editContent, setEditContent] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [editDeleting, setEditDeleting] = useState(false)
  const [editRequiredPrograms, setEditRequiredPrograms] = useState<string[]>([])
  const [restrictModule, setRestrictModule] = useState<Module | null>(null)
  const [linkedSops, setLinkedSops] = useState<LinkedSop[]>([])
  const [videoUploading, setVideoUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const uploadXhrRef = useRef<XMLHttpRequest | null>(null)

  const selectLesson = (lesson: Lesson | null) => {
    setSelectedLesson(lesson)
    selectedLessonIdRef.current = lesson?.id || null
  }

  const startEditingLesson = () => {
    if (!selectedLesson) return
    setEditTitle(selectedLesson.title)
    setEditVideoUrl(selectedLesson.video_url || '')
    setEditContent(selectedLesson.content || selectedLesson.description || '')
    setEditRequiredPrograms((selectedLesson as any).required_programs || [])
    setIsEditingLesson(true)
  }

  const [deleteModuleTarget, setDeleteModuleTarget] = useState<Module | null>(null)
  const [deletingModule, setDeletingModule] = useState(false)
  // Deleting a module either keeps its lessons (they move to the top list) or removes them too.
  const handleDeleteModule = async (withLessons: boolean) => {
    const mod = deleteModuleTarget
    if (!mod) return
    setDeletingModule(true)
    try {
      if (withLessons && mod.lessons.length) {
        const { error } = await supabase.from('course_videos').delete().eq('module_id', mod.id)
        if (error) throw error
      }
      const { data, error } = await supabase.from('course_modules').delete().eq('id', mod.id).select('id')
      if (error) throw error
      if (!data?.length) throw new Error('You do not have permission to delete this module')
      toast({ title: 'Module deleted' })
      setDeleteModuleTarget(null)
      fetchData()
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to delete module', variant: 'destructive' })
    } finally {
      setDeletingModule(false)
    }
  }

  const handleRenameModule = async (moduleId: string) => {
    if (!renameModuleTitle.trim()) { setRenamingModuleId(null); return }
    const { error } = await supabase.from('course_modules').update({ title: renameModuleTitle.trim() } as any).eq('id', moduleId)
    if (error) {
      toast({ title: 'Error', description: 'Failed to rename module', variant: 'destructive' })
    } else {
      toast({ title: 'Module renamed' })
      await fetchData()
    }
    setRenamingModuleId(null)
  }

  const courseCollision: CollisionDetection = (args) => {
    const isModule = String(args.active.id).startsWith('module-drag-')
    const mods = args.droppableContainers.filter(c => String(c.id).startsWith('module-drag-'))
    if (isModule) return closestCenter({ ...args, droppableContainers: mods })
    const lessons = args.droppableContainers.filter(c => !String(c.id).startsWith('module-drag-'))
    const hitLesson = pointerWithin({ ...args, droppableContainers: lessons })
    if (hitLesson.length) return hitLesson
    const hitMod = pointerWithin({ ...args, droppableContainers: mods })
    if (hitMod.length) return hitMod
    return closestCenter({ ...args, droppableContainers: lessons })
  }

  const handleLessonDragEnd = async (event: DragEndEvent) => {
    setActiveDragLessonId(null)
    setOverLessonId(null)
    setDragType(null)
    const { active, over } = event
    if (!over) return

    const lessonId = active.id as string
    // Find source module
    const srcMod = modules.find(m => m.lessons.some(l => l.id === lessonId))
    if (!srcMod) return

    // Determine target: could be a lesson id or a module droppable id (prefixed)
    const overId = over.id as string
    let destModId: string | null = null
    let destIndex = 0

    // Check if dropped over another lesson
    const destModByLesson = modules.find(m => m.lessons.some(l => l.id === overId))
    if (destModByLesson) {
      destModId = destModByLesson.id
      destIndex = destModByLesson.lessons.findIndex(l => l.id === overId)
      const activeTop = active.rect.current.translated?.top
      const overMidpoint = over.rect.top + over.rect.height / 2
      if (typeof activeTop === 'number' && activeTop + (active.rect.current.initial?.height ?? 0) / 2 > overMidpoint) {
        destIndex += 1
      }
    } else if (overId.startsWith('droppable-module-') || overId.startsWith('module-drag-')) {
      // Dropped on a module (header or empty zone): append to end
      destModId = overId.replace('droppable-module-', '').replace('module-drag-', '')
      const destMod = modules.find(m => m.id === destModId)
      destIndex = destMod ? destMod.lessons.length : 0
    }

    if (!destModId) return

    // Same module reorder
    if (srcMod.id === destModId) {
      const srcIndex = srcMod.lessons.findIndex(l => l.id === lessonId)
      const adjustedIndex = destIndex > srcIndex ? destIndex - 1 : destIndex
      if (srcIndex === adjustedIndex) return
      const reordered = arrayMove(srcMod.lessons, srcIndex, adjustedIndex)
      // Optimistic update
      setModules(prev => prev.map(m => m.id === srcMod.id ? { ...m, lessons: reordered } : m))
      // Persist
      await Promise.all(reordered.map((l, idx) =>
        supabase.from('course_videos').update({ order_index: idx } as any).eq('id', l.id)
      ))
    } else {
      // Cross-module move
      const realDestModId = destModId === '__uncategorized' ? null : destModId
      const realSrcModId = srcMod.id === '__uncategorized' ? null : srcMod.id

      // Optimistic update
      const lesson = srcMod.lessons.find(l => l.id === lessonId)
      const destMod = modules.find(m => m.id === destModId)
      if (!lesson || !destMod) return
      const newSrcLessons = srcMod.lessons.filter(l => l.id !== lessonId)
      const newDestLessons = [...destMod.lessons]
      newDestLessons.splice(destIndex, 0, { ...lesson, module_id: realDestModId })

      setModules(prev => prev.map(m => {
        if (m.id === srcMod.id) return { ...m, lessons: newSrcLessons }
        if (m.id === destModId) return { ...m, lessons: newDestLessons }
        return m
      }))

      // Open destination module
      setOpenModules(prev => { const next = new Set(prev); next.add(destModId); return next })

      // Persist: update module_id and order
      await supabase.from('course_videos').update({ module_id: realDestModId, order_index: destIndex } as any).eq('id', lessonId)
      // Reorder destination
      await Promise.all(newDestLessons.map((l, idx) =>
        supabase.from('course_videos').update({ order_index: idx } as any).eq('id', l.id)
      ))
      // Reorder source
      await Promise.all(newSrcLessons.map((l, idx) =>
        supabase.from('course_videos').update({ order_index: idx } as any).eq('id', l.id)
      ))
    }

    toast({ title: 'Lesson moved' })
  }

  const handleModuleDragEnd = async (event: DragEndEvent) => {
    setActiveDragModuleId(null)
    setOverModuleId(null)
    setDragType(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const activeModId = (active.id as string).replace('module-drag-', '')
    const overModId = (over.id as string).replace('module-drag-', '')

    const oldIndex = modules.findIndex(m => m.id === activeModId)
    const newIndex = modules.findIndex(m => m.id === overModId)
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return

    const reordered = arrayMove(modules, oldIndex, newIndex)
    setModules(reordered)

    // Persist new order (skip __uncategorized)
    const updates = reordered
      .filter(m => m.id !== '__uncategorized')
      .map((mod, idx) =>
        supabase.from('course_modules').update({ order_index: idx } as any).eq('id', mod.id)
      )
    await Promise.all(updates)
    toast({ title: 'Module reordered' })
  }

  const cancelEditingLesson = () => {
    setIsEditingLesson(false)
  }

  const saveLesson = async () => {
    if (!selectedLesson || !editTitle.trim()) return
    setEditSaving(true)
    const { error } = await supabase.from('course_videos').update({
      title: editTitle.trim(),
      description: editContent.trim() || null,
      content: editContent.trim() || null,
      video_url: editVideoUrl.trim() || null,
      required_programs: editRequiredPrograms,
    } as any).eq('id', selectedLesson.id)
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } else {
      toast({ title: 'Lesson updated' })
      setIsEditingLesson(false)
      fetchData()
    }
    setEditSaving(false)
  }

  const deleteLesson = async () => {
    if (!selectedLesson) return
    setEditDeleting(true)
    const { error } = await supabase.from('course_videos').delete().eq('id', selectedLesson.id)
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } else {
      toast({ title: 'Lesson deleted' })
      setIsEditingLesson(false)
      selectLesson(null)
      fetchData()
    }
    setEditDeleting(false)
  }

  const fetchData = useCallback(async () => {
    if (!courseId) return
    if (initialLoad) setLoading(true)

    const [courseRes, modulesRes, lessonsRes, completionsRes] = await Promise.all([
      supabase.from('courses').select('*').eq('id', courseId).single(),
      supabase.from('course_modules').select('*').eq('course_id', courseId).order('order_index'),
      supabase.from('course_videos').select('*').eq('course_id', courseId).order('order_index'),
      user?.id
        ? supabase.from('lesson_completions').select('lesson_id').eq('course_id', courseId).eq('user_id', user.id)
        : Promise.resolve({ data: [] }),
    ])

    if (courseRes.error) {
      toast({ title: 'Error', description: 'Course not found', variant: 'destructive' })
      navigate('/classroom')
      return
    }

    setCourse(courseRes.data)

    const completedIds = new Set((completionsRes.data || []).map((c: any) => c.lesson_id))
    const allLessons: Lesson[] = (lessonsRes.data || []).map((l: any) => ({
      ...l,
      completed: completedIds.has(l.id),
    }))

    const mods: Module[] = (modulesRes.data || []).map((m: any) => ({
      ...m,
      lessons: allLessons.filter(l => l.module_id === m.id).sort((a, b) => (a.order_index || 0) - (b.order_index || 0)),
    }))

    const orphanLessons = allLessons.filter(l => !l.module_id)
    if (orphanLessons.length) {
      mods.unshift({ id: '__uncategorized', title: 'START HERE', description: null, order_index: -1, lessons: orphanLessons })
    }

    setModules(mods)
    setTotalLessons(allLessons.length)

    const completedCount = allLessons.filter(l => l.completed).length
    setProgressPercent(allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0)

    // Preserve selected lesson using ref
    const currentLessonId = selectedLessonIdRef.current
    if (currentLessonId) {
      const updated = allLessons.find(l => l.id === currentLessonId)
      if (updated) {
        setSelectedLesson(updated)
        // Ensure the module containing this lesson is open
        const parentMod = mods.find(m => m.lessons.some(l => l.id === currentLessonId))
        if (parentMod) {
          setOpenModules(prev => {
            const next = new Set(prev)
            next.add(parentMod.id)
            return next
          })
        }
      } else {
        // Lesson was deleted, select first available
        if (allLessons.length > 0) {
          selectLesson(allLessons[0])
          if (mods.length > 0) setOpenModules(new Set([mods[0].id]))
        } else {
          selectLesson(null)
        }
      }
    } else if (allLessons.length > 0) {
      selectLesson(allLessons[0])
      if (mods.length > 0) setOpenModules(new Set([mods[0].id]))
    }

    setLoading(false)
    setInitialLoad(false)
  }, [courseId, user?.id])

  useEffect(() => { fetchData() }, [fetchData])

  useEffect(() => {
    if (!selectedLesson) { setLinkedSops([]); return }
    supabase
      .from('course_resources')
      .select('*')
      .eq('lesson_id', selectedLesson.id)
      .order('order_index')
      .then(({ data }) => setResources(data || []))

    // Fetch linked SOPs, filtered by user program access
    ;(async () => {
      const { data } = await supabase
        .from('sop_lesson_links' as any)
        .select('sop_id, link_type, sops(id, title, program_tags)')
        .eq('lesson_id', selectedLesson.id)
      const rows = (data || []) as any[]
      const accessible = rows
        .filter(r => r.sops)
        .filter(r => {
          if (isAdminOrOwner) return true
          const tags: string[] = r.sops.program_tags || []
          return tags.length === 0 || tags.some((t: string) => userPrograms.includes(t as ProgramCode))
        })
        .map(r => ({ id: r.sops.id, title: r.sops.title, link_type: r.link_type }))
      setLinkedSops(accessible)
    })()
  }, [selectedLesson?.id, isAdminOrOwner, userPrograms.join(',')])

  const moduleRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const toggleModule = (id: string) => {
    setOpenModules(prev => {
      const isOpen = prev.has(id)
      // Exclusive open: closing collapses all; opening closes all others
      const next = isOpen ? new Set<string>() : new Set<string>([id])
      if (!isOpen) {
        setTimeout(() => {
          const el = moduleRefs.current[id]
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 60)
      }
      return next
    })
  }


  const toggleCompletion = async (lesson: Lesson) => {
    if (!user?.id || !courseId) return
    if (lesson.completed) {
      await supabase.from('lesson_completions').delete().eq('user_id', user.id).eq('lesson_id', lesson.id)
    } else {
      await supabase.from('lesson_completions').insert({ user_id: user.id, lesson_id: lesson.id, course_id: courseId })
    }
    fetchData()
  }


  const handleAddLessonInline = async (moduleId: string | null) => {
    if (!courseId) return

    const resolvedModuleId = moduleId === '__uncategorized' ? null : moduleId
    setAddingLessonModuleId(moduleId ?? '__uncategorized')

    try {
      let orderQuery = supabase
        .from('course_videos')
        .select('order_index')
        .eq('course_id', courseId)

      orderQuery = resolvedModuleId
        ? orderQuery.eq('module_id', resolvedModuleId)
        : orderQuery.is('module_id', null)

      const { data: existingOrder, error: orderError } = await orderQuery
        .order('order_index', { ascending: false })
        .limit(1)

      if (orderError) throw orderError

      const nextOrder = (existingOrder?.[0]?.order_index ?? -1) + 1

      const { data: createdLesson, error: insertError } = await supabase
        .from('course_videos')
        .insert({
          course_id: courseId,
          module_id: resolvedModuleId,
          title: 'New Lesson',
          description: null,
          content: null,
          video_url: null,
          video_type: 'embed',
          order_index: nextOrder,
          created_by: user?.id,
          community_ids: [],
        } as any)
        .select('*')
        .single()

      if (insertError || !createdLesson) {
        throw insertError || new Error('Could not create lesson')
      }

      const lessonForEditing: Lesson = {
        ...createdLesson,
        completed: false,
        community_ids: createdLesson.community_ids || [],
      }

      selectLesson(lessonForEditing)
      setEditTitle(lessonForEditing.title)
      setEditVideoUrl(lessonForEditing.video_url || '')
      setEditContent(lessonForEditing.content || lessonForEditing.description || '')
      setResources([])
      setMobileView('lesson')
      setIsEditingLesson(true)

      if (moduleId) {
        setOpenModules(prev => {
          const next = new Set(prev)
          next.add(moduleId)
          return next
        })
      }

      toast({ title: 'Lesson created' })
      await fetchData()
    } catch (error: any) {
      toast({ title: 'Error', description: error?.message || 'Could not create lesson', variant: 'destructive' })
    } finally {
      setAddingLessonModuleId(null)
    }
  }

  const handleSelectLesson = (lesson: Lesson) => {
    selectLesson(lesson)
    setMobileView('lesson')
  }

  // Determine whether the currently selected lesson is locked for this user
  const selectedLessonLocked = useMemo(() => {
    if (!selectedLesson) return false
    const parentModule = modules.find(m => m.lessons.some(l => l.id === selectedLesson.id))
    if (parentModule && isProgramLocked(parentModule.required_programs)) return true
    return isProgramLocked((selectedLesson as any).required_programs)
  }, [selectedLesson, modules, isProgramLocked])

  // Booking widget is a plain iframe embed — no external script needed




  const getEmbedUrl = (url: string | null) => {
    if (!url) return null
    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`
    const loomMatch = url.match(/loom\.com\/share\/([a-zA-Z0-9]+)/)
    if (loomMatch) return `https://www.loom.com/embed/${loomMatch[1]}`
    const fathomMatch = url.match(/fathom\.video\/share\/([a-zA-Z0-9_-]+)/)
    if (fathomMatch) return `https://fathom.video/embed/${fathomMatch[1]}`
    // Tella.tv
    if (url.includes("tella.tv")) {
      if (url.includes("/embed")) return url
      const tellaMatch = url.match(/tella\.tv\/(?:video|share)\/([a-zA-Z0-9_-]+)/)
      if (tellaMatch) return `https://www.tella.tv/video/${tellaMatch[1]}/embed`
    }
    return url
  }

  const getAllLessons = () => modules.flatMap(m => m.lessons)

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] gap-0">
        <div className="hidden md:flex w-72 border-r p-4 space-y-4 flex-col">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3 w-full" />
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-8 w-full" />)}
        </div>
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="hidden lg:flex w-72 border-l p-4 space-y-4 flex-col">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      </div>
    )
  }

  const allLessons = getAllLessons()
  const completedCount = allLessons.filter(l => l.completed).length
  const totalSeconds = allLessons.reduce((sum, l) => sum + (l.duration_seconds || 0), 0)
  const totalHours = Math.floor(totalSeconds / 3600)
  const totalMins = Math.round((totalSeconds % 3600) / 60)
  const totalDurationLabel = totalSeconds > 0
    ? totalHours > 0
      ? `${totalHours}h ${totalMins}m total`
      : `${totalMins} min total`
    : null

  // ── LEFT SIDEBAR (shared between desktop & mobile module list)
  const ModuleList = () => (
    <div className="flex flex-col h-full">
      {/* Back + Course title */}
      <div className="p-4 border-b border-border space-y-3">
        <button
          onClick={() => navigate('/classroom')}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back to courses
        </button>
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Course</p>
          <h2 className="font-bold text-sm leading-snug" style={{ color: '#290a52' }}>{course?.title}</h2>
          {totalDurationLabel && (
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1">
              <Clock className="h-3 w-3" /> {totalDurationLabel} of video
            </p>
          )}
        </div>
        {isAdminOrOwner && (
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 -ml-2" onClick={() => setShowEditCourse(true)}>
            <Pencil className="h-3 w-3" /> Edit Course
          </Button>
        )}
        {/* Progress */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{completedCount}/{totalLessons} lessons</span>
            <span>{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} className="h-1.5" />
        </div>
      </div>

      {/* Module / Lesson list */}
      <ScrollArea className="flex-1">
        <DndContext
          sensors={dndSensors}
          collisionDetection={courseCollision}
          onDragStart={(e) => {
            const id = e.active.id as string
            // Determine if dragging a module or a lesson
            if (id.startsWith('module-drag-')) {
              setDragType('module')
              setActiveDragModuleId(id.replace('module-drag-', ''))
            } else {
              setDragType('lesson')
              setActiveDragLessonId(id)
            }
          }}
          onDragOver={(e) => {
             if (e.active.id !== e.over?.id && !String(e.active.id).startsWith('module-drag-')) {
               setOverLessonId(e.over?.id as string || null)
               if (e.over && !String(e.over.id).startsWith('module-drag-')) {
                 const activeTop = e.active.rect.current.translated?.top
                 const midpoint = e.over.rect.top + e.over.rect.height / 2
                 setLessonDropPosition(typeof activeTop === 'number' && activeTop + (e.active.rect.current.initial?.height ?? 0) / 2 > midpoint ? 'after' : 'before')
               }
             } else if (String(e.active.id).startsWith('module-drag-')) {
              const overId = e.over?.id as string || null
              setOverModuleId(overId?.startsWith('module-drag-') ? overId.replace('module-drag-', '') : null)
            }
          }}
           onDragMove={(e) => {
             if (String(e.active.id).startsWith('module-drag-') || !e.over || String(e.over.id).startsWith('module-drag-')) return
             const activeTop = e.active.rect.current.translated?.top
             if (typeof activeTop === 'number') {
               const midpoint = e.over.rect.top + e.over.rect.height / 2
               setLessonDropPosition(activeTop + (e.active.rect.current.initial?.height ?? 0) / 2 > midpoint ? 'after' : 'before')
             }
           }}
          onDragEnd={(e) => {
             if (String(e.active.id).startsWith('module-drag-')) {
              handleModuleDragEnd(e)
            } else {
              handleLessonDragEnd(e)
            }
          }}
           onDragCancel={() => {
             setActiveDragLessonId(null)
             setActiveDragModuleId(null)
             setOverLessonId(null)
             setOverModuleId(null)
             setDragType(null)
           }}
        >
        <SortableContext items={modules.filter(m => m.id !== '__uncategorized').map(m => `module-drag-${m.id}`)} strategy={verticalListSortingStrategy}>
        <div className="py-2">
          {modules.map((mod, modIdx) => {
            let lessonCounter = 0
            for (let i = 0; i < modIdx; i++) lessonCounter += modules[i].lessons.length
            const isModuleDragging = activeDragModuleId === mod.id
            const showModuleDropBefore = dragType === 'module' && overModuleId === mod.id && mod.id !== '__uncategorized' && activeDragModuleId !== mod.id
            const isDraggableModule = isAdminOrOwner && mod.id !== '__uncategorized'
            const moduleLocked = isProgramLocked(mod.required_programs)
            const moduleLockText = lockLabel(mod.required_programs)


            return (
              <SortableModuleWrapper key={mod.id} moduleId={mod.id} disabled={!isDraggableModule} isDragging={isModuleDragging}>
                {({ attributes: modAttrs, listeners: modListeners }) => (
                  <>
                {showModuleDropBefore && (
                  <div className="relative h-0 w-full z-20">
                    <div className="absolute left-2 right-2 top-0 h-[3px] rounded-full" style={{ backgroundColor: '#ffb500' }}>
                      <div className="absolute -left-1 -top-[3px] w-[9px] h-[9px] rounded-full" style={{ backgroundColor: '#ffb500' }} />
                      <div className="absolute -right-1 -top-[3px] w-[9px] h-[9px] rounded-full" style={{ backgroundColor: '#ffb500' }} />
                    </div>
                  </div>
                )}
                <div ref={(el) => { moduleRefs.current[mod.id] = el }} className={cn('scroll-mt-20', dragType === 'lesson' && overLessonId === `module-drag-${mod.id}` && activeDragLessonId && 'bg-accent/10 ring-2 ring-inset ring-accent rounded-sm')}>
                <Collapsible open={openModules.has(mod.id)} onOpenChange={() => toggleModule(mod.id)}>

                {renamingModuleId === mod.id ? (
                  <div className="flex items-center gap-1 px-4 py-2">
                    <Input
                      value={renameModuleTitle}
                      onChange={e => setRenameModuleTitle(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') handleRenameModule(mod.id); if (e.key === 'Escape') setRenamingModuleId(null) }}
                      autoFocus
                      className="h-7 text-xs flex-1"
                    />
                    <Button size="sm" className="h-7 px-2 text-xs" style={{ backgroundColor: '#ffb500', color: '#290a52' }} onClick={() => handleRenameModule(mod.id)}>Save</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setRenamingModuleId(null)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-accent/40 transition-colors text-left group/mod">
                  <div className="flex items-center gap-1.5">
                    {isDraggableModule && (
                      <div
                        {...modAttrs}
                        {...modListeners}
                        className="cursor-grab active:cursor-grabbing opacity-0 group-hover/mod:opacity-100 transition-opacity"
                        onClick={e => e.stopPropagation()}
                      >
                        <GripVertical className="h-3 w-3 text-muted-foreground" />
                      </div>
                    )}
                    <span style={{ color: '#290a52', opacity: moduleLocked ? 0.7 : 1 }} className="flex items-center gap-1.5">
                      {moduleLocked && <Lock className="h-3 w-3" />}
                      {mod.title}
                    </span>

                  </div>
                  <div className="flex items-center gap-1">
                    {isAdminOrOwner && mod.id !== '__uncategorized' && (
                      <button
                        onClick={e => { e.stopPropagation(); setRenamingModuleId(mod.id); setRenameModuleTitle(mod.title) }}
                        className="opacity-0 group-hover/mod:opacity-100 transition-opacity p-1 rounded hover:bg-accent"
                        title="Rename"
                      >
                        <Pencil className="h-3 w-3 text-muted-foreground" />
                      </button>
                    )}
                    {isAdminOrOwner && mod.id !== '__uncategorized' && (
                      <button
                        onClick={e => { e.stopPropagation(); setRestrictModule(mod) }}
                        className="opacity-0 group-hover/mod:opacity-100 transition-opacity p-1 rounded hover:bg-accent"
                        title="Restrict to programs"
                      >
                        <Shield className="h-3 w-3 text-muted-foreground" />
                      </button>
                    )}
                    {isAdminOrOwner && mod.id !== '__uncategorized' && (
                      <button
                        onClick={e => { e.stopPropagation(); setDeleteModuleTarget(mod) }}
                        className="opacity-0 group-hover/mod:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10"
                        title="Delete module"
                        aria-label="Delete module"
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </button>
                    )}
                    <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 transition-transform text-muted-foreground', openModules.has(mod.id) && 'rotate-180')} />
                  </div>
                </CollapsibleTrigger>
                )}
                <CollapsibleContent>
                  <SortableContext items={mod.lessons.map(l => l.id)} strategy={verticalListSortingStrategy}>
                    {mod.lessons.map((lesson, idx) => {
                      const globalIdx = lessonCounter + idx + 1
                      const isOver = overLessonId === lesson.id && activeDragLessonId !== lesson.id && dragType === 'lesson'
                      const lessonLocked = moduleLocked || isProgramLocked(lesson.required_programs)
                      const lockText = moduleLocked ? moduleLockText : lockLabel(lesson.required_programs)
                      return (
                        <SortableLessonItem
                          key={lesson.id}
                          lesson={lesson}
                          globalIdx={globalIdx}
                          isSelected={selectedLesson?.id === lesson.id}
                          isAdminOrOwner={isAdminOrOwner}
                          showDropBefore={isOver && lessonDropPosition === 'before'}
                          showDropAfter={isOver && lessonDropPosition === 'after'}
                          isLocked={lessonLocked}
                          lockTooltip={lockText ? `Available to ${lockText}` : undefined}
                          onSelect={handleSelectLesson}
                          onEdit={(l) => { handleSelectLesson(l); setTimeout(startEditingLesson, 50) }}
                        />
                      )
                    })}
                  </SortableContext>
                  {/* Empty module drop zone */}
                  {mod.lessons.length === 0 && isAdminOrOwner && (
                    <div
                      data-droppable-module={mod.id}
                       className={cn('px-4 py-3 text-[10px] text-muted-foreground text-center italic border border-dashed border-border/50 mx-3 my-1 rounded', dragType === 'lesson' && overLessonId === `module-drag-${mod.id}` && 'border-accent bg-accent/15 text-foreground')}
                    >
                      Drop lessons here
                    </div>
                  )}
                  {isAdminOrOwner && mod.id !== '__uncategorized' && (
                    <button
                      onClick={() => handleAddLessonInline(mod.id)}
                      disabled={addingLessonModuleId === mod.id}
                      className="px-4 py-2 text-xs text-muted-foreground hover:text-foreground w-full text-left flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="text-base leading-none">+</span>
                      {addingLessonModuleId === mod.id ? 'Adding...' : 'Add lesson'}
                    </button>
                  )}
                </CollapsibleContent>
              </Collapsible>
                </div>

                  </>
                )}
              </SortableModuleWrapper>
            )
          })}
          {isAdminOrOwner && (
            <button
              onClick={() => setShowAddModule(true)}
              className="px-4 py-3 text-xs text-muted-foreground hover:text-foreground w-full text-left flex items-center gap-1"
            >
              <span className="text-base leading-none">+</span> Add module
            </button>
          )}
        </div>
        </SortableContext>
        <DragOverlay>
          {dragType === 'lesson' && activeDragLessonId && (() => {
            const lesson = modules.flatMap(m => m.lessons).find(l => l.id === activeDragLessonId)
            if (!lesson) return null
            return (
               <div className="bg-background border-2 border-accent rounded-md shadow-lg px-4 py-2 text-xs font-medium text-foreground pointer-events-none">
                {lesson.title}
              </div>
            )
          })()}
          {dragType === 'module' && activeDragModuleId && (() => {
            const mod = modules.find(m => m.id === activeDragModuleId)
            if (!mod) return null
            return (
              <div className="bg-background border border-border rounded-md shadow-lg px-4 py-2 text-xs font-bold uppercase tracking-wider opacity-90" style={{ color: '#290a52' }}>
                {mod.title} ({mod.lessons.length} lessons)
              </div>
            )
          })()}
        </DragOverlay>
        </DndContext>
      </ScrollArea>
    </div>
  )

  // ── LESSON CONTENT (shared) — view vs inline-edit
  const LessonContent = () => {
    if (isEditingLesson && selectedLesson && isAdminOrOwner) {
      // ── INLINE EDIT MODE ──
      return (
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto">
            <div className="w-full px-4 md:px-6 py-6 space-y-5 pb-24">
              <button
                onClick={() => { setMobileView('modules'); cancelEditingLesson() }}
                className="md:hidden flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to modules
              </button>

              {/* Editable Title - displayed inline like in view mode */}
              <input
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="Lesson title"
                className="w-full text-xl md:text-2xl font-bold bg-transparent border-none outline-none focus:outline-none text-foreground placeholder:text-muted-foreground"
                style={{ color: '#290a52' }}
              />

              {/* Video: Upload or URL input */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    value={editVideoUrl}
                    onChange={e => setEditVideoUrl(e.target.value)}
                    placeholder="Video URL (YouTube, Vimeo, Loom, Fathom, or direct link)"
                    className="text-sm flex-1"
                    disabled={videoUploading}
                  />
                  <span className="text-xs text-muted-foreground shrink-0">or</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs gap-1.5 shrink-0"
                    disabled={videoUploading}
                    onClick={() => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = 'video/mp4,video/webm,video/quicktime,video/x-msvideo'
                      input.onchange = async (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0]
                        if (!file) return
                        const maxVideoSize = 5 * 1024 * 1024 * 1024 // 5GB (bucket limit)
                        if (file.size > maxVideoSize) {
                          toast({
                            title: 'File too large',
                            description: 'Maximum video size is 5GB. For larger files, use a hosted video URL (YouTube, Vimeo, Loom).',
                            variant: 'destructive'
                          })
                          return
                        }
                        // Instantly show local preview so user isn't blocked
                        const localPreviewUrl = URL.createObjectURL(file)
                        setEditVideoUrl(localPreviewUrl)
                        toast({ title: 'Video loaded — uploading in background…' })

                        // Upload in background
                        setVideoUploading(true)
                        setUploadProgress(0)
                        ;(async () => {
                          try {
                            const ext = file.name.split('.').pop() || 'mp4'
                            const path = `lessons/${courseId}/${Date.now()}.${ext}`
                            const { data: { session } } = await supabase.auth.getSession()
                            const token = session?.access_token
                            const SUPABASE_URL = 'https://tbofkvyezmpovoezjyyl.supabase.co'
                            const uploadUrl = `${SUPABASE_URL}/storage/v1/object/documents/${path}`

                            await new Promise<void>((resolve, reject) => {
                              const xhr = new XMLHttpRequest()
                              uploadXhrRef.current = xhr
                              xhr.open('POST', uploadUrl, true)
                              xhr.setRequestHeader('Authorization', `Bearer ${token}`)
                              xhr.setRequestHeader('x-upsert', 'true')
                              xhr.upload.onprogress = (e) => {
                                if (e.lengthComputable) {
                                  setUploadProgress(Math.round((e.loaded / e.total) * 100))
                                }
                              }
                              xhr.onload = () => {
                                uploadXhrRef.current = null
                                if (xhr.status >= 200 && xhr.status < 300) resolve()
                                else reject(new Error(xhr.responseText || xhr.statusText))
                              }
                              xhr.onerror = () => { uploadXhrRef.current = null; reject(new Error('Network error during upload')) }
                              xhr.onabort = () => { uploadXhrRef.current = null; reject(new Error('Upload cancelled')) }
                              xhr.send(file)
                            })

                            const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path)
                            setEditVideoUrl(urlData.publicUrl)
                            URL.revokeObjectURL(localPreviewUrl)
                            toast({ title: 'Video uploaded successfully' })
                          } catch (err: any) {
                            const rawMessage = err?.message || 'Could not upload video'
                            if (rawMessage === 'Upload cancelled') {
                              toast({ title: 'Upload cancelled' })
                              setEditVideoUrl('')
                              URL.revokeObjectURL(localPreviewUrl)
                            } else {
                              const normalizedMessage = String(rawMessage).toLowerCase()
                              const description =
                                normalizedMessage.includes('too large') ||
                                normalizedMessage.includes('entity too large') ||
                                normalizedMessage.includes('payload')
                                  ? 'Upload failed due storage size limits. Try a smaller file or use a hosted video URL (YouTube, Vimeo, Loom).'
                                  : rawMessage
                              toast({ title: 'Upload failed', description, variant: 'destructive' })
                              setEditVideoUrl('')
                              URL.revokeObjectURL(localPreviewUrl)
                            }
                          } finally {
                            setVideoUploading(false)
                            setUploadProgress(0)
                          }
                        })()
                      }
                      input.click()
                    }}
                  >
                    {videoUploading ? (
                      <>Uploading...</>
                    ) : (
                      <><Play className="h-3.5 w-3.5" /> Upload Video</>
                    )}
                  </Button>
                </div>
                {videoUploading && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Progress value={uploadProgress} className="h-2 flex-1" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                        onClick={() => {
                          if (uploadXhrRef.current) {
                            uploadXhrRef.current.abort()
                          }
                        }}
                      >
                        <X className="h-3.5 w-3.5 mr-1" /> Cancel
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground text-right">{uploadProgress}%</p>
                  </div>
                )}
              </div>

              {/* Video Preview - shown inline like view mode */}
              {editVideoUrl?.trim() && (
                <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-lg group">
                  {(() => {
                    const embedUrl = getEmbedUrl(editVideoUrl.trim())
                    if (embedUrl && (embedUrl.includes('embed') || embedUrl.includes('player'))) {
                      return (
                        <iframe
                          src={embedUrl}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      )
                    }
                    return <video src={editVideoUrl.trim()} controls className="w-full h-full" />
                  })()}
                  {/* Delete / Replace overlay buttons */}
                  {!videoUploading && (
                    <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-8 text-xs gap-1 bg-background/80 backdrop-blur-sm hover:bg-background/95 shadow-md"
                        onClick={() => {
                          const input = document.createElement('input')
                          input.type = 'file'
                          input.accept = 'video/mp4,video/webm,video/quicktime,video/x-msvideo'
                          input.onchange = () => {
                            const file = input.files?.[0]
                            if (!file) return
                            // Trigger the same upload flow by simulating
                            const localPreviewUrl = URL.createObjectURL(file)
                            setEditVideoUrl(localPreviewUrl)
                            toast({ title: 'Video replaced — uploading in background…' })
                            setVideoUploading(true)
                            setUploadProgress(0)
                            ;(async () => {
                              try {
                                const ext = file.name.split('.').pop() || 'mp4'
                                const path = `lessons/${courseId}/${Date.now()}.${ext}`
                                const { data: { session } } = await supabase.auth.getSession()
                                const token = session?.access_token
                                const SUPABASE_URL = 'https://tbofkvyezmpovoezjyyl.supabase.co'
                                const uploadUrl = `${SUPABASE_URL}/storage/v1/object/documents/${path}`
                                await new Promise<void>((resolve, reject) => {
                                  const xhr = new XMLHttpRequest()
                                  uploadXhrRef.current = xhr
                                  xhr.open('POST', uploadUrl, true)
                                  xhr.setRequestHeader('Authorization', `Bearer ${token}`)
                                  xhr.setRequestHeader('x-upsert', 'true')
                                  xhr.upload.onprogress = (e) => {
                                    if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100))
                                  }
                                  xhr.onload = () => { uploadXhrRef.current = null; xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.responseText || xhr.statusText)) }
                                  xhr.onerror = () => { uploadXhrRef.current = null; reject(new Error('Network error')) }
                                  xhr.onabort = () => { uploadXhrRef.current = null; reject(new Error('Upload cancelled')) }
                                  xhr.send(file)
                                })
                                const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path)
                                setEditVideoUrl(urlData.publicUrl)
                                URL.revokeObjectURL(localPreviewUrl)
                                toast({ title: 'Video replaced successfully' })
                              } catch (err: any) {
                                if (err?.message !== 'Upload cancelled') {
                                  toast({ title: 'Upload failed', description: err?.message, variant: 'destructive' })
                                }
                                setEditVideoUrl('')
                                URL.revokeObjectURL(localPreviewUrl)
                              } finally {
                                setVideoUploading(false)
                                setUploadProgress(0)
                              }
                            })()
                          }
                          input.click()
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Replace
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-8 text-xs gap-1 shadow-md"
                        onClick={() => {
                          if (editVideoUrl.startsWith('blob:')) URL.revokeObjectURL(editVideoUrl)
                          setEditVideoUrl('')
                          toast({ title: 'Video removed' })
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Rich text editor with toolbar for content/description */}
              <LessonRichTextEditor content={editContent} onChange={setEditContent} />

              <div className="pt-2 border-t border-border">
                <ProgramRestrictPicker
                  value={editRequiredPrograms}
                  onChange={setEditRequiredPrograms}
                  helper="Selected programs will be the only ones who can open this lesson. Leave empty to inherit from the module."
                />
              </div>

              {/* Linked SOPs */}
              {linkedSops.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Linked SOPs</h3>
                  <div className="space-y-1.5">
                    {linkedSops.map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => navigate(`/sops/${s.id}`)}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/40 hover:bg-muted/70 border border-transparent hover:border-border transition-all text-left"
                      >
                        <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-background shadow-sm border border-border shrink-0">
                          <FileBox className="h-4 w-4" style={{ color: '#290a52' }} />
                        </div>
                        <span className="text-sm font-medium text-foreground flex-1 truncate">{s.title}</span>
                        {s.link_type === 'auto' && (
                          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Auto</span>
                        )}
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </div>
              )}


              {/* Resources */}
              {resources.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Resources</h3>
                  <div className="space-y-1.5">
                    {resources.map(res => (
                      <div key={res.id} className="group flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/40 hover:bg-muted/70 border border-transparent hover:border-border transition-all duration-200">
                        <a
                          href={res.url || res.file_path || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 flex-1 min-w-0"
                        >
                          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-background shadow-sm border border-border shrink-0">
                            {res.resource_type === 'pdf'
                              ? <FileText className="h-4 w-4 text-destructive" />
                              : res.resource_type === 'file'
                              ? <Download className="h-4 w-4 text-muted-foreground" />
                              : <LinkIcon className="h-4 w-4 text-accent" />
                            }
                          </div>
                          <span className="text-sm font-medium text-foreground flex-1 truncate">{res.title}</span>
                        </a>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          onClick={(e) => { e.stopPropagation(); setEditingResource(res) }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button variant="outline" size="sm" className="text-xs gap-1" onClick={() => setShowAddResource(true)}>
                + Add Resource
              </Button>
            </div>
          </div>

          {/* Sticky bottom action bar */}
          <div className="shrink-0 border-t border-border bg-background px-4 md:px-6 py-3">
            <div className="w-full flex items-center justify-end gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={editDeleting} className="gap-1.5 text-xs">
                    <Trash2 className="h-3.5 w-3.5" />
                    {editDeleting ? 'Deleting...' : 'Delete'}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this lesson?</AlertDialogTitle>
                    <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={deleteLesson} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button variant="outline" size="sm" className="text-xs" onClick={cancelEditingLesson}>
                Cancel
              </Button>
              <Button size="sm" className="text-xs bg-[#ffb500] hover:bg-[#ffb500]/90 text-primary-foreground" onClick={saveLesson} disabled={editSaving || !editTitle.trim()}>
                {editSaving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        </div>
      )
    }

    // ── VIEW MODE ──
    if (selectedLessonLocked && !isAdminOrOwner) {
      return (
        <div className="relative w-full min-h-full">
          <button
            onClick={() => setMobileView('modules')}
            className="md:hidden flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors px-4 pt-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to modules
          </button>
          {/* Blurred placeholder backdrop */}
          <div className="absolute inset-0 pointer-events-none select-none" aria-hidden>
            <div className="w-full h-full px-4 md:px-6 py-6 space-y-6 blur-md opacity-60">
              <div className="w-full aspect-video bg-muted rounded-xl" />
              <div className="h-6 w-2/3 bg-muted rounded" />
              <div className="h-4 w-full bg-muted rounded" />
              <div className="h-4 w-5/6 bg-muted rounded" />
              <div className="h-4 w-4/6 bg-muted rounded" />
            </div>
          </div>
          {/* Booking overlay (same single booking call used in onboarding) */}
          <div className="relative z-10 w-full max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-4">
            <div className="rounded-2xl border border-border bg-card shadow-xl p-5 md:p-6 space-y-4 text-center">
              <div className="mx-auto w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: '#290a52' }}>
                <Lock className="h-5 w-5" style={{ color: '#ffb500' }} />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: '#290a52' }}>This lesson is locked</h2>
                <p className="text-sm text-muted-foreground mt-1">Book a call to unlock access to this program.</p>
              </div>
              <iframe
                src="https://api.leadconnectorhq.com/widget/booking/57gmsk4ehRnukpLdEFxH"
                style={{ width: '100%', border: 'none', overflow: 'hidden', minHeight: '700px' }}
                scrolling="no"
                title="Book a call"
              />
            </div>
          </div>

        </div>
      )
    }

    return (
      <div className="w-full px-4 md:px-6 py-6 space-y-6">
        {/* Mobile back button */}
        <button
          onClick={() => setMobileView('modules')}
          className="md:hidden flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to modules
        </button>


        {/* Video Player */}
        {selectedLesson?.video_url === WALKTHROUGH_VIDEO_URL ? (
          <WalkthroughLessonVideo ref={lessonVideoRef} />
        ) : selectedLesson?.video_url ? (
          <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-lg">
            {(getEmbedUrl(selectedLesson.video_url)?.includes('embed') || getEmbedUrl(selectedLesson.video_url)?.includes('player')) ? (
              <iframe
                src={getEmbedUrl(selectedLesson.video_url)!}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video ref={lessonVideoRef} src={selectedLesson.video_url} controls className="w-full h-full" />
            )}
          </div>
        ) : (() => {
          const html = selectedLesson?.content || selectedLesson?.description || ''
          const imgMatch = html.match(/<img[^>]+src="([^"]+)"[^>]*>/i)
          if (imgMatch) {
            return (
              <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-lg flex items-center justify-center">
                <img src={imgMatch[1]} alt={selectedLesson?.title || ''} className="w-full h-full object-contain" />
              </div>
            )
          }
          return null
        })()}

        {/* Transcript & subtitle translator */}
        {selectedLesson?.video_url && selectedLesson.id && (
          <LessonTranscriptPanel
            lessonId={selectedLesson.id}
            videoUrl={selectedLesson.video_url}
            preparedSource={selectedLesson.video_url === WALKTHROUGH_VIDEO_URL ? walkthroughTranscript : undefined}
            videoRef={lessonVideoRef}
            isAdminOrOwner={isAdminOrOwner}
          />
        )}


        {/* Instructor row */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0" style={{ background: '#290a52' }}>
              {course?.instructor?.[0]?.toUpperCase() ?? 'T'}
            </div>
            <div>
              <p className="text-sm font-semibold">{course?.instructor ?? 'TruHeirs'}</p>
              <p className="text-xs text-muted-foreground">Publisher</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Heart className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>

        {/* Lesson title + mark complete */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold" style={{ color: '#290a52' }}>{selectedLesson?.title}</h1>
            {selectedLesson?.duration_seconds && (
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {Math.floor(selectedLesson.duration_seconds / 60)} min
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdminOrOwner && selectedLesson && (
              <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={startEditingLesson}>
                <Pencil className="h-3.5 w-3.5" /> Edit Lesson
              </Button>
            )}
            <Button
              variant={selectedLesson?.completed ? 'default' : 'outline'}
              size="sm"
              onClick={() => selectedLesson && toggleCompletion(selectedLesson)}
              className={cn('gap-1.5 text-xs', selectedLesson?.completed && 'bg-accent hover:bg-accent/90 text-accent-foreground border-0')}
            >
              {selectedLesson?.completed
                ? <><CheckCircle2 className="h-3.5 w-3.5" /> Completed</>
                : <><Circle className="h-3.5 w-3.5" /> Mark Complete</>
              }
            </Button>
          </div>
        </div>

        {/* Lesson content */}
        {(selectedLesson?.content || selectedLesson?.description) && (() => {
          let html = selectedLesson.content || selectedLesson.description || ''
          if (!selectedLesson.video_url) {
            html = html.replace(/<img[^>]+>/i, '')
          }
          const hasText = html.replace(/<[^>]*>/g, '').trim().length > 0
          return hasText ? (
            <div
              className="max-w-none text-foreground pb-6 border-b border-border [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mb-2 [&_h4]:text-lg [&_h4]:font-semibold [&_p]:mb-3 [&_p]:leading-relaxed [&_strong]:font-semibold [&_em]:italic [&_u]:underline [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-muted [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_blockquote]:border-primary [&_a]:text-[#2563eb] [&_a]:underline [&_a]:hover:text-[#1d4ed8] [&_hr]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mb-1"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : null
        })()}

        {/* Resources */}
        {resources.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Resources</h3>
            <div className="space-y-1.5">
              {resources.map(res => (
                <div key={res.id} className="group flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/40 hover:bg-muted/70 border border-transparent hover:border-border transition-all duration-200">
                  <a
                    href={res.url || res.file_path || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 flex-1 min-w-0"
                  >
                    <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-background shadow-sm border border-border shrink-0">
                      {res.resource_type === 'pdf'
                        ? <FileText className="h-4 w-4 text-destructive" />
                        : res.resource_type === 'file'
                        ? <Download className="h-4 w-4 text-muted-foreground" />
                        : <LinkIcon className="h-4 w-4 text-accent" />
                      }
                    </div>
                    <span className="text-sm font-medium text-foreground flex-1 truncate">{res.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                  {isAdminOrOwner && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      onClick={(e) => { e.stopPropagation(); setEditingResource(res) }}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Linked SOPs */}
        {linkedSops.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="font-semibold text-xs uppercase tracking-widest text-muted-foreground">Linked SOPs</h3>
            <div className="space-y-1.5">
              {linkedSops.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => navigate(`/sops/${s.id}`)}
                  className="w-full group flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/40 hover:bg-muted/70 border border-transparent hover:border-border transition-all text-left"
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-background shadow-sm border border-border shrink-0">
                    <FileBox className="h-4 w-4" style={{ color: '#290a52' }} />
                  </div>
                  <span className="text-sm font-medium text-foreground flex-1 truncate">{s.title}</span>
                  {s.link_type === 'auto' && (
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Auto</span>
                  )}
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}

        {isAdminOrOwner && (
          <Button variant="outline" size="sm" className="text-xs gap-1" onClick={() => setShowAddResource(true)}>
            + Add Resource
          </Button>
        )}
      </div>
    )
  }

  // ── RIGHT SIDEBAR
  const RightSidebar = () => (
    <div className="p-5 space-y-5">
      {/* Course thumbnail */}
      {course?.image_url ? (
        <img src={course.image_url} alt={course?.title} className="w-full aspect-video object-cover rounded-xl" />
      ) : (
        <div className="w-full aspect-video rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #290a52 0%, #6215C8 100%)' }}>
          <BookOpen className="h-10 w-10 text-white/50" />
        </div>
      )}

      {/* Progress card */}
      <div className="rounded-xl border border-border p-4 space-y-3">
        <Progress value={progressPercent} className="h-2" style={{ '--progress-background': '#FFB500' } as any} />
        <p className="text-xs text-muted-foreground">{completedCount} of {totalLessons} lessons completed</p>
      </div>

      {/* Publisher — moved above comments and rating */}
      <div className="rounded-xl border border-border p-4 space-y-3" style={{ background: '#f8f4ff' }}>
        <p className="text-sm font-bold" style={{ color: '#290a52' }}>Publisher</p>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0" style={{ background: '#290a52' }}>
            {course?.instructor?.[0]?.toUpperCase() ?? 'T'}
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#290a52' }}>{course?.instructor ?? 'TruHeirs'}</p>
            <p className="text-xs text-muted-foreground">Course Creator</p>
          </div>
        </div>
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span>{totalLessons} lessons published</span>
          </div>
          {totalDurationLabel && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>{totalDurationLabel} of video</span>
            </div>
          )}
          {course?.level && (
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{course.level} level</span>
            </div>
          )}
        </div>
      </div>

      {/* Rating */}
      <div className="rounded-xl border border-border p-4 space-y-3">
        <p className="text-sm font-bold" style={{ color: '#290a52' }}>Rating</p>
        <p className="text-xs text-muted-foreground">Rate this course:</p>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(i => (
            <button
              key={i}
              onMouseEnter={() => setHoverRating(i)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setUserRating(i)}
              className="transition-transform hover:scale-110"
              title={`Rate ${i} star${i > 1 ? 's' : ''}`}
            >
              <Star
                className="h-6 w-6 transition-colors"
                style={{
                  fill: i <= (hoverRating || userRating) ? '#FFB500' : 'transparent',
                  color: i <= (hoverRating || userRating) ? '#FFB500' : '#d1d5db',
                  strokeWidth: 1.5,
                }}
              />
            </button>
          ))}
        </div>
        {userRating > 0 && (
          <p className="text-xs text-muted-foreground">You rated: {userRating}/5 ⭐</p>
        )}
      </div>

      {/* Comments section */}
      {courseId && <CourseComments courseId={courseId} lessonId={selectedLesson?.id} />}

    </div>
  )

  return (
    <>
      {/* ── DESKTOP LAYOUT (md+) ── */}
      <div className="hidden md:flex h-[calc(100vh-4rem)] overflow-hidden bg-background">

        {/* Left sidebar */}
        <div className="w-72 border-r border-border bg-card flex flex-col shrink-0">
          {ModuleList()}
        </div>

        {/* Center content */}
        <div className={cn("flex-1 min-w-0", isEditingLesson ? "flex flex-col overflow-hidden" : "overflow-y-auto")}>
          {selectedLesson ? (
            LessonContent()
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto">
                  <Play className="h-9 w-9 text-muted-foreground opacity-50 ml-1" />
                </div>
                <div>
                  <p className="font-semibold">Ready to learn?</p>
                  <p className="text-sm text-muted-foreground mt-1">Select a lesson from the sidebar to get started</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        {!isEditingLesson && (
          <div className="w-72 border-l border-border bg-card flex flex-col shrink-0 overflow-y-auto">
            <RightSidebar />
          </div>
        )}
      </div>

      {/* ── MOBILE LAYOUT (< md) ── */}
      <div className="md:hidden flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-background">
        {mobileView === 'modules' ? (
          /* Module list fills the screen */
          <div className="flex-1 overflow-hidden bg-card">
            {ModuleList()}
          </div>
        ) : (
          /* Lesson detail + right sidebar info stacked */
          <div className="flex-1 overflow-y-auto pb-24">
            {selectedLesson && LessonContent()}
            {/* Compact right sidebar info on mobile */}
            <div className="px-4 pb-6 space-y-4">
              {/* Progress */}
              <div className="rounded-xl border border-border p-4 space-y-2">
                <Progress value={progressPercent} className="h-2" />
                <p className="text-xs text-muted-foreground">{completedCount} of {totalLessons} lessons completed</p>
              </div>
              {/* Publisher */}
              <div className="rounded-xl border border-border p-4 space-y-3" style={{ background: '#f8f4ff' }}>
                <p className="text-sm font-bold" style={{ color: '#290a52' }}>Publisher</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0" style={{ background: '#290a52' }}>
                    {course?.instructor?.[0]?.toUpperCase() ?? 'T'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: '#290a52' }}>{course?.instructor ?? 'TruHeirs'}</p>
                    <p className="text-xs text-muted-foreground">Course Creator</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    <span>{totalLessons} lessons published</span>
                  </div>
                  {totalDurationLabel && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{totalDurationLabel} of video</span>
                    </div>
                  )}
                </div>
              </div>
              {/* Rating */}
              <div className="rounded-xl border border-border p-4 space-y-2">
                <p className="text-sm font-bold" style={{ color: '#290a52' }}>Rating</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(i => (
                    <button key={i} onClick={() => setUserRating(i)} className="transition-transform hover:scale-110">
                      <Star className="h-6 w-6 transition-colors" style={{ fill: i <= userRating ? '#FFB500' : 'transparent', color: i <= userRating ? '#FFB500' : '#d1d5db', strokeWidth: 1.5 }} />
                    </button>
                  ))}
                </div>
              </div>
              {/* Comments */}
              {courseId && <CourseComments courseId={courseId} lessonId={selectedLesson?.id} />}
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      {courseId && (
        <>
          <AddModuleDialog courseId={courseId} open={showAddModule} onOpenChange={setShowAddModule} onCreated={fetchData} />
          <AlertDialog open={!!deleteModuleTarget} onOpenChange={(o) => { if (!o && !deletingModule) setDeleteModuleTarget(null) }}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete "{deleteModuleTarget?.title}"?</AlertDialogTitle>
                <AlertDialogDescription>
                  {deleteModuleTarget?.lessons.length
                    ? `This module has ${deleteModuleTarget.lessons.length} lesson${deleteModuleTarget.lessons.length === 1 ? '' : 's'}. You can keep them (they move to the top of the course) or delete them with the module. This cannot be undone.`
                    : 'This module has no lessons. This cannot be undone.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="gap-2">
                <AlertDialogCancel disabled={deletingModule}>Cancel</AlertDialogCancel>
                {!!deleteModuleTarget?.lessons.length && (
                  <Button variant="outline" disabled={deletingModule} onClick={() => handleDeleteModule(false)}>
                    Keep lessons
                  </Button>
                )}
                <Button variant="destructive" disabled={deletingModule} onClick={() => handleDeleteModule(true)}>
                  {deletingModule ? 'Deleting...' : deleteModuleTarget?.lessons.length ? 'Delete module and lessons' : 'Delete module'}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <ModuleRestrictDialog
            moduleId={restrictModule?.id ?? null}
            initial={(restrictModule?.required_programs as string[]) || []}
            open={!!restrictModule}
            onOpenChange={(o) => !o && setRestrictModule(null)}
            onSaved={fetchData}
          />
          <AddResourceDialog
            courseId={courseId}
            lessonId={selectedLesson?.id || null}
            open={showAddResource}
            onOpenChange={setShowAddResource}
            onCreated={() => {
              fetchData()
              if (selectedLesson) {
                supabase.from('course_resources').select('*').eq('lesson_id', selectedLesson.id).order('order_index')
                  .then(({ data }) => setResources(data || []))
              }
            }}
          />
          <EditCourseDialog course={course} open={showEditCourse} onOpenChange={setShowEditCourse} onUpdated={fetchData} />
          <EditResourceDialog
            resource={editingResource}
            open={!!editingResource}
            onOpenChange={(open) => !open && setEditingResource(null)}
            onUpdated={() => {
              setEditingResource(null)
              if (selectedLesson) {
                supabase.from('course_resources').select('*').eq('lesson_id', selectedLesson.id).order('order_index')
                  .then(({ data }) => setResources(data || []))
              }
            }}
          />
        </>
      )}
    </>
  )
}
