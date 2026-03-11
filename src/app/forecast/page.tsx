"use client"

import * as React from "react"
import { 
  Calendar, 
  CheckSquare, 
  AlertCircle, 
  Clock, 
  ChevronRight, 
  ChevronLeft,
  CalendarDays,
  MoreVertical,
  Flag
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { OfficialHeader } from "@/components/official-header"

export default function WeeklyForecastPage() {
  const [checklist, setChecklist] = React.useState([
    { id: 1, text: "Print Biology Lab Worksheets", done: true },
    { id: 2, text: "Setup Newton's Law Demonstration", done: false },
    { id: 3, text: "Grade Week 6 Math Quizzes", done: false },
    { id: 4, text: "Review Parent Communication for Trip", done: true },
    { id: 5, text: "Finalize Mid-term Paper draft", done: false },
  ])

  const toggleCheck = (id: number) => {
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, done: !item.done } : item))
  }

  const completedCount = checklist.filter(i => i.done).length
  const progress = (completedCount / checklist.length) * 100

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Weekly Forecast</h1>
          <p className="text-muted-foreground">Your high-level prep and schedule overview for Week 8.</p>
        </div>
        <div className="flex items-center bg-white rounded-lg border p-1 shadow-sm">
          <Button variant="ghost" size="icon" className="h-8 w-8"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="px-4 text-sm font-semibold">Oct 23 — Oct 27</span>
          <Button variant="ghost" size="icon" className="h-8 w-8"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-5 gap-4">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => (
              <Card key={day} className={`border-none shadow-sm ${i === 1 ? 'ring-2 ring-primary bg-primary/5' : 'bg-white'}`}>
                <CardHeader className="p-3 text-center border-b space-y-0">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">{day}</span>
                  <div className="text-xl font-headline font-bold">2{3 + i}</div>
                </CardHeader>
                <CardContent className="p-2 space-y-2 h-48">
                  {i === 1 && (
                    <div className="bg-red-50 p-1.5 rounded-md border border-red-100 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 text-red-500 shrink-0" />
                      <span className="text-[9px] text-red-700 font-bold leading-none">Clash: Lab A</span>
                    </div>
                  )}
                  {i === 4 && (
                    <div className="bg-orange-50 p-1.5 rounded-md border border-orange-100 flex items-center gap-1">
                      <Flag className="h-3 w-3 text-orange-500 shrink-0" />
                      <span className="text-[9px] text-orange-700 font-bold leading-none">Half Day</span>
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="bg-blue-50 text-[10px] p-1.5 rounded border border-blue-100 font-medium">Math 101</div>
                    <div className="bg-purple-50 text-[10px] p-1.5 rounded border border-purple-100 font-medium">Science B</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-none shadow-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Schedule Conflicts</CardTitle>
                <CardDescription>Automated flags for holidays and overlaps.</CardDescription>
              </div>
              <Badge variant="destructive" className="bg-red-500 text-white border-none">2 Warnings</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-red-50 rounded-xl border border-red-100">
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-red-900">Lab Capacity Overload</h4>
                  <p className="text-sm text-red-700 mt-1">Biology Grade 10 and Chemistry Grade 11 both booked Lab Room 3 for Tuesday, 10:00 AM.</p>
                  <Button variant="link" className="p-0 text-red-600 font-bold h-auto mt-2 text-xs">Reschedule Chemistry</Button>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-xl border border-amber-100">
                <Flag className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-900">National Holiday Conflict</h4>
                  <p className="text-sm text-amber-700 mt-1">Friday is Independence Day. Scheme suggests "Geometry Basics", but school is closed.</p>
                  <Button variant="link" className="p-0 text-amber-600 font-bold h-auto mt-2 text-xs">Push Scheme Forward</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card className="border-none shadow-md bg-accent text-white">
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare className="h-5 w-5" />
                  Prep Checklist
                </CardTitle>
                <Badge className="bg-white/20 hover:bg-white/30 text-white border-none">
                  {completedCount}/{checklist.length}
                </Badge>
              </div>
              <div className="mt-4 space-y-1">
                <Progress value={progress} className="h-2 bg-white/20" />
                <p className="text-[10px] text-white/80 font-medium">{Math.round(progress)}% of weekly prep completed</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg bg-white/10 border border-white/5 hover:bg-white/15 transition-colors cursor-pointer" onClick={() => toggleCheck(item.id)}>
                  <Checkbox checked={item.done} className="border-white data-[state=checked]:bg-white data-[state=checked]:text-accent" />
                  <span className={`text-sm ${item.done ? 'line-through opacity-60' : ''}`}>{item.text}</span>
                </div>
              ))}
              <Button variant="ghost" className="w-full text-white/80 hover:text-white hover:bg-white/10 text-xs gap-1">
                <Plus className="h-3 w-3" /> Add Item
              </Button>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Teacher Prep Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 bg-muted rounded-lg text-sm italic">
                "Focus on differentiation for the Algebra unit this week. 3 students missed last Friday's intro."
              </div>
              <Button variant="outline" className="w-full text-xs">Update Notes</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Plus(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}
