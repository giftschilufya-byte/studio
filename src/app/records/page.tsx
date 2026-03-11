
"use client"

import * as React from "react"
import Image from "next/image"
import { 
  ClipboardList, 
  Search, 
  Calendar, 
  MoreHorizontal, 
  CheckCircle2, 
  XCircle,
  Clock,
  MessageSquare,
  Users,
  Landmark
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
import { PlaceHolderImages } from "@/lib/placeholder-images"

export default function RecordsPage() {
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => setCurrentDateTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

  const moeLogo = PlaceHolderImages.find(img => img.id === 'zambia-moe-logo');

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      {/* Official Top Model */}
      <div className="border-2 border-primary/20 rounded-xl p-6 bg-white shadow-sm mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 overflow-hidden shrink-0">
              <Image 
                src={moeLogo?.imageUrl || "https://picsum.photos/seed/moe/200/200"} 
                alt={moeLogo?.description || "Ministry of Education Logo"}
                width={64}
                height={64}
                data-ai-hint={moeLogo?.imageHint}
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="font-headline font-bold text-lg leading-tight uppercase">Republic of Zambia</h2>
              <p className="text-xs font-bold text-primary uppercase tracking-widest">Ministry of Education</p>
            </div>
          </div>
          <div className="text-center md:border-x px-4">
            <h3 className="text-xl font-headline font-black text-primary">KABWATA SECONDARY SCHOOL</h3>
            <p className="text-sm font-medium text-muted-foreground">Official Record of Work - Term 3</p>
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Calendar className="h-4 w-4 text-primary" />
              <span>Date: {formattedDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Clock className="h-4 w-4 text-primary" />
              <span>Time: {formattedTime}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Daily Activity Logs</h1>
          <p className="text-muted-foreground">Detailed accountability of lessons taught and adjustments made.</p>
        </div>
        <Button className="bg-accent hover:bg-accent/90"><Calendar className="h-4 w-4 mr-2" /> Log New Lesson</Button>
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
                <TableHead className="w-[120px] font-bold">Date</TableHead>
                <TableHead className="font-bold">Topic & Class</TableHead>
                <TableHead className="font-bold">Planned vs Actual</TableHead>
                <TableHead className="font-bold">Attendance</TableHead>
                <TableHead className="font-bold">Adjustments</TableHead>
                <TableHead className="text-right font-bold">Actions</TableHead>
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

      {/* Official Bottom Model */}
      <div className="border-t-2 border-dashed border-muted pt-8 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Certified By</h4>
            <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0"></div>
            <p className="text-sm font-medium">Head of Department</p>
          </div>
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="relative w-16 h-16 flex items-center justify-center opacity-50">
                 <Image 
                    src={moeLogo?.imageUrl || "https://picsum.photos/seed/moe/200/200"} 
                    alt={moeLogo?.description || "Ministry of Education Logo"}
                    width={48}
                    height={48}
                    data-ai-hint={moeLogo?.imageHint}
                    className="object-contain"
                  />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">Ministry of Education</p>
              <p className="text-xs font-medium text-muted-foreground">Republic of Zambia</p>
            </div>
          </div>
          <div className="space-y-2 md:text-right">
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">System Audit</h4>
            <p className="text-sm font-bold text-primary">Record ID: ROW-2023-T3-091</p>
            <p className="text-[10px] text-muted-foreground">Verified at: {formattedDate} {formattedTime}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
