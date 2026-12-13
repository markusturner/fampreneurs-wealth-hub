import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { DndContext } from '@dnd-kit/core'
import { SortableContext } from '@dnd-kit/sortable'
import { SortableCourseCard } from '@/components/classroom/SortableCourseCard'
import { Card, CardContent } from '@/components/ui/card'
import './index.css'
const titles = ['TruHeirs Software Walkthrough', 'Trust Roadmap Course', 'Succession Planning']
function Check() {
 const [event, setEvent] = useState('Ready')
 const [staff, setStaff] = useState(true)
 const courses = titles.map((title, i) => ({ id: String(i), title, description: 'Learn the next step, then put it into practice.', image_url: null, progress: 20 }))
 return <div className="software-shell min-h-screen p-6"><main className="mx-auto max-w-6xl space-y-6"><h1 className="text-2xl font-bold">Classroom</h1><button onClick={() => setStaff(!staff)}>Switch role</button><p role="status">{event}</p><DndContext><SortableContext items={courses.map(c=>c.id)}><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{courses.map(course=><SortableCourseCard key={course.id} course={course} isAdminOrOwner={staff} onEdit={c=>setEvent(`Edit ${c.title}`)} onDelete={id=>setEvent(`Delete ${titles[Number(id)]}`)} onClick={id=>setEvent(`Open ${titles[Number(id)]}`)}/>)}</div></SortableContext></DndContext><Card className="office-chart-panel"><CardContent className="p-6"><h2>Financial overview</h2><p>Solid financial reading surface</p></CardContent></Card><div className="community-message">Flat community message</div></main></div>
}
createRoot(document.getElementById('root')!).render(<Check />)
