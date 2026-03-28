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
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs"
import { 
  Zap, 
  Loader2, 
  Printer, 
  Edit2,
  Save,
  Trash2,
  Library,
  Plus,
  X,
  History,
  StickyNote,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Layout
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, useDoc, useMemoFirebase, useCollection, addDocumentNonBlocking, deleteDocumentNonBlocking } from "@/firebase"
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
  numPlans: z.coerce.number().min(1).max(5),
})

export default function LessonPlannerPage() {
  const searchParams = useSearchParams()
  const { firestore, user } = useFirebase()
  
  const [activeTab, setActiveTab] = React.useState("generator")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState<string | null>(null) // Stores ID of plan being saved
  const [editingPlanIndex, setEditingPlanIndex] = React.useState<number | null>(null)
  const [lessonPlans, setLessonPlans] = React.useState<any[]>([])
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);
  const [selectedSchemeId, setSelectedSchemeId] = React.useState<string | null>(null);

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

  // Fetch saved schemes
  const schemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user]);
  const { data: savedSchemes, isLoading: schemesLoading } = useCollection(schemesQuery);

  const savedPlansQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'lessonPlans'), where('userId', '==', user.uid));
  }, [firestore, user]);
  const { data: savedPlans, isLoading: plansLoading } = useCollection(savedPlansQuery);

  const activeScheme = React.useMemo(() => {
    return savedSchemes?.find(s => s.id === selectedSchemeId);
  }, [savedSchemes, selectedSchemeId]);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "";

  const form = useForm<z.infer<typeof lessonSchema>>({
    resolver: zodResolver(lessonSchema),
    defaultValues: {
      topic: searchParams.get('topic') || "",
      gradeLevel: searchParams.get('gradeLevel') || "Form 1",
      subject: searchParams.get('subject') || "Mathematics",
      durationMinutes: 40,
      templateType: "direct instruction",
      previousKnowledge: "",
      numPlans: 1,
    },
  })

  // Handle incoming parameters from Schemes or Forecasts
  React.useEffect(() => {
    const topic = searchParams.get('topic');
    const subject = searchParams.get('subject');
    const gradeLevel = searchParams.get('gradeLevel');

    if (topic || subject || gradeLevel) {
      form.reset({
        topic: topic || "",
        subject: subject || "Mathematics",
        gradeLevel: gradeLevel || "Form 1",
        durationMinutes: 40,
        templateType: "direct instruction",
        previousKnowledge: "",
        numPlans: 1,
      });
    }
  }, [searchParams, form]);

  async function onSubmit(values: z.infer<typeof lessonSchema>) {
    setIsGenerating(true)
    setLessonPlans([])
    setEditingPlanIndex(null)
    try {
      const data = await generateLessonPlan(values)
      const extendedPlans = data.lessonPlans.map((plan: any, idx: number) => ({
        ...plan,
        planId: `generated-${Date.now()}-${idx}`,
        teachersName: userData ? `${userData.firstName} ${userData.lastName}` : '…………',
        schoolName: teacherData?.schoolName || 'LUKULU DAY SECONDARY SCHOOL',
        date: formattedDate,
        form: values.gradeLevel,
        time: "08:30 - 09:10",
        position: "…………",
        term: "…………",
        duration: `${values.durationMinutes} Minutes`,
        evaluation: ""
      }));
      setLessonPlans(extendedPlans)
    } catch (error: any) {
      console.error(error)
      toast({ variant: "destructive", title: "Error", description: "Could not generate plans. Please try again." })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveToLibrary = (plan: any, index: number) => {
    if (!firestore || !user || !plan) return;
    setIsSaving(plan.planId);
    addDocumentNonBlocking(collection(firestore, 'lessonPlans'), {
      userId: user.uid,
      subject: plan.subject,
      gradeLevel: plan.form,
      topic: plan.topic,
      content: plan,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Plan Saved", description: `Lesson plan "${plan.subTopic}" archived in your library.` });
    }).finally(() => {
      setIsSaving(null);
    });
  };

  const handleDeletePlan = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'lessonPlans', id));
    toast({ variant: 'destructive', title: "Plan Deleted" });
  };

  const handleOpenFromLibrary = (saved: any) => {
    setLessonPlans([saved.content]);
    setActiveTab("generator");
    setEditingPlanIndex(null);
  };

  const handleSchemeSelect = (id: string) => {
    setSelectedSchemeId(id);
    const scheme = savedSchemes?.find(s => s.id === id);
    if (scheme) {
      form.setValue('subject', scheme.subject);
      form.setValue('gradeLevel', scheme.gradeLevel);
    }
  };

  const handleWeekSelect = (weekData: any) => {
    form.setValue('topic', weekData.topic);
  };

  const PlaceholderField = ({ value, label, onChange, isEditing, className = "" }: any) => {
    if (!isEditing) {
      return (
        <div className={`flex items-baseline gap-2 text-[13px] ${className}`}>
          <span className="font-bold whitespace-nowrap min-w-[140px]">{label}:</span>
          <span className="flex-1 font-medium">{value || "…………"}</span>
        </div>
      );
    }
    return (
      <div className={`flex items-center gap-2 text-[13px] ${className}`}>
        <span className="font-bold whitespace-nowrap min-w-[140px]">{label}:</span>
        <input 
          value={value} 
          onChange={(e) => onChange(e.target.value)} 
          className="flex-1 border-none bg-primary/5 px-1 outline-none font-medium h-6 rounded"
        />
      </div>
    );
  };

  const TextareaField = ({ value, label, onChange, isEditing }: any) => {
    if (!isEditing) {
      return (
        <div className="space-y-1 text-[13px]">
          <span className="font-bold underline">{label}:</span>
          <p className="pl-4 font-medium leading-relaxed">{value || "…………"}</p>
        </div>
      );
    }
    return (
      <div className="space-y-1 text-[13px]">
        <span className="font-bold underline">{label}:</span>
        <Textarea 
          value={value} 
          onChange={(e) => onChange(e.target.value)} 
          className="bg-primary/5 border-none resize-none min-h-[60px]"
        />
      </div>
    );
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Lesson Planner</h1>
          <p className="text-muted-foreground">Official MOE Lesson Plan Template.</p>
        </div>
        <div className="flex gap-2">
          {lessonPlans.length > 0 && activeTab === 'generator' && (
            <Button variant="outline" size="sm" onClick={() => { setLessonPlans([]); setActiveTab("generator"); }} className="bg-accent text-white border-none">
              <Plus className="h-4 w-4 mr-2" /> Start New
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

        <TabsContent value="generator" className="print:block">
          {lessonPlans.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 space-y-6">
                <Card className="border-none shadow-lg bg-white">
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-primary" />
                      Source Curriculum
                    </CardTitle>
                    <CardDescription>Pull topics from your saved schemes.</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Professional Scheme</label>
                      <Select onValueChange={handleSchemeSelect} value={selectedSchemeId || undefined}>
                        <SelectTrigger>
                          <SelectValue placeholder={schemesLoading ? "Loading schemes..." : "Choose Scheme"} />
                        </SelectTrigger>
                        <SelectContent>
                          {savedSchemes && savedSchemes.length > 0 ? (
                            savedSchemes.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.subject} - {s.gradeLevel}
                              </SelectItem>
                            ))
                          ) : (
                            <div className="p-2 text-center text-xs text-muted-foreground italic">No schemes found in library.</div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {activeScheme && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Weekly Topic</label>
                        <Select onValueChange={(val) => handleWeekSelect(JSON.parse(val))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select Topic from Scheme" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeScheme.schemeOfWork?.map((week: any, idx: number) => (
                              <SelectItem key={idx} value={JSON.stringify(week)}>
                                Week {week.week}: {week.topic}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-8">
                <Card className="border-none shadow-md h-full">
                  <CardHeader>
                    <CardTitle>Planner Parameters</CardTitle>
                    <CardDescription>Fill details to generate official MOE formatted plans.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField control={form.control} name="subject" render={({ field }) => (
                            <FormItem><FormLabel>Subject</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={!!selectedSchemeId}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ZAMBIAN_SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="gradeLevel" render={({ field }) => (
                            <FormItem><FormLabel>Grade/Form</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={!!selectedSchemeId}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ZAMBIAN_GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                          )} />
                        </div>
                        <FormField control={form.control} name="topic" render={({ field }) => (
                          <FormItem><FormLabel>Topic Focus</FormLabel><FormControl><Input placeholder="e.g. Fractions" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        
                        <div className="grid grid-cols-3 gap-4">
                          <FormField control={form.control} name="durationMinutes" render={({ field }) => (
                            <FormItem><FormLabel>Duration (Mins)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="templateType" render={({ field }) => (
                            <FormItem><FormLabel>Approach</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="direct instruction">Direct Instruction</SelectItem><SelectItem value="inquiry">Inquiry-Based</SelectItem><SelectItem value="lab">Lab / Practical</SelectItem><SelectItem value="discussion">Discussion</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="numPlans" render={({ field }) => (
                            <FormItem><FormLabel>Split Plans</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value.toString()}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="1">1 Plan</SelectItem><SelectItem value="2">2 Plans</SelectItem><SelectItem value="3">3 Plans</SelectItem><SelectItem value="4">4 Plans</SelectItem><SelectItem value="5">5 Plans</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                          )} />
                        </div>

                        <Button type="submit" className="w-full bg-primary h-12" disabled={isGenerating}>{isGenerating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Synthesizing Official Template...</> : "Generate Lesson Plans"}</Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="space-y-12 print:space-y-0">
              {lessonPlans.map((lessonPlan, index) => (
                <div key={index} className="bg-white p-10 border shadow-2xl print:shadow-none print:border-none print:p-0 w-full animate-in zoom-in-95 duration-500 relative print:break-after-page">
                  {/* Action Toolbar */}
                  <div className="absolute top-4 right-4 flex gap-2 print:hidden">
                    <Button variant="outline" size="sm" onClick={() => setEditingPlanIndex(editingPlanIndex === index ? null : index)}>
                      {editingPlanIndex === index ? <><X className="h-4 w-4 mr-2" /> Done</> : <><Edit2 className="h-4 w-4 mr-2" /> Edit Plan {index + 1}</>}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleSaveToLibrary(lessonPlan, index)} disabled={isSaving === lessonPlan.planId}>
                      {isSaving === lessonPlan.planId ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                      Save
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-primary text-white border-none">
                      <Printer className="h-4 w-4 mr-2" /> Print
                    </Button>
                  </div>

                  <div className="text-center space-y-0.5 mb-10">
                    <h3 className="text-lg font-black uppercase tracking-widest text-primary/40">Plan {index + 1} of {lessonPlans.length}</h3>
                    <h3 className="text-lg font-black uppercase">MINISTRY OF EDUCATION</h3>
                    <h3 className="text-lg font-black uppercase">{teacherData?.schoolName || lessonPlan.schoolName}</h3>
                    <h2 className="text-xl font-black uppercase underline mt-4 tracking-[0.2em]">{lessonPlan.subject.toUpperCase()} LESSON PLAN</h2>
                  </div>

                  <div className="space-y-1 mb-8">
                    <div className="flex flex-wrap gap-x-4">
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Teacher's Name" value={lessonPlan.teachersName} className="w-[55%]" onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].teachersName = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Form" value={lessonPlan.form} className="w-[40%]" onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].form = v;
                        setLessonPlans(newPlans);
                      }} />
                    </div>
                    <div className="flex flex-wrap gap-x-4">
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Date" value={lessonPlan.date} className="w-[55%]" onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].date = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Time" value={lessonPlan.time} className="w-[40%]" onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].time = v;
                        setLessonPlans(newPlans);
                      }} />
                    </div>
                    <div className="flex flex-wrap gap-x-4">
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Term" value={lessonPlan.term} className="w-[55%]" onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].term = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Duration" value={lessonPlan.duration} className="w-[40%]" onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].duration = v;
                        setLessonPlans(newPlans);
                      }} />
                    </div>
                    <div className="flex flex-wrap gap-x-4">
                      <div className="flex items-baseline gap-2 text-[13px] w-[55%]">
                        <span className="font-bold whitespace-nowrap min-w-[140px]">Enrolment:</span>
                        {editingPlanIndex === index ? (
                          <div className="flex gap-2 items-center">
                            <input className="w-12 bg-primary/5 rounded px-1" type="number" value={lessonPlan.sampleEnrolment?.boys} onChange={e => {
                              const newPlans = [...lessonPlans];
                              newPlans[index].sampleEnrolment.boys = parseInt(e.target.value);
                              setLessonPlans(newPlans);
                            }} /> <span className="opacity-60">Boys</span>
                            <input className="w-12 bg-primary/5 rounded px-1" type="number" value={lessonPlan.sampleEnrolment?.girls} onChange={e => {
                              const newPlans = [...lessonPlans];
                              newPlans[index].sampleEnrolment.girls = parseInt(e.target.value);
                              setLessonPlans(newPlans);
                            }} /> <span className="opacity-60">Girls</span>
                          </div>
                        ) : (
                          <span className="font-medium">{lessonPlan.sampleEnrolment?.boys} Boys {lessonPlan.sampleEnrolment?.girls} Girls</span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-2 text-[13px] w-[40%]">
                        <span className="font-bold whitespace-nowrap min-w-[140px]">Learners Present:</span>
                        {editingPlanIndex === index ? (
                          <div className="flex gap-2 items-center">
                            <input className="w-12 bg-primary/5 rounded px-1" type="number" value={lessonPlan.samplePresent?.boys} onChange={e => {
                              const newPlans = [...lessonPlans];
                              newPlans[index].samplePresent.boys = parseInt(e.target.value);
                              setLessonPlans(newPlans);
                            }} /> <span className="opacity-60">Boys</span>
                            <input className="w-12 bg-primary/5 rounded px-1" type="number" value={lessonPlan.samplePresent?.girls} onChange={e => {
                              const newPlans = [...lessonPlans];
                              newPlans[index].samplePresent.girls = parseInt(e.target.value);
                              setLessonPlans(newPlans);
                            }} /> <span className="opacity-60">Girls</span>
                          </div>
                        ) : (
                          <span className="font-medium">{lessonPlan.samplePresent?.boys} Boys {lessonPlan.samplePresent?.girls} Girls</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-6 space-y-3">
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Position" value={lessonPlan.position} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].position = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Subject" value={lessonPlan.subject} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].subject = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Topic" value={lessonPlan.topic} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].topic = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="Sub-Topic" value={lessonPlan.subTopic} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].subTopic = v;
                        setLessonPlans(newPlans);
                      }} />
                      <TextareaField isEditing={editingPlanIndex === index} label="General Competences" value={lessonPlan.generalCompetences} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].generalCompetences = v;
                        setLessonPlans(newPlans);
                      }} />
                      <TextareaField isEditing={editingPlanIndex === index} label="Specific Competences" value={lessonPlan.specificCompetences} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].specificCompetences = v;
                        setLessonPlans(newPlans);
                      }} />
                      <TextareaField isEditing={editingPlanIndex === index} label="Lesson Goal" value={lessonPlan.lessonGoal} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].lessonGoal = v;
                        setLessonPlans(newPlans);
                      }} />
                      <TextareaField isEditing={editingPlanIndex === index} label="Rationale" value={lessonPlan.rationale} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].rationale = v;
                        setLessonPlans(newPlans);
                      }} />
                      <TextareaField isEditing={editingPlanIndex === index} label="Prior Knowledge" value={lessonPlan.priorKnowledge} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].priorKnowledge = v;
                        setLessonPlans(newPlans);
                      }} />
                      <TextareaField isEditing={editingPlanIndex === index} label="REFERENCES" value={lessonPlan.references} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].references = v;
                        setLessonPlans(newPlans);
                      }} />
                    </div>
                  </div>

                  <div className="space-y-3 mb-8 text-[13px]">
                    <h4 className="font-bold underline uppercase">Learning Environment:</h4>
                    <div className="pl-4 space-y-2">
                      <PlaceholderField isEditing={editingPlanIndex === index} label="(i) Natural" value={lessonPlan.learningEnvironment?.natural} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].learningEnvironment.natural = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="(ii) Artificial" value={lessonPlan.learningEnvironment?.artificial} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].learningEnvironment.artificial = v;
                        setLessonPlans(newPlans);
                      }} />
                      <PlaceholderField isEditing={editingPlanIndex === index} label="(iii) Technological" value={lessonPlan.learningEnvironment?.technological} onChange={(v: string) => {
                        const newPlans = [...lessonPlans];
                        newPlans[index].learningEnvironment.technological = v;
                        setLessonPlans(newPlans);
                      }} />
                    </div>
                    <TextareaField isEditing={editingPlanIndex === index} label="Teaching and Learning Resources / Materials" value={lessonPlan.resources} onChange={(v: string) => {
                      const newPlans = [...lessonPlans];
                      newPlans[index].resources = v;
                      setLessonPlans(newPlans);
                    }} />
                    <PlaceholderField isEditing={editingPlanIndex === index} label="Expected Standards" value={lessonPlan.expectedStandards} onChange={(v: string) => {
                      const newPlans = [...lessonPlans];
                      newPlans[index].expectedStandards = v;
                      setLessonPlans(newPlans);
                    }} />
                  </div>

                  <div className="mb-8 overflow-hidden border-2 border-black">
                    <table className="w-full border-collapse text-[11px] print:w-full">
                      <thead>
                        <tr className="bg-muted/30 border-b-2 border-black">
                          <th className="border-r-2 border-black p-2 font-black uppercase w-[15%]">STAGE/TIME</th>
                          <th className="border-r-2 border-black p-2 font-black uppercase w-[30%]">TEACHER'S ROLE</th>
                          <th className="border-r-2 border-black p-2 font-black uppercase w-[30%]">PUPIL'S ROLE</th>
                          <th className="p-2 font-black uppercase w-[25%]">ASSESSMENT CRITERIA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lessonPlan.steps?.map((step: any, stepIdx: number) => (
                          <tr key={stepIdx} className="border-b border-black last:border-0">
                            <td className="border-r-2 border-black p-2 align-top font-bold">
                              {editingPlanIndex === index ? <Input value={step.stageTime} onChange={(e) => {
                                const newPlans = [...lessonPlans];
                                newPlans[index].steps[stepIdx].stageTime = e.target.value;
                                setLessonPlans(newPlans);
                              }} className="h-6 text-[11px] p-1 border-none bg-primary/5" /> : step.stageTime}
                            </td>
                            <td className="border-r-2 border-black p-2 align-top whitespace-pre-wrap">
                              {editingPlanIndex === index ? <Textarea value={step.teacherRole} onChange={(e) => {
                                const newPlans = [...lessonPlans];
                                newPlans[index].steps[stepIdx].teacherRole = e.target.value;
                                setLessonPlans(newPlans);
                              }} className="min-h-[60px] text-[11px] p-1 border-none bg-primary/5" /> : step.teacherRole}
                            </td>
                            <td className="border-r-2 border-black p-2 align-top whitespace-pre-wrap">
                              {editingPlanIndex === index ? <Textarea value={step.pupilRole} onChange={(e) => {
                                const newPlans = [...lessonPlans];
                                newPlans[index].steps[stepIdx].pupilRole = e.target.value;
                                setLessonPlans(newPlans);
                              }} className="min-h-[60px] text-[11px] p-1 border-none bg-primary/5" /> : step.pupilRole}
                            </td>
                            <td className="p-2 align-top italic whitespace-pre-wrap">
                              {editingPlanIndex === index ? <Textarea value={step.assessmentCriteria} onChange={(e) => {
                                const newPlans = [...lessonPlans];
                                newPlans[index].steps[stepIdx].assessmentCriteria = e.target.value;
                                setLessonPlans(newPlans);
                              }} className="min-h-[60px] text-[11px] p-1 border-none bg-primary/5" /> : step.assessmentCriteria}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-bold underline uppercase text-[13px]">Teacher's Evaluation:</h4>
                    {editingPlanIndex === index ? (
                      <Textarea 
                        value={lessonPlan.evaluation} 
                        onChange={(e) => {
                          const newPlans = [...lessonPlans];
                          newPlans[index].evaluation = e.target.value;
                          setLessonPlans(newPlans);
                        }} 
                        className="min-h-[120px] text-[13px] bg-primary/5 border-none"
                        placeholder="Reflect on the lesson effectiveness and pupil performance..."
                      />
                    ) : (
                      <p className="text-[13px] italic min-h-[120px] p-2 border border-dashed rounded whitespace-pre-wrap">
                        {lessonPlan.evaluation || "………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………"}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="library">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plansLoading ? (
              <div className="col-span-full py-20 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" /></div>
            ) : savedPlans && savedPlans.length > 0 ? (
              savedPlans.map((p) => (
                <Card key={p.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">{p.gradeLevel}</Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeletePlan(p.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{p.topic}</CardTitle>
                    <CardDescription className="flex items-center gap-2"><History className="h-3 w-3" /> {p.createdAt?.toDate().toLocaleDateString()}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <Button className="w-full bg-accent hover:bg-accent/90" onClick={() => handleOpenFromLibrary(p)}>View & Edit</Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <Library className="h-12 w-12 opacity-30" />
                <h3 className="text-xl font-bold">No Plans Saved</h3>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Plan</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
