"use client"

import * as React from "react"
import { 
  ClipboardList, 
  Search, 
  Calendar, 
  MoreHorizontal, 
  CheckCircle2, 
  XCircle,
  Clock,
  MessageSquare,
  Users
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function RecordsPage() {
  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Records of Work</h1>
          <p className="text-muted-foreground">Log daily activity, monitor attendance, and track formative progress.</p>
        </div>
        <Button className="bg-accent hover:bg-accent/90"><Calendar className="h-4 w-4 mr-2" /> Log New Lesson</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-widest">Attendance Avg.</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94.2%</div>
            <div className="flex items-center gap-1 text-[10px] text-green-600 font-bold mt-1">
              <CheckCircle2 className="h-3 w-3" /> +2.1% from last month
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-widest">Syllabus Completion</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">58%</div>
            <div className="flex items-center gap-1 text-[10px] text-primary font-bold mt-1">
              <Clock className="h-3 w-3" /> On Track (Term 2)
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-widest">Logs Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">3</div>
            <div className="flex items-center gap-1 text-[10px] text-accent font-bold mt-1">
              <MessageSquare className="h-3 w-3" /> Needs adjustment notes
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-widest">Reports Due</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Mid-Term</div>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-bold mt-1">
              Due in 14 days
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-white">
        <CardHeader className="border-b bg-muted/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search records by topic or class..." className="pl-9 h-9 text-sm" />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">Filter by Grade</Button>
              <Button variant="outline" size="sm">Download Log</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/5">
              <TableRow>
                <TableHead className="w-[120px]">Date</TableHead>
                <TableHead>Topic & Class</TableHead>
                <TableHead>Planned vs Actual</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Adjustments</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                { date: "Oct 24, 2023", topic: "Intro to Genetics", class: "Grade 10-A", status: "Matching", attendance: "28/30", notes: "No major changes." },
                { date: "Oct 24, 2023", topic: "Linear Equations", class: "Grade 8-B", status: "Matching", attendance: "24/25", notes: "Needed extra 10m on practice." },
                { date: "Oct 23, 2023", topic: "The Crusades", class: "Grade 11", status: "Adjusted", attendance: "15/20", notes: "Pushed half lesson to next week." },
                { date: "Oct 23, 2023", topic: "Algebra Recap", class: "Grade 8-A", status: "Matching", attendance: "25/25", notes: "Smooth delivery." },
                { date: "Oct 20, 2023", topic: "Lab: Conductivity", class: "Grade 10-C", status: "Missed", attendance: "0/30", notes: "Rain delay - Lab flooded." },
              ].map((row, i) => (
                <TableRow key={i} className="group hover:bg-muted/30">
                  <TableCell className="font-medium">{row.date}</TableCell>
                  <TableCell>
                    <div className="font-bold text-sm">{row.topic}</div>
                    <div className="text-xs text-muted-foreground">{row.class}</div>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${
                      row.status === 'Matching' ? 'bg-green-100 text-green-700 hover:bg-green-100' :
                      row.status === 'Adjusted' ? 'bg-amber-100 text-amber-700 hover:bg-amber-100' :
                      'bg-red-100 text-red-700 hover:bg-red-100'
                    } border-none font-bold text-[10px]`}>
                      {row.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Users className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs font-medium">{row.attendance}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground truncate max-w-[200px]" title={row.notes}>
                      {row.notes}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}