
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { 
  Calendar, 
  CheckSquare, 
  AlertCircle, 
  Clock, 
  ChevronRight, 
  ChevronLeft,
  CalendarDays,
  MoreVertical,
  Flag,
  Loader2,
  Zap,
  ArrowRight,
  ListTodo
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { OfficialHeader } from "@/components/official-header"
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { generateWeeklyForecast, GenerateWeeklyForecastOutput } from "@/ai/flows/generate-weekly-forecast"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { toast } from "@/hooks/use-toast"

const forecastSchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  gradeLevel: z.string().min(1, "Grade level is required"),
  weekNumber: z.coerce.number().min(1).max(15),
  additionalContext: z.string().optional(),
})

export default function WeeklyForecastPage() {
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [forecast, setForecast] = React.useState<GenerateWeeklyForecastOutput | null>(null)
  
  const form = useForm<z.infer<typeof forecastSchema>>({
    resolver: zodResolver(forecastSchema),
    defaultValues: {
      subject: "Mathematics",
      gradeLevel: "Grade 9",
      weekNumber: 8,
      additionalContext: "",
    },
  })

  async function onSubmit(values: z.infer<typeof forecastSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateWeeklyForecast(values)
      setForecast(data)
    } catch (error: any) {
      console.error(error)
      const message = error.message || String(error)
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        toast({
          variant: "destructive",
          title: "System Busy (Quota)",
          description: "The AI service is at capacity. Please wait 15 seconds and try again.",
        })
      } else {
        toast({
          variant: "destructive",
          title: "Forecast Error",
          description: "Could not generate weekly forecast. Please try again.",
        })
      }
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Weekly Forecast Generator</h1>
          <p className="text-muted-foreground">Strategic preparation and conflict mapping for the upcoming week.</p>
        </div>
        {forecast && (
          <Button variant="outline" size="sm" onClick={() => setForecast(null)}>
            Reset Forecast
          </Button>
        )}
      </div>

      {!forecast ? (
        <Card className="border-none shadow-xl bg-white max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Forecast Parameters</CardTitle>
            <CardDescription>Enter your teaching details to generate a strategic weekly outlook.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subject</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select Subject" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {ZAMBIAN_SUBJECTS.map((s) => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="gradeLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Grade Level</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select Level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {ZAMBIAN_GRADES.map((g) => (
                              <SelectItem key={g} value={g}>{g}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="weekNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Week of Term</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="additionalContext"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Context / Constraints (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Science Fair upcoming, Lab A closed" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full bg-primary py-6 text-lg" 
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Analyzing Schedule...</>
                  ) : (
                    "Generate Weekly Forecast"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Main Forecast Content */}
          <div className="lg:col-span-8 space-y-6">
            <Card className="border-none shadow-md overflow-hidden bg-white">
              <CardHeader className="bg-primary text-white">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-xl uppercase tracking-widest font-black">Strategic Weekly Schedule</CardTitle>
                    <CardDescription className="text-white/80">Week {form.getValues().weekNumber} Focus: {forecast.weekSummary}</CardDescription>
                  </div>
                  <Badge variant="secondary" className="bg-white/20 text-white border-none uppercase text-[10px] font-bold">
                    {form.getValues().subject}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table className="border-collapse border">
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="w-[120px] font-black uppercase text-xs border">Day</TableHead>
                      <TableHead className="font-black uppercase text-xs border">Key Focus & Activities</TableHead>
                      <TableHead className="w-[200px] font-black uppercase text-xs border">Alerts / Conflicts</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecast.dailyInsights.map((day) => (
                      <TableRow key={day.day} className="hover:bg-muted/5 transition-colors">
                        <TableCell className="font-bold text-primary border">{day.day}</TableCell>
                        <TableCell className="py-4 border">
                          <p className="text-sm font-medium leading-relaxed">{day.keyFocus}</p>
                        </TableCell>
                        <TableCell className="border">
                          {day.potentialConflict ? (
                            <div className="flex items-start gap-2 text-xs text-destructive font-bold uppercase tracking-tighter">
                              <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
                              {day.potentialConflict}
                            </div>
                          ) : (
                            <span className="text-[10px] text-muted-foreground italic">No known conflicts</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-accent" />
                    System Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {forecast.generalAlerts.map((alert, i) => (
                    <div key={i} className="flex gap-3 p-3 bg-accent/5 border border-accent/10 rounded-lg text-xs leading-relaxed">
                      <Flag className="h-4 w-4 text-accent shrink-0" />
                      {alert}
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Term Timing
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span>TERM COMPLETION</span>
                        <span>{Math.round((form.getValues().weekNumber / 12) * 100)}%</span>
                      </div>
                      <Progress value={(form.getValues().weekNumber / 12) * 100} className="h-2" />
                    </div>
                    <p className="text-xs text-muted-foreground italic">
                      Based on a standard 12-week term, you are entering the {form.getValues().weekNumber > 8 ? 'final' : 'active middle'} phase.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Preparation Checklist */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="border-none shadow-lg bg-accent text-white h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListTodo className="h-6 w-6" />
                  Prep Checklist
                </CardTitle>
                <CardDescription className="text-white/70">Required teacher actions for Week {form.getValues().weekNumber}.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table className="border-collapse border-white/20">
                  <TableHeader className="bg-white/10">
                    <TableRow className="border-white/20">
                      <TableHead className="text-white font-bold text-[10px] uppercase border-white/20">Task</TableHead>
                      <TableHead className="text-white font-bold text-[10px] uppercase border-white/20 w-[80px]">Priority</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecast.preparationChecklist.map((item, i) => (
                      <TableRow key={i} className="border-white/20 hover:bg-white/5 transition-colors">
                        <TableCell className="border-white/20 text-xs py-4">
                          <div className="flex items-start gap-2">
                            <Checkbox className="mt-0.5 border-white bg-transparent data-[state=checked]:bg-white data-[state=checked]:text-accent" />
                            <span>{item.task}</span>
                          </div>
                        </TableCell>
                        <TableCell className="border-white/20">
                          <Badge variant="outline" className={`text-[9px] uppercase font-black border-none px-2 ${
                            item.priority === 'High' ? 'bg-red-500/30 text-white' :
                            item.priority === 'Medium' ? 'bg-amber-500/30 text-white' :
                            'bg-green-500/30 text-white'
                          }`}>
                            {item.priority}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="p-6">
                  <Button variant="outline" className="w-full bg-white/10 border-white/20 hover:bg-white/20 text-white">
                    Add Personal Task
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
