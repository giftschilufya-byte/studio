"use client"

import * as React from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useSearchParams } from "next/navigation"
import { generateLessonPlan, GenerateLessonPlanOutput } from "@/ai/flows/generate-lesson-plan"
import { generateImage } from "@/ai/flows/generate-image"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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
  FileDown, 
  Clock, 
  UserCircle,
  AlertCircle,
  CheckCircle2,
  StickyNote,
  Save,
  Trash2,
  Library,
  BookOpen,
  History,
  Printer,
  ChevronDown,
  ListTree,
  Calendar as CalendarIcon,
  Layers,
  ImageIcon,
  Sparkles,
  School,
  User,
  Users
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useDoc } from "@/firebase"
import { collection, serverTimestamp, query, where, doc } from "firebase/firestore"
import { toast } from "@/hooks/use-toast"

const lessonSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  gradeLevel: z.string().min(1, "Level is required"),
  subject: z.string().min(1, "Subject is required"),
  durationMinutes: z.coerce.number().min(40).max(60),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']),
  previousKnowledge: z.string().optional(),
  numLessons: z.coerce.number().min(1).max(5).default(1),
  lessonDates: z.array(z.object({
    date: z.string().min(1, "Date is required"),
  })),
})

function LessonPlannerContent() {
  const searchParams = useSearchParams()
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("planner")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [generatedLessons, setGeneratedLessons] = React.useState<Array<{ content: GenerateLessonPlanOutput, date: string }>>([])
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

  // Fetch saved lesson plans
  const savedLessonsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'lessonPlans'), where('userId', '==', user.uid));
  }, [firestore, user]);

  // Fetch saved schemes for curriculum alignment
  const savedSchemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: savedLessons, isLoading: lessonsLoading } = useCollection(savedLessonsQuery);
  const { data: savedSchemes, isLoading: schemesLoading } = useCollection(savedSchemesQuery);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => setCurrentDateTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

  const form = useForm<z.infer<typeof lessonSchema>>({
    resolver: zodResolver(lessonSchema),
    defaultValues: {
      topic: searchParams.get('topic') || "",
      gradeLevel: searchParams.get('gradeLevel') || "Grade 5B",
      subject: searchParams.get('subject') || "Mathematics",
      durationMinutes: 40,
      templateType: "direct instruction",
      previousKnowledge: "",
      numLessons: 1,
      lessonDates: [{ date: new Date().toISOString().split('T')[0] }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lessonDates",
  });

  const numLessons = form.watch('numLessons');

  React.useEffect(() => {
    const currentCount = fields.length;
    if (numLessons > currentCount) {
      for (let i = 0; i < numLessons - currentCount; i++) {
        append({ date: "" });
      }
    } else if (numLessons < currentCount) {
      for (let i = 0; i < currentCount - numLessons; i++) {
        remove(currentCount - 1 - i);
      }
    }
  }, [numLessons, append, remove, fields.length]);

  const currentSubject = form.watch('subject');
  const currentGrade = form.watch('gradeLevel');

  const matchingSchemes = React.useMemo(() => {
    if (!savedSchemes) return [];
    return savedSchemes.filter(s => s.subject === currentSubject && s.gradeLevel === currentGrade);
  }, [savedSchemes, currentSubject, currentGrade]);

  const handleTopicSelectFromScheme = (topicData: any) => {
    form.setValue('topic', topicData.topic);
    if (topicData.learningObjectives) {
      form.setValue('previousKnowledge', `Aligned with Week ${topicData.week} of Curriculum Scheme. Objectives: ${topicData.learningObjectives?.join(', ')}`);
    }
  };

  async function onSubmit(values: z.infer<typeof lessonSchema>) {
    setIsGenerating(true)
    setGeneratedLessons([])
    try {
      const results = [];
      for (let i = 1; i <= values.numLessons; i++) {
        const data = await generateLessonPlan({
          ...values,
          partNumber: values.numLessons > 1 ? i : undefined,
          totalParts: values.numLessons > 1 ? values.numLessons : undefined,
        });
        results.push({ content: data, date: values.lessonDates[i - 1]?.date || "" });
      }
      setGeneratedLessons(results)
    } catch (error: any) {
      console.error(error)
      toast({
        variant: "destructive",
        title: "Generation Error",
        description: "Could not craft formal lesson plan. Please check your inputs.",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveLessons = () => {
    if (!firestore || !user || generatedLessons.length === 0) return;
    setIsSaving(true);
    
    const values = form.getValues();
    const lessonRef = collection(firestore, 'lessonPlans');
    
    Promise.all(generatedLessons.map((l, idx) => {
      return addDocumentNonBlocking(lessonRef, {
        userId: user.uid,
        topic: values.topic,
        subject: values.subject,
        gradeLevel: values.gradeLevel,
        lessonDate: l.date,
        sequencePart: generatedLessons.length > 1 ? idx + 1 : null,
        content: l.content,
        createdAt: serverTimestamp(),
      });
    })).then(() => {
      toast({
        title: "Lessons Saved",
        description: `${generatedLessons.length} formal plan(s) added to library.`,
      });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeleteLesson = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'lessonPlans', id));
    toast({
      variant: "destructive",
      title: "Plan Deleted",
      description: "Lesson removed from archives.",
    });
  };

  const handleOpenSaved = (saved: any) => {
    setGeneratedLessons([{ content: saved.content, date: saved.lessonDate || "" }]);
    form.reset({
      topic: saved.topic,
      subject: saved.subject,
      gradeLevel: saved.gradeLevel,
      durationMinutes: saved.content.durationMinutes || 40,
      templateType: saved.content.templateType || "direct instruction",
      previousKnowledge: "",
      numLessons: 1,
      lessonDates: [{ date: saved.lessonDate || "" }],
    });
    setActiveTab("planner");
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Ministry Lesson Planner</h1>
          <p className="text-muted-foreground">Formal template generation for official classroom instructional records.</p>
        </div>
        {generatedLessons.length > 0 && activeTab === 'planner' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveLessons} disabled={isSaving} className="bg-primary text-white hover:bg-primary/90">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save to Library
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-accent text-white border-none hover:bg-accent/90">
              <Printer className="h-4 w-4 mr-2" /> Export to PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => setGeneratedLessons([])}>New Generation</Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8 print:block">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl print:hidden">
          <TabsTrigger value="planner" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Zap className="h-4 w-4 mr-2" /> Plan Creator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Lesson Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="planner" className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:block">
          <div className="lg:col-span-4 space-y-6 print:hidden">
            <Card className="border-none shadow-md bg-white overflow-hidden">
              <CardHeader className="bg-primary/5 pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  Curriculum Source
                </CardTitle>
                <CardDescription>Select topic from saved schemes.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {matchingSchemes.length > 0 ? (
                  <div className="space-y-4">
                    <div className="p-3 rounded-lg bg-green-50 border border-green-100 flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-black uppercase text-green-700">Scheme Detected</p>
                        <p className="text-xs font-medium text-green-600">{matchingSchemes.length} matching scheme(s).</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Select Topic Focus</label>
                      <Select onValueChange={(val) => handleTopicSelectFromScheme(JSON.parse(val))}>
                        <SelectTrigger className="h-12 border-primary/20 bg-white">
                          <SelectValue placeholder="Choose Theme from Scheme" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                          {matchingSchemes.flatMap(s => s.schemeOfWork).map((w: any, idx: number) => (
                            <SelectItem key={idx} value={JSON.stringify(w)}>
                              Week {w.week}: {w.topic}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 border-2 border-dashed rounded-xl bg-muted/20 text-center space-y-2">
                    <AlertCircle className="h-6 w-6 mx-auto text-muted-foreground opacity-30" />
                    <p className="text-xs text-muted-foreground">No schemes found for <strong>{currentSubject}</strong>.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8 print:block print:w-full">
            {generatedLessons.length === 0 ? (
              <Card className="border-none shadow-xl bg-white h-full">
                <CardHeader>
                  <CardTitle>Lesson Details</CardTitle>
                  <CardDescription>Refine the metadata for your formal instructional document.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="subject"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Subject</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-12">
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
                          name="gradeLevel"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Grade / Form</FormLabel>
                              <Input placeholder="e.g. Grade 5B" {...field} className="h-12" />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="topic"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Lesson Topic</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. Adding Simple Fractions" {...field} className="h-12" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="durationMinutes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Planned Duration</FormLabel>
                              <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value.toString()}>
                                <FormControl><SelectTrigger className="h-12"><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>
                                  <SelectItem value="40">40 Minutes</SelectItem>
                                  <SelectItem value="45">45 Minutes</SelectItem>
                                  <SelectItem value="60">60 Minutes</SelectItem>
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
                              <FormLabel>Pedagogical Method</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger className="h-12"><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>
                                  <SelectItem value="direct instruction">Direct Instruction</SelectItem>
                                  <SelectItem value="inquiry">Inquiry Based</SelectItem>
                                  <SelectItem value="lab">Laboratory/Practical</SelectItem>
                                  <SelectItem value="discussion">Discussion/Seminar</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <Card className="border-2 border-primary/10 bg-primary/5">
                        <CardHeader className="py-4">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <Layers className="h-4 w-4 text-primary" />
                            Sequence Configuration
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <FormField
                            control={form.control}
                            name="numLessons"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Number of Lesson Plans</FormLabel>
                                <Select onValueChange={(v) => field.onChange(parseInt(v))} value={field.value.toString()}>
                                  <FormControl><SelectTrigger className="bg-white"><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    {[1, 2, 3, 4, 5].map(n => (
                                      <SelectItem key={n} value={n.toString()}>{n} Lesson{n > 1 ? 's' : ''}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {fields.map((field, index) => (
                              <FormField
                                key={field.id}
                                control={form.control}
                                name={`lessonDates.${index}.date`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-[9px] font-black uppercase text-muted-foreground">Lesson {index + 1} Date</FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 opacity-40" />
                                        <Input type="date" {...field} className="pl-9 h-10 bg-white" />
                                      </div>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      <Button 
                        type="submit" 
                        className="w-full bg-primary hover:bg-primary/90 py-8 text-xl font-black shadow-xl shadow-primary/20" 
                        disabled={isGenerating}
                      >
                        {isGenerating ? (
                          <><Loader2 className="mr-2 h-6 w-6 animate-spin" /> Compiling Ministry Document...</>
                        ) : (
                          "Generate Official Lesson Plan"
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-12 animate-in fade-in zoom-in-95 duration-500 print:space-y-8 print:w-full">
                {generatedLessons.map((lesson, idx) => (
                  <div key={idx} className="bg-white p-8 border shadow-lg print:shadow-none print:border-black print:rounded-none print:w-full print:break-after-page min-h-[1000px]">
                    {/* Official Header */}
                    <div className="text-center space-y-2 mb-10 border-b-2 border-black pb-6">
                      <h2 className="text-xl font-black uppercase tracking-widest">Ministry of Education</h2>
                      <h1 className="text-2xl font-black uppercase">SAMPLE {lesson.content.subject.toUpperCase()} LESSON PLAN</h1>
                    </div>

                    {/* Metadata Section */}
                    <div className="grid grid-cols-2 gap-12 mb-10 text-sm">
                      <div className="space-y-2 border-r pr-8">
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Teacher's Name:</span>
                          <span className="border-b border-black flex-1 italic">{userData?.firstName} {userData?.lastName}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">School:</span>
                          <span className="border-b border-black flex-1 italic">{teacherData?.schoolName || 'Not Specified'}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Date:</span>
                          <span className="border-b border-black flex-1 italic">{new Date(lesson.date).toLocaleDateString('en-GB')}</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Time/Duration:</span>
                          <span className="border-b border-black flex-1 italic">08:30 to 09:10 ({lesson.content.steps.reduce((acc, s) => acc + parseInt(s.timeAllocated), 0) || 40} mins)</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-32 shrink-0">Grade:</span>
                          <span className="border-b border-black flex-1 italic">{form.getValues().gradeLevel}</span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="p-3 border border-black bg-muted/5">
                          <p className="font-black uppercase text-[10px] mb-2 border-b border-black pb-1">Enrolment</p>
                          <div className="flex justify-between font-medium">
                            <span>Boys: {lesson.content.sampleEnrolment.boys}</span>
                            <span>Girls: {lesson.content.sampleEnrolment.girls}</span>
                            <span>Total: {lesson.content.sampleEnrolment.total}</span>
                          </div>
                        </div>
                        <div className="p-3 border border-black bg-muted/5">
                          <p className="font-black uppercase text-[10px] mb-2 border-b border-black pb-1">Attendance</p>
                          <div className="flex justify-between font-medium">
                            <span>Boys: {lesson.content.samplePresent.boys}</span>
                            <span>Girls: {lesson.content.samplePresent.girls}</span>
                            <span>Total: {lesson.content.samplePresent.total}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center px-3 font-black uppercase text-xs">
                          <span>Absent:</span>
                          <span className="text-destructive">{lesson.content.sampleAbsent}</span>
                        </div>
                      </div>
                    </div>

                    {/* Content Sections */}
                    <div className="space-y-6 mb-10">
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">1. Rationale</h3>
                        <p className="text-sm leading-relaxed text-justify">{lesson.content.rationale}</p>
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">2. Specific Competence</h3>
                        <p className="text-sm leading-relaxed">{lesson.content.specificCompetence}</p>
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">3. Expected Standard</h3>
                        <p className="text-sm leading-relaxed">{lesson.content.expectedStandard}</p>
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">4. Prerequisite Knowledge</h3>
                        <p className="text-sm leading-relaxed italic">{lesson.content.prerequisiteKnowledge}</p>
                      </div>
                      <div>
                        <h3 className="font-black uppercase text-xs mb-1 underline">5. References</h3>
                        <ul className="list-disc pl-5 text-sm">
                          {lesson.content.references.map((ref, i) => <li key={i}>{ref}</li>)}
                        </ul>
                      </div>
                    </div>

                    {/* Instructional Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border-2 border-black text-xs">
                        <thead>
                          <tr className="bg-muted/50">
                            <th className="border-2 border-black p-2 font-black uppercase w-24">Introduction</th>
                            <th className="border-2 border-black p-2 font-black uppercase">Teacher's Activities</th>
                            <th className="border-2 border-black p-2 font-black uppercase">Learners' Activities</th>
                            <th className="border-2 border-black p-2 font-black uppercase w-24">Method</th>
                            <th className="border-2 border-black p-2 font-black uppercase w-20">Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lesson.content.steps.map((step, i) => (
                            <tr key={i}>
                              <td className="border-2 border-black p-3 font-black text-center">{step.stepName}</td>
                              <td className="border-2 border-black p-3">
                                <ul className="list-disc pl-4 space-y-1">
                                  {step.teacherActivities.map((act, j) => <li key={j}>{act}</li>)}
                                </ul>
                              </td>
                              <td className="border-2 border-black p-3">
                                <ul className="list-disc pl-4 space-y-1">
                                  {step.learnerActivities.map((act, j) => <li key={j}>{act}</li>)}
                                </ul>
                              </td>
                              <td className="border-2 border-black p-3 text-center italic">{step.method}</td>
                              <td className="border-2 border-black p-3 text-center font-bold">{step.timeAllocated}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Signatures */}
                    <div className="mt-16 grid grid-cols-2 gap-20">
                      <div className="space-y-1">
                        <div className="h-10 border-b border-black w-full" />
                        <p className="text-[10px] font-black uppercase text-center">Teacher's Signature</p>
                      </div>
                      <div className="space-y-1">
                        <div className="h-10 border-b border-black w-full" />
                        <p className="text-[10px] font-black uppercase text-center">Head of Department / School Signature</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessonsLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Retrieving Archives...</p>
              </div>
            ) : savedLessons && savedLessons.length > 0 ? (
              savedLessons.map((l) => (
                <Card key={l.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        {l.gradeLevel}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteLesson(l.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{l.topic}</CardTitle>
                    <CardDescription className="flex flex-col gap-1 mt-1">
                      <span className="flex items-center gap-2"><CalendarIcon className="h-3 w-3" /> Scheduled: {l.lessonDate || 'Not Set'}</span>
                      <span className="flex items-center gap-2 opacity-60"><History className="h-3 w-3" /> Saved {l.createdAt?.toDate().toLocaleDateString()}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Subject</span>
                      <span className="font-bold">{l.subject}</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(l)}>
                      <BookOpen className="h-4 w-4" /> Open Plan
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <StickyNote className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">No Plans Saved</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your formal generated lesson plans will appear here.</p>
                <Button variant="outline" onClick={() => setActiveTab("planner")}>Create First Plan</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function LessonPlannerPage() {
  return (
    <React.Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <LessonPlannerContent />
    </React.Suspense>
  )
}
