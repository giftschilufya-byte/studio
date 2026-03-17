
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { 
  CalendarDays, 
  Loader2, 
  Zap, 
  Save, 
  Trash2, 
  Library, 
  History, 
  BookOpen, 
  Printer,
  Plus
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useDoc } from "@/firebase"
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
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  // User & Profile Context for Header
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userData } = useDoc(userDocRef);

  const teacherProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'teacherProfiles', user.uid);
  }, [firestore, user]);
  const { data: teacherData } = useDoc(teacherProfileRef);

  // Fetch saved forecasts
  const savedForecastsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'weeklyForecasts'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: savedForecasts, isLoading: forecastsLoading } = useCollection(savedForecastsQuery);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "";

  const form = useForm<z.infer<typeof forecastSchema>>({
    resolver: zodResolver(forecastSchema),
    defaultValues: {
      subject: "Mathematics",
      gradeLevel: "Grade 9",
      weekNumber: 1,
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
      toast({ variant: "destructive", title: "Forecast Error", description: "Could not generate weekly forecast." })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveForecast = () => {
    if (!firestore || !user || !forecast) return;
    setIsSaving(true);
    
    const values = form.getValues();
    addDocumentNonBlocking(collection(firestore, 'weeklyForecasts'), {
      userId: user.uid,
      subject: values.subject,
      gradeLevel: values.gradeLevel,
      weekNumber: values.weekNumber,
      content: forecast,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Forecast Saved", description: "Strategic outlook added to your library." });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeleteForecast = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'weeklyForecasts', id));
    toast({ variant: "destructive", title: "Forecast Removed", description: "Archive record deleted." });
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
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <div className="print:hidden">
        <OfficialHeader />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Weekly Forecast</h1>
          <p className="text-muted-foreground">Proactive preparation and conflict mapping for the instructional week.</p>
        </div>
        <div className="flex gap-2">
          {forecast && activeTab === 'generator' ? (
            <>
              <Button variant="outline" size="sm" onClick={handleSaveForecast} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save Library
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-primary text-white border-none">
                <Printer className="h-4 w-4 mr-2" /> Print PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => setForecast(null)} className="bg-accent text-white border-none">
                <Plus className="h-4 w-4 mr-2" /> New Forecast
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => { setForecast(null); setActiveTab("generator"); }} className="bg-primary text-white border-none">
              <Plus className="h-4 w-4 mr-2" /> New Forecast
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8 print:block">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl print:hidden">
          <TabsTrigger value="generator" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <CalendarDays className="h-4 w-4 mr-2" /> Forecast Creator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Forecast Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="animate-in fade-in slide-in-from-left-4 duration-300 print:block">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:block">
            {!forecast && (
              <div className="lg:col-span-1 space-y-6 print:hidden">
                <Card className="border-none shadow-md">
                  <CardHeader>
                    <CardTitle className="text-lg">Parameters</CardTitle>
                    <CardDescription>Refine your weekly strategic outlook.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="subject"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Subject</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>{ZAMBIAN_SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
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
                              <FormLabel>Grade/Level</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>{ZAMBIAN_GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="weekNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Week of Term</FormLabel>
                              <FormControl><Input type="number" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>
                          {isGenerating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</> : "Generate Forecast"}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className={forecast ? "lg:col-span-4 print:w-full" : "lg:col-span-3 print:hidden"}>
              {!forecast ? (
                <div className="h-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-white/50 min-h-[400px]">
                  <CalendarDays className="h-16 w-16 mb-4 text-primary/10" />
                  <h3 className="text-xl font-headline font-semibold text-muted-foreground">Ready to Forecast</h3>
                  <p className="max-w-xs mt-2 text-muted-foreground/60">Generate a strategic outlook for your upcoming teaching week.</p>
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500 print:w-full print:max-w-none">
                  <div className="bg-white p-6 md:p-10 border shadow-lg print:shadow-none print:border-none print:p-0 print:w-full">
                    {/* Official Document Header */}
                    <div className="text-center space-y-1 mb-8 border-b-2 border-black pb-4">
                      <h3 className="text-sm font-black uppercase tracking-[0.2em]">Republic of Zambia</h3>
                      <h2 className="text-lg font-black uppercase tracking-widest">Ministry of Education</h2>
                      <h1 className="text-xl font-black uppercase mt-2">
                        WEEKLY TEACHING FORECAST: WEEK {form.getValues().weekNumber}
                      </h1>
                    </div>

                    {/* Metadata Section */}
                    <div className="grid grid-cols-2 gap-x-12 gap-y-3 mb-8 text-[13px] leading-tight print:grid-cols-2 print:gap-x-16">
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">Teacher:</span>
                          <span className="font-medium">{userData?.firstName} {userData?.lastName}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">School:</span>
                          <span className="font-medium">{teacherData?.schoolName || 'Type School Name'}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">Subject:</span>
                          <span className="font-medium">{form.getValues().subject}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">Grade/Level:</span>
                          <span className="font-medium">{form.getValues().gradeLevel}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">Term Phase:</span>
                          <span className="font-medium">{form.getValues().weekNumber > 8 ? 'Final' : 'Active'} Term Phase</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">Report Date:</span>
                          <span className="font-medium">{formattedDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* Section 1: Week Summary */}
                    <div className="mb-8 text-[13px]">
                      <h3 className="font-black uppercase text-xs mb-1 underline">1. Pedagogical Focus Summary</h3>
                      <p className="leading-relaxed font-bold text-primary">{forecast.weekSummary}</p>
                    </div>

                    {/* Section 2: Daily Instruction */}
                    <div className="mb-8 print:break-inside-avoid">
                      <h3 className="font-black uppercase text-xs mb-2 underline">2. Daily Instruction Map</h3>
                      <table className="w-full border-collapse border-2 border-black text-[11px]">
                        <thead>
                          <tr className="bg-muted/30">
                            <th className="border-2 border-black p-1 font-black uppercase w-24 text-center">Day</th>
                            <th className="border-2 border-black p-1 font-black uppercase text-left">Key Instructional Focus & Activities</th>
                            <th className="border-2 border-black p-1 font-black uppercase w-48 text-left">Potential Conflicts</th>
                          </tr>
                        </thead>
                        <tbody>
                          {forecast.dailyInsights.map((day, i) => (
                            <tr key={i}>
                              <td className="border-2 border-black p-2 font-black text-center align-top">{day.day}</td>
                              <td className="border-2 border-black p-2 align-top">{day.keyFocus}</td>
                              <td className="border-2 border-black p-2 align-top italic text-destructive">{day.potentialConflict || 'None'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Section 3: Preparation Checklist */}
                    <div className="mb-8 text-[13px]">
                      <h3 className="font-black uppercase text-xs mb-1 underline">3. Preparation Checklist</h3>
                      <ul className="list-none space-y-1">
                        {forecast.preparationChecklist.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="h-3 w-3 border border-black mt-1 flex-shrink-0" />
                            <span className="font-medium">[{item.priority}] {item.category}: {item.task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Section 4: System Alerts */}
                    <div className="mb-8 print:break-inside-avoid">
                      <h3 className="font-black uppercase text-xs mb-1 underline">4. Professional Alerts</h3>
                      <div className="p-3 border-2 border-black bg-muted/5 min-h-[60px] text-[13px]">
                        {forecast.generalAlerts.length > 0 ? (
                          <ul className="list-disc pl-5">
                            {forecast.generalAlerts.map((alert, i) => <li key={i}>{alert}</li>)}
                          </ul>
                        ) : "No critical system alerts for this period."}
                      </div>
                    </div>

                    {/* Signatures */}
                    <div className="mt-12 grid grid-cols-2 gap-12 print:mt-10">
                      <div className="space-y-1 text-center">
                        <div className="h-8 border-b-2 border-black w-full" />
                        <p className="text-[9px] font-black uppercase">Teacher's Signature</p>
                      </div>
                      <div className="space-y-1 text-center">
                        <div className="h-8 border-b-2 border-black w-full" />
                        <p className="text-[9px] font-black uppercase">Head of Department Signature</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {forecastsLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Accessing Archives...</p>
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
                      <BookOpen className="h-4 w-4" /> View Full Forecast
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
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated weekly forecasts will appear here.</p>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Forecast</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
