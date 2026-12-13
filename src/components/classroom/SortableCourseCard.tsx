import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { BookOpen, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

interface Course {
  id: string
  title: string
  description: string | null
  image_url: string | null
  progress: number
}

interface SortableCourseCardProps<T extends Course> {
  course: T
  isAdminOrOwner: boolean
  onEdit: (course: T) => void
  onDelete: (id: string) => void
  onClick: (id: string) => void
}

export function SortableCourseCard<T extends Course>({ course, isAdminOrOwner, onEdit, onDelete, onClick }: SortableCourseCardProps<T>) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: course.id, disabled: !isAdminOrOwner })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="course-card overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group relative"
      onClick={() => onClick(course.id)}
    >
      {isAdminOrOwner && (
        <div className="absolute top-2 right-2 z-10 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="secondary"
              size="icon"
              aria-label={`Reorder ${course.title}`}
              className="h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Button
            variant="secondary"
            size="icon"
            aria-label={`Edit ${course.title}`}
            className="h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
            onClick={(e) => { e.stopPropagation(); onEdit(course) }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="destructive"
            size="icon"
            aria-label={`Delete ${course.title}`}
            className="h-8 w-8 bg-destructive/80 backdrop-blur-sm hover:bg-destructive"
            onClick={async (e) => {
              e.stopPropagation()
              onDelete(course.id)
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
      <div className="h-44 bg-muted overflow-hidden">
        {course.image_url ? (
          <img src={course.image_url} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
          </div>
        )}
      </div>
      <CardContent className="p-4 space-y-3">
        <button type="button" className="block w-full text-left font-semibold line-clamp-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm" onClick={e => { e.stopPropagation(); onClick(course.id) }}>{course.title}</button>
        {course.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{course.description}</p>
        )}
        <div className="space-y-1">
          <Progress value={course.progress} className="h-2" />
          <span className="text-xs text-muted-foreground">{course.progress}%</span>
        </div>
      </CardContent>
    </Card>
  )
}

