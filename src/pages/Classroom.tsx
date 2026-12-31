import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { MarkusCoursesPage } from '@/pages/MarkusTools'
import { hasMarkusCommunityAccess, isMarkusMemberProgram } from '@/lib/markus-member'
import { Plus, BookOpen, Shield, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { AddCourseDialog } from '@/components/classroom/AddCourseDialog'
import { EditCourseDialog } from '@/components/classroom/EditCourseDialog'
import { useIsAdminOrOwner } from '@/hooks/useIsAdminOrOwner'
import { useSubscription } from '@/hooks/useSubscription'
import { profileProgramCodes, expandProgramCodes, programGroupNames } from '@/lib/programs'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable'
import { SortableCourseCard } from '@/components/classroom/SortableCourseCard'
import { customCommunityCourseSections, isCustomCommunityGroup, LEGACY_INNER_CIRCLE_COMMUNITY_ID, placeHeirsAndShares, type CommunityGroupSummary } from '@/lib/community-groups'

interface Course {
  id: string
  title: string
  description: string | null
  image_url: string | null
  progress: number
  community_ids: string[]
  order_index: number
}

export default function Classroom() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [courses, setCourses] = useState<Course[]>([])
  const [communityGroups, setCommunityGroups] = useState<CommunityGroupSummary[]>([])
  const [markusGroupId, setMarkusGroupId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddCourse, setShowAddCourse] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [newCourseCommunities, setNewCourseCommunities] = useState<string[]>([])
  const { isAdminOrOwner } = useIsAdminOrOwner()
  const { subscriptionStatus } = useSubscription()
  const { toast } = useToast()

  // Program access: TTV/TFBA => Trust Creation, TFFM => Succession Planning
  const programCodes = [
    ...profileProgramCodes(profile?.program_name),
    ...(subscriptionStatus.programs || []),
  ]
  const inSuccessionProgram = programCodes.includes('tffm')
  const inTrustProgram = programCodes.includes('tfv') || programCodes.includes('tfba')
  const canSeeTrust = isAdminOrOwner || inTrustProgram
  const canSeeSuccession = isAdminOrOwner || inSuccessionProgram
  const canSeeMarkus = isAdminOrOwner || hasMarkusCommunityAccess(profile?.program_name, subscriptionStatus.programs)
  const markusOnly = isMarkusMemberProgram(profile?.program_name) && !isAdminOrOwner


  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const fetchCourses = async () => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('status', 'published')
        .order('order_index', { ascending: true })
        .order('created_at', { ascending: true })

      if (error) throw error

      const { data: groupData, error: groupsError } = await supabase
        .from('community_groups')
        .select('id, name, description, image_url, order_index')
        .order('order_index', { ascending: true })
        .order('name', { ascending: true })
      if (groupsError) throw groupsError
      const accessibleGroups = (groupData || []) as CommunityGroupSummary[]
      setCommunityGroups(accessibleGroups)
      setMarkusGroupId(accessibleGroups.find(group => group.name === 'Markus AI Members')?.id || null)

      let enrollments: any[] = []
      if (user?.id) {
        const { data: enrollData } = await supabase
          .from('course_enrollments')
          .select('course_id, progress')
          .eq('user_id', user.id)
        enrollments = enrollData || []
      }

      let userCommunityIds: string[] = []
      if (!isAdminOrOwner) {
        // Higher tiers include every program below them (FBU < TTV < PEA < TFFM)
        const entitled = expandProgramCodes(programCodes)
        const groupNames = programGroupNames(entitled)
        const programGroupIds = accessibleGroups.filter(group => groupNames.includes(group.name)).map(group => group.id)
        const customGroupIds = accessibleGroups.filter(isCustomCommunityGroup).map(group => group.id)
        userCommunityIds = Array.from(new Set([...programGroupIds, ...customGroupIds]))
      }

      const allCourses = (data || []).map((course: any) => {
        const enrollment = enrollments.find(e => e.course_id === course.id)
        return {
          id: course.id,
          title: course.title,
          description: course.description,
          image_url: course.image_url,
          progress: enrollment?.progress || 0,
          community_ids: course.community_ids || [],
          order_index: course.order_index || 0,
        }
      })

      const visibleCourses = isAdminOrOwner
        ? allCourses
        : allCourses.filter(course => {
            if (!course.community_ids || course.community_ids.length === 0) return true
            return userCommunityIds.some(id => course.community_ids.includes(id))
          })

      setCourses(visibleCourses)
    } catch (error) {
      console.error('Error fetching courses:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (!markusOnly) fetchCourses() }, [isAdminOrOwner, profile?.program_name])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = courses.findIndex(c => c.id === active.id)
    const newIndex = courses.findIndex(c => c.id === over.id)
    const reordered = arrayMove(courses, oldIndex, newIndex)
    setCourses(reordered)

    // Persist new order
    const updates = reordered.map((course, idx) => 
      supabase.from('courses').update({ order_index: idx } as any).eq('id', course.id)
    )
    await Promise.all(updates)
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('courses').delete().eq('id', id)
    if (!error) { fetchCourses(); toast({ title: 'Course deleted' }) }
    else toast({ title: 'Error', description: 'Failed to delete course', variant: 'destructive' })
  }

  const SUCCESSION_SOCIETY_ID = LEGACY_INNER_CIRCLE_COMMUNITY_ID
  const customCommunityGroups = communityGroups.filter(isCustomCommunityGroup)
  const customCommunityIds = customCommunityGroups.map(group => group.id)
  const allSuccessionCourses = courses.filter(c => (c.community_ids || []).includes(SUCCESSION_SOCIETY_ID))
  const allTrustCourses = courses.filter(c => !(c.community_ids || []).includes(SUCCESSION_SOCIETY_ID) && (!markusGroupId || !(c.community_ids || []).includes(markusGroupId)) && !(c.community_ids || []).some(id => customCommunityIds.includes(id)))
  const successionCourses = canSeeSuccession ? allSuccessionCourses : []
  const trustCourses = canSeeTrust ? allTrustCourses : []
  const customCourseSections = customCommunityCourseSections(communityGroups, courses).map(({ group, courses: communityCourses }) => ({
    key: group.id,
    title: group.name,
    Icon: BookOpen,
    accent: 'text-[#2eb2ff]',
    courses: communityCourses,
    defaultCommunityNames: [group.name],
  }))
  const courseSections = placeHeirsAndShares([
    { key: 'trust', title: 'Trust Creation', Icon: Shield, accent: 'text-[#290a52]', courses: trustCourses, defaultCommunityNames: [] as string[] },
    { key: 'succession', title: 'The Legacy InnerCircle', Icon: Users, accent: 'text-[#ffb500]', courses: successionCourses, defaultCommunityNames: ['The Legacy InnerCircle'] },
    ...customCourseSections,
  ], section => section.key === 'succession' ? SUCCESSION_SOCIETY_ID : section.key)

  const toolTabs = [
    ...(canSeeTrust ? [{ key: 'trust' as const, label: 'Trust Creation', icon: Shield }] : []),
    ...(canSeeSuccession ? [{ key: 'succession' as const, label: 'Succession Planning', icon: Users }] : []),
  ]


  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 max-w-6xl space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">Classroom</h1>
        <p className="text-muted-foreground text-xs sm:text-sm">Access your courses and track your progress</p>
      </div>

      {toolTabs.length > 0 && <div className="flex flex-wrap items-center gap-2">
        {toolTabs.map(({ key, label, icon: Icon }) => (
          <Button key={key} variant="outline" className="rounded-full gap-2" onClick={() => navigate(key === 'trust' ? '/trust-creation' : '/succession-planning')}>
            <Icon className="h-3.5 w-3.5" />{label}
          </Button>
        ))}
      </div>}

      {canSeeMarkus && <section className="space-y-4" aria-label="Markus AI courses">
        <MarkusCoursesPage embedded sectionHeading={<div className="flex items-center gap-3 text-foreground"><BookOpen className="h-4 w-4 shrink-0" /><h2 className="text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase">Markus AI</h2><div className="h-px flex-1 bg-border" /></div>} />
      </section>}
      {!markusOnly && (loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse overflow-hidden">
              <div className="h-44 bg-muted" />
              <CardContent className="p-4">
                <div className="h-4 bg-muted rounded w-2/3 mb-2" />
                <div className="h-3 bg-muted rounded w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={courses.map(c => c.id)} strategy={rectSortingStrategy}>
            {courseSections.map(section => (section.courses.length > 0 || isAdminOrOwner) && (
              <div key={section.key} className={`${section.key === 'trust' ? '' : 'mt-8 sm:mt-10'} space-y-3 sm:space-y-4`}>
                <div className="flex items-center gap-3">
                  <section.Icon className={`h-4 w-4 shrink-0 ${section.accent}`} />
                  <h2 className={`text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase ${section.accent}`}>{section.title}</h2>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[10px] text-muted-foreground">{section.courses.length} {section.courses.length === 1 ? 'course' : 'courses'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {section.courses.map((course) => (
                    <SortableCourseCard
                      key={course.id}
                      course={course}
                      isAdminOrOwner={isAdminOrOwner}
                      onEdit={() => setEditingCourse(course)}
                      onDelete={handleDelete}
                      onClick={(id) => navigate(`/classroom/${id}`)}
                    />
                  ))}
                  {isAdminOrOwner && (
                    <Card
                      className="overflow-hidden border-dashed cursor-pointer hover:border-[#2eb2ff] hover:bg-[#2eb2ff]/10 transition-colors"
                      onClick={() => { setNewCourseCommunities(section.defaultCommunityNames); setShowAddCourse(true) }}
                    >
                      <CardContent className="h-full flex flex-col items-center justify-center p-8 min-h-[280px]">
                        <Plus className="h-8 w-8 text-muted-foreground mb-2" />
                        <span className="text-sm text-muted-foreground">New course</span>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            ))}
          </SortableContext>
        </DndContext>
      ))}

      <AddCourseDialog open={showAddCourse} onOpenChange={setShowAddCourse} onCreated={fetchCourses} defaultCommunityNames={newCourseCommunities} />
      <EditCourseDialog course={editingCourse} open={!!editingCourse} onOpenChange={(open) => { if (!open) setEditingCourse(null) }} onUpdated={fetchCourses} onDeleted={() => { setEditingCourse(null); void fetchCourses() }} />
    </div>
  )
}
