
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useSearchParams } from "next/navigation"
import { generateLessonPlan } from "@/ai/flows/generate-lesson-plan"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from "@/components/ui/card"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs"
import { 
  Zap, 
  Loader2, 
  Printer, 
  Clock, 
  UserCircle,
  AlertCircle,
  CheckCircle2,
  StickyNote,
  Edit2,
  Save,
  Trash2,
  Library,
  History,
  Plus,
  X,
  FileText,
  FilePlus
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, useDoc, useMemoFirebase, useCollection, addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase"
import { doc, collection, query, where, serverTimestamp } from "firebase/firestore"
import { toast } from "@/hooks/use-toast"
import { Textarea } from "@/components/ui/textarea"

const lessonSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  gradeLevel: z.string().min(1, "Level is required"),
  subject: z.string().min(1, "Subject is required"),
  durationMinutes: z.coerce.number().min(40).max(80),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']),
  previousKnowledge: z.string().optional(),
})

export default function LessonPlannerPage() {
  const searchParams = useSearchParams()
  const { firestore, user } = useFirebase()
  
  const [activeTab, setActiveTab] = React.useState("generator")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [isEditing, setIsEditing] = React.useState(false)
  const [lessonPlan, setLessonPlan] = React.useState<any>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  // User Profile for Header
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

  // Library Query
  const savedPlansQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'lessonPlans'), where('userId', '==', user.uid));
  }, [firestore, user]);
  const { data: savedPlans, isLoading: plansLoading } = useCollection(savedPlansQuery);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => setCurrentDateTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "";

  const form = useForm<z.infer<typeof lessonSchema>>({
    resolver: zodResolver(lessonSchema),
    defaultValues: {
      topic: searchParams.get('topic') || "",
      gradeLevel: searchParams.get('gradeLevel') || "Grade 5B",
      subject: searchParams.get('subject') || "Mathematics",
      durationMinutes: 40,
      templateType: "direct instruction",
      previousKnowledge: "",
    },
  })

  async function onSubmit(values: z.infer<typeof lessonSchema>) {
    setIsGenerating(true)
    setLessonPlan(null)
    setIsEditing(false)
    try {
      const data = await generateLessonPlan(values)
      const extendedPlan = {
        ...data,
        teachersName: userData ? `${userData.firstName} ${userData.lastName}` : 'System User',
        schoolName: teacherData?.schoolName || 'Type School Name',
        instructionalDate: formattedDate,
        timeRange: "08:30 to 09:10",
        grade: values.gradeLevel,
        evaluation: "Learners will be evaluated based on their participation in the activities and their ability to solve the practice problems independently."
      }
      setLessonPlan(extendedPlan)
    } catch (error: any) {
      console.error(error)
      const message = error.message || String(error)
      
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        toast({
          variant: "destructive",
          title: "Service Busy",
          description: "The AI service is currently at capacity. Please wait about 30 seconds and try again.",
        })
      } else if (message.includes("UNAVAILABLE") || message.includes("503")) {
        toast({
          variant: "destructive",
          title: "Model Unavailable",
          description: "The AI engine is experiencing high demand. Please try again in a few moments.",
        })
      } else {
        toast({
          variant: "destructive",
          title: "Generation Error",
          description: "Could not craft formal lesson plan. Please check your inputs.",
        })
      }
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveToLibrary = () => {
    if (!firestore || !user || !lessonPlan) return;
    setIsSaving(true);
    
    addDocumentNonBlocking(collection(firestore, 'lessonPlans'), {
      userId: user.uid,
      subject: form.getValues().subject,
      gradeLevel: form.getValues().gradeLevel,
      topic: form.getValues().topic,
      content: lessonPlan,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Plan Saved", description: "Lesson plan added to your professional library." });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeletePlan = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'lessonPlans', id));
    toast({ variant: 'destructive', title: "Plan Deleted", description: "The record has been removed." });
  };

  const handleOpenFromLibrary = (saved: any) => {
    setLessonPlan(saved.content);
    form.reset({
      subject: saved.subject,
      gradeLevel: saved.gradeLevel,
      topic: saved.topic,
      durationMinutes: 40,
      templateType: "direct instruction",
    });
    setActiveTab("generator");
    setIsEditing(false);
  };

  const handleUpdateStep = (index: number, field: string, value: any) => {
    if (!lessonPlan) return;
    const newSteps = [...lessonPlan.steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setLessonPlan({ ...lessonPlan, steps: newSteps });
  };

  const handleUpdateArrayStep = (stepIndex: number, field: 'teacherActivities' | 'learnerActivities', itemIndex: number, value: string) => {
    if (!lessonPlan) return;
    const newSteps = [...lessonPlan.steps];
    const newItems = [...newSteps[stepIndex][field]];
    newItems[itemIndex] = value;
    newSteps[stepIndex] = { ...newSteps[stepIndex], [field]: newItems };
    setLessonPlan({ ...lessonPlan, steps: newSteps });
  };

  const handleUpdateReferences = (index: number, value: string) => {
    if (!lessonPlan) return;
    const newRefs = [...lessonPlan.references];
    newRefs[index] = value;
    setLessonPlan({ ...lessonPlan, references: newRefs });
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Lesson Planner</h1>
          <p className="text-muted-foreground">Formal template generation for official classroom instructional records.</p>
        </div>
        <div className="flex gap-2">
          {lessonPlan && activeTab === 'generator' ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)} className={isEditing ? "bg-accent text-white border-none" : ""}>
                {isEditing ? <><X className="h-4 w-4 mr-2" /> Finish Editing</> : <><Edit2 className="h-4 w-4 mr-2" /> Edit Plan</>}
              </Button>
              {!isEditing && (
                <>
                  <Button variant="outline" size="sm" onClick={handleSaveToLibrary} disabled={isSaving}>
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Save Library
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-primary text-white border-none hover:bg-primary/90">
                    <Printer className="h-4 w-4 mr-2" /> Export to PDF
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setLessonPlan(null)} className="bg-accent text-white border-none">
                    <Plus className="h-4 w-4 mr-2" /> New Plan
                  </Button>
                </>
              )}
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => { setLessonPlan(null); setActiveTab("generator"); }} className="bg-primary text-white border-none">
              <Plus className="h-4 w-4 mr-2" /> Start New Lesson Plan
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8 print:block">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl print:hidden">
          <TabsTrigger value="generator" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <StickyNote className="h-4 w-4 mr-2" /> Plan Creator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Lesson Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="animate-in fade-in slide-in-from-left-4 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:block">
            {!lessonPlan && (
              <div className="lg:col-span-1 space-y-6 print:hidden">
                <Card className="border-none shadow-md">
                  <CardHeader>
                    <CardTitle className="text-lg">Planner Form</CardTitle>
                    <CardDescription>Specify parameters for formal generation.</CardDescription>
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
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Subject" />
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
                          name="topic"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Topic Focus</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. Simple Fractions" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="gradeLevel"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Grade / Class</FormLabel>
                              <Input placeholder="e.g. Grade 5B" {...field} />
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <FormField
                            control={form.control}
                            name="durationMinutes"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Duration</FormLabel>
                                <Select onValueChange={(val) => field.onChange(parseInt(val))} defaultValue={field.value.toString()}>
                                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="40">40m</SelectItem>
                                    <SelectItem value="45">45m</SelectItem>
                                    <SelectItem value="60">60m</SelectItem>
                                    <SelectItem value="80">80m</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="templateType"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Method</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="direct instruction">Direct</SelectItem>
                                    <SelectItem value="inquiry">Inquiry</SelectItem>
                                    <SelectItem value="lab">Practical</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>
                          {isGenerating ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Compiling...</>
                          ) : (
                            "Generate Plan"
                          )}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className={lessonPlan ? "lg:col-span-4 print:w-full" : "lg:col-span-3 print:hidden"}>
              {!lessonPlan ? (
                <div className="h-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-white/50 min-h-[400px]">
                  <StickyNote className="h-16 w-16 mb-4 text-primary/10" />
                  <h3 className="text-xl font-headline font-semibold text-muted-foreground">Ready to Plan</h3>
                  <p className="max-w-xs mt-2 text-muted-foreground/60">Fill out the form to generate a formal lesson plan document.</p>
                </div>
              ) : (
                <div className="space-y-12 animate-in fade-in zoom-in-95 duration-500 print:space-y-8 print:w-full">
                  <div className="bg-white p-8 md:p-12 border shadow-lg print:shadow-none print:border-black print:rounded-none print:w-full min-h-[1000px]">
                    {/* Official Republic of Zambia Header */}
                    <div className="text-center space-y-1 mb-10 border-b-2 border-black pb-6">
                      <h3 className="text-sm font-black uppercase tracking-[0.3em]">Republic of Zambia</h3>
                      <h2 className="text-lg font-black uppercase tracking-widest">Ministry of Education</h2>
                      <h1 className="text-2xl font-black uppercase mt-4">
                        {lessonPlan.subject?.toUpperCase() || 'SUBJECT'} LESSON PLAN
                      </h1>
                    </div>

                    {/* Metadata Section - Structured Plain Text */}
                    <div className="grid grid-cols-2 gap-x-12 gap-y-3 mb-10 text-sm print:grid-cols-2">
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Teacher's Name:</span>
                          {isEditing ? (
                            <Input 
                              value={lessonPlan.teachersName} 
                              onChange={(e) => setLessonPlan({ ...lessonPlan, teachersName: e.target.value })} 
                              className="h-7 text-xs border-none bg-muted/30 focus:ring-0 px-1"
                            />
                          ) : (
                            <span className="flex-1 font-medium">{lessonPlan.teachersName}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">School:</span>
                          {isEditing ? (
                            <Input 
                              value={lessonPlan.schoolName} 
                              onChange={(e) => setLessonPlan({ ...lessonPlan, schoolName: e.target.value })} 
                              className="h-7 text-xs border-none bg-muted/30 focus:ring-0 px-1"
                            />
                          ) : (
                            <span className="flex-1 font-medium">{lessonPlan.schoolName}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Date:</span>
                          {isEditing ? (
                            <Input 
                              value={lessonPlan.instructionalDate} 
                              onChange={(e) => setLessonPlan({ ...lessonPlan, instructionalDate: e.target.value })} 
                              className="h-7 text-xs border-none bg-muted/30 focus:ring-0 px-1"
                            />
                          ) : (
                            <span className="flex-1 font-medium">{lessonPlan.instructionalDate}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Time/Duration:</span>
                          {isEditing ? (
                            <Input 
                              value={lessonPlan.timeRange} 
                              onChange={(e) => setLessonPlan({ ...lessonPlan, timeRange: e.target.value })} 
                              className="h-7 text-xs border-none bg-muted/30 focus:ring-0 px-1"
                            />
                          ) : (
                            <span className="flex-1 font-medium">{lessonPlan.timeRange}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Grade:</span>
                          {isEditing ? (
                            <Input 
                              value={lessonPlan.grade} 
                              onChange={(e) => setLessonPlan({ ...lessonPlan, grade: e.target.value })} 
                              className="h-7 text-xs border-none bg-muted/30 focus:ring-0 px-1"
                            />
                          ) : (
                            <span className="flex-1 font-medium">{lessonPlan.grade}</span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1">
                          <p className="font-black uppercase text-[10px] opacity-60">Enrolment</p>
                          <div className="flex gap-4 font-medium">
                            <span className="flex items-center gap-1">Boys: {isEditing ? (
                              <input type="number" className="w-8 border-none bg-muted/10 text-center outline-none" value={lessonPlan.sampleEnrolment?.boys} onChange={(e) => setLessonPlan({...lessonPlan, sampleEnrolment: {...lessonPlan.sampleEnrolment, boys: parseInt(e.target.value) || 0}})} />
                            ) : lessonPlan.sampleEnrolment?.boys}</span>
                            <span className="flex items-center gap-1">Girls: {isEditing ? (
                              <input type="number" className="w-8 border-none bg-muted/10 text-center outline-none" value={lessonPlan.sampleEnrolment?.girls} onChange={(e) => setLessonPlan({...lessonPlan, sampleEnrolment: {...lessonPlan.sampleEnrolment, girls: parseInt(e.target.value) || 0}})} />
                            ) : lessonPlan.sampleEnrolment?.girls}</span>
                            <span className="font-black">Total: {(lessonPlan.sampleEnrolment?.boys || 0) + (lessonPlan.sampleEnrolment?.girls || 0)}</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="font-black uppercase text-[10px] opacity-60">Attendance</p>
                          <div className="flex gap-4 font-medium">
                            <span className="flex items-center gap-1">Boys: {isEditing ? (
                              <input type="number" className="w-8 border-none bg-muted/10 text-center outline-none" value={lessonPlan.samplePresent?.boys} onChange={(e) => setLessonPlan({...lessonPlan, samplePresent: {...lessonPlan.samplePresent, boys: parseInt(e.target.value) || 0}})} />
                            ) : lessonPlan.samplePresent?.boys}</span>
                            <span className="flex items-center gap-1">Girls: {isEditing ? (
                              <input type="number" className="w-8 border-none bg-muted/10 text-center outline-none" value={lessonPlan.samplePresent?.girls} onChange={(e) => setLessonPlan({...lessonPlan, samplePresent: {...lessonPlan.samplePresent, girls: parseInt(e.target.value) || 0}})} />
                            ) : lessonPlan.samplePresent?.girls}</span>
                            <span className="font-black">Total: {(lessonPlan.samplePresent?.boys || 0) + (lessonPlan.samplePresent?.girls || 0)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-black uppercase text-xs pt-1">
                          <span className="opacity-60">Absent:</span>
                          <span className="text-destructive">
                            {isEditing ? (
                              <input type="number" className="w-10 border-none bg-muted/10 text-center outline-none text-destructive" value={lessonPlan.sampleAbsent} onChange={(e) => setLessonPlan({...lessonPlan, sampleAbsent: parseInt(e.target.value) || 0})} />
                            ) : lessonPlan.sampleAbsent}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Content Sections - Fully Editable */}
                    <div className="space-y-6 mb-10">
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">1. Rationale</h3>
                        {isEditing ? (
                          <Textarea 
                            value={lessonPlan.rationale} 
                            onChange={(e) => setLessonPlan({ ...lessonPlan, rationale: e.target.value })}
                            className="text-sm min-h-[100px] border-none bg-muted/30 focus:ring-0 p-2"
                          />
                        ) : (
                          <p className="text-sm leading-relaxed text-justify">{lessonPlan.rationale}</p>
                        )}
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">2. Specific Competence</h3>
                        {isEditing ? (
                          <Textarea 
                            value={lessonPlan.specificCompetence} 
                            onChange={(e) => setLessonPlan({ ...lessonPlan, specificCompetence: e.target.value })}
                            className="text-sm border-none bg-muted/30 focus:ring-0 p-2"
                          />
                        ) : (
                          <p className="text-sm leading-relaxed">{lessonPlan.specificCompetence}</p>
                        )}
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">3. Expected Standard</h3>
                        {isEditing ? (
                          <Textarea 
                            value={lessonPlan.expectedStandard} 
                            onChange={(e) => setLessonPlan({ ...lessonPlan, expectedStandard: e.target.value })}
                            className="text-sm border-none bg-muted/30 focus:ring-0 p-2"
                          />
                        ) : (
                          <p className="text-sm leading-relaxed">{lessonPlan.expectedStandard}</p>
                        )}
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">4. Prerequisite Knowledge</h3>
                        {isEditing ? (
                          <Textarea 
                            value={lessonPlan.prerequisiteKnowledge} 
                            onChange={(e) => setLessonPlan({ ...lessonPlan, prerequisiteKnowledge: e.target.value })}
                            className="text-sm border-none bg-muted/30 focus:ring-0 p-2 italic"
                          />
                        ) : (
                          <p className="text-sm leading-relaxed italic">{lessonPlan.prerequisiteKnowledge}</p>
                        )}
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">5. References</h3>
                        {isEditing ? (
                          <div className="space-y-2">
                            {lessonPlan.references?.map((ref: string, i: number) => (
                              <Input 
                                key={i}
                                value={ref}
                                onChange={(e) => handleUpdateReferences(i, e.target.value)}
                                className="text-sm h-8 border-none bg-muted/30 focus:ring-0 px-2"
                              />
                            ))}
                          </div>
                        ) : (
                          <ul className="list-disc pl-5 text-sm">
                            {lessonPlan.references?.map((ref: string, i: number) => <li key={i}>{ref}</li>)}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Instructional Table - Fully Editable Grid */}
                    <div className="overflow-x-auto mb-10">
                      <table className="w-full border-collapse border-2 border-black text-xs">
                        <thead>
                          <tr className="bg-muted/50">
                            <th className="border-2 border-black p-2 font-black uppercase w-24">Step</th>
                            <th className="border-2 border-black p-2 font-black uppercase">Teacher's Activities</th>
                            <th className="border-2 border-black p-2 font-black uppercase">Learners' Activities</th>
                            <th className="border-2 border-black p-2 font-black uppercase w-24">Method</th>
                            <th className="border-2 border-black p-2 font-black uppercase w-20">Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lessonPlan.steps?.map((step: any, i: number) => (
                            <tr key={i}>
                              <td className="border-2 border-black p-3 font-black text-center align-top">
                                {isEditing ? (
                                  <Input value={step.stepName} onChange={(e) => handleUpdateStep(i, 'stepName', e.target.value)} className="text-center font-bold h-8 border-none bg-muted/30 focus:ring-0" />
                                ) : step.stepName}
                              </td>
                              <td className="border-2 border-black p-3 align-top">
                                {isEditing ? (
                                  <div className="space-y-2">
                                    {step.teacherActivities.map((act: string, j: number) => (
                                      <Input key={j} value={act} onChange={(e) => handleUpdateArrayStep(i, 'teacherActivities', j, e.target.value)} className="text-xs h-7 border-none bg-muted/30 focus:ring-0 px-1" />
                                    ))}
                                  </div>
                                ) : (
                                  <ul className="list-disc pl-4 space-y-1">
                                    {step.teacherActivities.map((act: string, j: number) => <li key={j}>{act}</li>)}
                                  </ul>
                                )}
                              </td>
                              <td className="border-2 border-black p-3 align-top">
                                {isEditing ? (
                                  <div className="space-y-2">
                                    {step.learnerActivities.map((act: string, j: number) => (
                                      <Input key={j} value={act} onChange={(e) => handleUpdateArrayStep(i, 'learnerActivities', j, e.target.value)} className="text-xs h-7 border-none bg-muted/30 focus:ring-0 px-1" />
                                    ))}
                                  </div>
                                ) : (
                                  <ul className="list-disc pl-4 space-y-1">
                                    {step.learnerActivities.map((act: string, j: number) => <li key={j}>{act}</li>)}
                                  </ul>
                                )}
                              </td>
                              <td className="border-2 border-black p-3 text-center italic align-top">
                                {isEditing ? (
                                  <Input value={step.method} onChange={(e) => handleUpdateStep(i, 'method', e.target.value)} className="text-center italic h-8 border-none bg-muted/30 focus:ring-0" />
                                ) : step.method}
                              </td>
                              <td className="border-2 border-black p-3 text-center font-bold align-top">
                                {isEditing ? (
                                  <Input value={step.timeAllocated} onChange={(e) => handleUpdateStep(i, 'timeAllocated', e.target.value)} className="text-center font-bold h-8 border-none bg-muted/30 focus:ring-0" />
                                ) : step.timeAllocated}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Teacher's Evaluation - Fully Editable */}
                    <div className="space-y-4 mb-10 print:break-inside-avoid">
                      <h3 className="font-black uppercase text-xs mb-1 underline">6. Teacher's Evaluation</h3>
                      {isEditing ? (
                        <Textarea 
                          value={lessonPlan.evaluation || ""} 
                          onChange={(e) => setLessonPlan({ ...lessonPlan, evaluation: e.target.value })}
                          placeholder="Provide evaluation of the learners performance and delivery of the lesson..."
                          className="text-sm min-h-[120px] border-none bg-muted/30 focus:ring-0 p-4 italic"
                        />
                      ) : (
                        <div className="p-4 border-2 border-black bg-muted/5 min-h-[100px] text-sm italic leading-relaxed">
                          {lessonPlan.evaluation || "To be filled after instructional delivery."}
                        </div>
                      )}
                    </div>

                    {/* Signatures */}
                    <div className="mt-16 grid grid-cols-2 gap-20 print:mt-10">
                      <div className="space-y-1">
                        <div className="h-10 border-b-2 border-black w-full" />
                        <p className="text-[10px] font-black uppercase text-center">Teacher's Signature</p>
                      </div>
                      <div className="space-y-1">
                        <div className="h-10 border-b-2 border-black w-full" />
                        <p className="text-[10px] font-black uppercase text-center">Head of Department / School Signature</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plansLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Accessing Archives...</p>
              </div>
            ) : savedPlans && savedPlans.length > 0 ? (
              savedPlans.map((p) => (
                <Card key={p.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        {p.gradeLevel}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeletePlan(p.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{p.topic}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <History className="h-3 w-3" /> Saved {p.createdAt?.toDate().toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Subject</span>
                      <span className="font-bold">{p.subject}</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenFromLibrary(p)}>
                      <Printer className="h-4 w-4" /> View & Print
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <Library className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">Library Empty</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your saved lesson plans will appear here.</p>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Plan</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
