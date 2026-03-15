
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
  ListTodo,
  Save,
  Trash2,
  Library,
  History,
  BookOpen,
  Filter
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
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs"
import { generateWeeklyForecast, GenerateWeeklyForecastOutput } from "@/ai/flows/generate-weekly-forecast"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from "@/firebase"
import { collection, serverTimestamp, query, where, doc } from "firebase/firestore"
import { toast } from "@/hooks/use-toast"

const forecastSchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  gradeLevel: z.string().min(1, "Grade level is required"),
  weekNumber: z.coerce.number().min(1).max(15),
  additionalContext: z.string().optional(),
})

export default function WeeklyForecastPage() {
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("generator")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [forecast, setForecast] = React.useState<GenerateWeeklyForecastOutput | null>(null)
  const [selectedSchemeId, setSelectedSchemeId] = React.useState<string | null>(null);
  
  // Fetch saved forecasts
  const savedForecastsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'weeklyForecasts'), where('userId', '==', user.uid));
  }, [firestore, user]);

  // Fetch saved schemes for curriculum alignment
  const savedSchemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: savedForecasts, isLoading: forecastsLoading } = useCollection(savedForecastsQuery);
  const { data: savedSchemes, isLoading: schemesLoading } = useCollection(savedSchemesQuery);

  const form = useForm<z.infer<typeof forecastSchema>>({
    resolver: zodResolver(forecastSchema),
    defaultValues: {
      subject: "Mathematics",
      gradeLevel: "Grade 9",
      weekNumber: 8,
      additionalContext: "",
    },
  })

  const handleSchemeSelect = (id: string) => {
    setSelectedSchemeId(id);
    const scheme = savedSchemes?.find(s => s.id === id);
    if (scheme) {
      form.setValue('subject', scheme.subject);
      form.setValue('gradeLevel', scheme.gradeLevel);
    }
  };

  const handleWeekSelectFromScheme = (weekNum: number) => {
    form.setValue('weekNumber', weekNum);
    const scheme = savedSchemes?.find(s => s.id === selectedSchemeId);
    if (scheme) {
      const weekData = scheme.schemeOfWork?.find((w: any) => w.week === weekNum);
      if (weekData) {
        form.setValue('additionalContext', `Topic: ${weekData.topic}. Objectives: ${weekData.learningObjectives?.join(', ')}`);
      }
    }
  };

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

  const handleSaveForecast = () => {
    if (!firestore || !user || !forecast) return;
    setIsSaving(true);
    
    const values = form.getValues();
    const forecastRef = collection(firestore, 'weeklyForecasts');
    
    addDocumentNonBlocking(forecastRef, {
      userId: user.uid,
      subject: values.subject,
      gradeLevel: values.gradeLevel,
      weekNumber: values.weekNumber,
      content: forecast,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({
        title: "Forecast Saved",
        description: "Weekly outlook added to your portal library.",
      });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeleteForecast = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'weeklyForecasts', id));
    toast({
      variant: "destructive",
      title: "Forecast Removed",
      description: "Archive record has been deleted.",
    });
  };

  const handleOpenSaved = (saved: any) => {
    setForecast(saved.content);
    form.reset({
      subject: saved.subject,
      gradeLevel: saved.gradeLevel,
      weekNumber: saved.weekNumber,
      additionalContext: "",
    });
    setActiveTab("generator");
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Weekly Forecast Generator</h1>
          <p className="text-muted-foreground">Strategic preparation and conflict mapping for the upcoming week.</p>
        </div>
        {forecast && activeTab === 'generator' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveForecast} disabled={isSaving} className="bg-primary text-white hover:bg-primary/90">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Library
            </Button>
            <Button variant="outline" size="sm" onClick={() => setForecast(null)}>
              New Forecast
            </Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
          <TabsTrigger value="generator" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <CalendarDays className="h-4 w-4 mr-2" /> Forecast Creator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Forecast Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="animate-in fade-in slide-in-from-left-4 duration-300">
          {!forecast ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Curriculum Selection Card */}
              <div className="lg:col-span-4 space-y-6">
                <Card className="border-none shadow-lg bg-white overflow-hidden">
                  <CardHeader className="bg-primary/5 pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-primary" />
                      Curriculum Source
                    </CardTitle>
                    <CardDescription>Align forecast with a saved scheme.</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Select Saved Scheme</label>
                      <Select onValueChange={handleSchemeSelect} value={selectedSchemeId || undefined}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder={schemesLoading ? "Loading..." : "Choose Professional Scheme"} />
                        </SelectTrigger>
                        <SelectContent>
                          {savedSchemes && savedSchemes.length > 0 ? (
                            savedSchemes.map((s) => (
                              <SelectItem key={s.id} value={s.id}>{s.subject} - {s.gradeLevel}</SelectItem>
                            ))
                          ) : (
                            <div className="p-4 text-center text-xs text-muted-foreground italic">No schemes in library</div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedSchemeId && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Select Target Week</label>
                        <Select onValueChange={(val) => handleWeekSelectFromScheme(parseInt(val))}>
                          <SelectTrigger className="h-12 border-primary/20">
                            <SelectValue placeholder="Choose Week from Scheme" />
                          </SelectTrigger>
                          <SelectContent>
                            {savedSchemes?.find(s => s.id === selectedSchemeId)?.schemeOfWork?.map((w: any) => (
                              <SelectItem key={w.week} value={w.week.toString()}>Week {w.week}: {w.topic}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                <div className="p-6 border-2 border-dashed rounded-2xl bg-muted/20 text-center space-y-2">
                  <Filter className="h-6 w-6 mx-auto text-muted-foreground opacity-30" />
                  <p className="text-xs text-muted-foreground">Select a scheme to ensure your weekly strategy remains consistent with your term-long planning.</p>
                </div>
              </div>

              <div className="lg:col-span-8">
                <Card className="border-none shadow-xl bg-white h-full">
                  <CardHeader>
                    <CardTitle>Forecast Parameters</CardTitle>
                    <CardDescription>Refine the details for your strategic weekly outlook.</CardDescription>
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
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12">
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
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12">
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
                                <Input type="number" {...field} className="h-12" />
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
                              <FormLabel>Pedagogical Context (from Scheme)</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. Science Fair upcoming, Lab A closed" {...field} className="h-12" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button 
                          type="submit" 
                          className="w-full bg-primary py-8 text-xl font-black shadow-xl shadow-primary/20" 
                          disabled={isGenerating}
                        >
                          {isGenerating ? (
                            <><Loader2 className="mr-2 h-6 w-6 animate-spin" /> Analyzing Schedule...</>
                          ) : (
                            <><Zap className="h-5 w-5 mr-2" /> Generate Weekly Forecast</>
                          )}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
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
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {forecastsLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Accessing Forecast Archives...</p>
              </div>
            ) : savedForecasts && savedForecasts.length > 0 ? (
              savedForecasts.map((f) => (
                <Card key={f.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        Week {f.weekNumber}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteForecast(f.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{f.subject}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <History className="h-3 w-3" /> Saved {f.createdAt?.toDate().toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Level</span>
                      <span className="font-bold">{f.gradeLevel}</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(f)}>
                      <BookOpen className="h-4 w-4" /> View Full Strategy
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <CalendarDays className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">Archive Empty</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated weekly forecasts will appear here once saved.</p>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Forecast</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
