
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
  Edit2,
  Save,
  Trash2,
  Library,
  Plus,
  X,
  History,
  StickyNote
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

  const savedPlansQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'lessonPlans'), where('userId', '==', user.uid));
  }, [firestore, user]);
  const { data: savedPlans, isLoading: plansLoading } = useCollection(savedPlansQuery);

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
        schoolName: 'LUKULU DAY SECONDARY SCHOOL',
        date: formattedDate,
        form: values.gradeLevel,
        time: "08:30 - 09:10",
        position: teacherData?.position || "Class Teacher",
        term: "1",
        duration: `${values.durationMinutes} Minutes`,
        evaluation: ""
      }
      setLessonPlan(extendedPlan)
    } catch (error: any) {
      console.error(error)
      toast({ variant: "destructive", title: "Error", description: "AI service busy. Please try again in 10 seconds." })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveToLibrary = () => {
    if (!firestore || !user || !lessonPlan) return;
    setIsSaving(true);
    addDocumentNonBlocking(collection(firestore, 'lessonPlans'), {
      userId: user.uid,
      subject: lessonPlan.subject,
      gradeLevel: lessonPlan.form,
      topic: lessonPlan.topic,
      content: lessonPlan,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Plan Saved", description: "Lesson plan archived in your library." });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeletePlan = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'lessonPlans', id));
    toast({ variant: 'destructive', title: "Plan Deleted" });
  };

  const handleOpenFromLibrary = (saved: any) => {
    setLessonPlan(saved.content);
    setActiveTab("generator");
    setIsEditing(false);
  };

  const PlaceholderInput = ({ value, label, onChange, className = "" }: any) => {
    if (!isEditing) {
      return (
        <div className={`flex items-baseline gap-1 text-[13px] ${className}`}>
          <span className="font-bold whitespace-nowrap">{label}:</span>
          <span className="border-b border-black/10 flex-1 min-w-[20px]">{value || "…………"}</span>
        </div>
      );
    }
    return (
      <div className={`flex items-center gap-1 text-[13px] ${className}`}>
        <span className="font-bold whitespace-nowrap">{label}:</span>
        <input 
          value={value} 
          onChange={(e) => onChange(e.target.value)} 
          className="flex-1 border-none bg-primary/5 px-1 outline-none font-medium h-6 rounded"
        />
      </div>
    );
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Lesson Planner</h1>
          <p className="text-muted-foreground">Official MOE (Lukulu Day) Lesson Plan Template.</p>
        </div>
        <div className="flex gap-2">
          {lessonPlan && activeTab === 'generator' ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)} className={isEditing ? "bg-accent text-white border-none" : ""}>
                {isEditing ? <><X className="h-4 w-4 mr-2" /> Finish Editing</> : <><Edit2 className="h-4 w-4 mr-2" /> Edit Plan</>}
              </Button>
              <Button variant="outline" size="sm" onClick={handleSaveToLibrary} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-primary text-white border-none">
                <Printer className="h-4 w-4 mr-2" /> Print PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => setLessonPlan(null)} className="bg-accent text-white border-none">
                <Plus className="h-4 w-4 mr-2" /> New Plan
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => { setLessonPlan(null); setActiveTab("generator"); }} className="bg-primary text-white border-none">
              <Plus className="h-4 w-4 mr-2" /> New Lesson Plan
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
          {!lessonPlan ? (
            <div className="max-w-2xl mx-auto">
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle>Planner Parameters</CardTitle>
                  <CardDescription>Fill details to generate the Lukulu Day formatted plan.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField control={form.control} name="subject" render={({ field }) => (
                        <FormItem><FormLabel>Subject</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ZAMBIAN_SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="topic" render={({ field }) => (
                        <FormItem><FormLabel>Topic</FormLabel><FormControl><Input placeholder="e.g. Fractions" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="gradeLevel" render={({ field }) => (
                        <FormItem><FormLabel>Grade/Form</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ZAMBIAN_GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                      )} />
                      <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>{isGenerating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : "Generate Template"}</Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="bg-white p-10 border shadow-2xl print:shadow-none print:border-none print:p-0 w-full animate-in zoom-in-95 duration-500">
              {/* Header */}
              <div className="text-center space-y-0.5 mb-8">
                <h3 className="text-lg font-black uppercase">MINISTRY OF EDUCATION</h3>
                <h3 className="text-lg font-black uppercase">LUKULU DAY SECONDARY SCHOOL</h3>
                <h2 className="text-xl font-black uppercase underline mt-2 tracking-[0.2em]">LESSON PLAN</h2>
              </div>

              {/* Top Block */}
              <div className="space-y-3 mb-8">
                <div className="grid grid-cols-2 gap-x-12 gap-y-3">
                  <PlaceholderInput label="Teacher's Name" value={lessonPlan.teachersName} onChange={(v: string) => setLessonPlan({ ...lessonPlan, teachersName: v })} />
                  <PlaceholderInput label="Date" value={lessonPlan.date} onChange={(v: string) => setLessonPlan({ ...lessonPlan, date: v })} />
                  
                  <PlaceholderInput label="Form" value={lessonPlan.form} onChange={(v: string) => setLessonPlan({ ...lessonPlan, form: v })} />
                  <PlaceholderInput label="Time" value={lessonPlan.time} onChange={(v: string) => setLessonPlan({ ...lessonPlan, time: v })} />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <PlaceholderInput label="Position" value={lessonPlan.position} onChange={(v: string) => setLessonPlan({ ...lessonPlan, position: v })} />
                  <PlaceholderInput label="Term" value={lessonPlan.term} onChange={(v: string) => setLessonPlan({ ...lessonPlan, term: v })} />
                  <PlaceholderInput label="Duration" value={lessonPlan.duration} onChange={(v: string) => setLessonPlan({ ...lessonPlan, duration: v })} />
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex gap-8 items-baseline">
                    <PlaceholderInput label="Subject" className="flex-1" value={lessonPlan.subject} onChange={(v: string) => setLessonPlan({ ...lessonPlan, subject: v })} />
                    <div className="flex gap-4 text-[13px] font-bold">
                      <span>Enrolment: {isEditing ? <input className="w-8 bg-primary/5 text-center" value={lessonPlan.sampleEnrolment?.boys} onChange={(e) => setLessonPlan({...lessonPlan, sampleEnrolment: {...lessonPlan.sampleEnrolment, boys: e.target.value}})} /> : lessonPlan.sampleEnrolment?.boys} Boys</span>
                      <span>{isEditing ? <input className="w-8 bg-primary/5 text-center" value={lessonPlan.sampleEnrolment?.girls} onChange={(e) => setLessonPlan({...lessonPlan, sampleEnrolment: {...lessonPlan.sampleEnrolment, girls: e.target.value}})} /> : lessonPlan.sampleEnrolment?.girls} Girls</span>
                    </div>
                  </div>
                  <div className="flex gap-4 text-[13px] font-bold justify-end">
                    <span>Learners Present: {isEditing ? <input className="w-8 bg-primary/5 text-center" value={lessonPlan.samplePresent?.boys} onChange={(e) => setLessonPlan({...lessonPlan, samplePresent: {...lessonPlan.samplePresent, boys: e.target.value}})} /> : lessonPlan.samplePresent?.boys} Boys</span>
                    <span>{isEditing ? <input className="w-8 bg-primary/5 text-center" value={lessonPlan.samplePresent?.girls} onChange={(e) => setLessonPlan({...lessonPlan, samplePresent: {...lessonPlan.samplePresent, girls: e.target.value}})} /> : lessonPlan.samplePresent?.girls} Girls</span>
                  </div>
                </div>

                <PlaceholderInput label="Topic" value={lessonPlan.topic} onChange={(v: string) => setLessonPlan({ ...lessonPlan, topic: v })} />
                <PlaceholderInput label="Sub-Topic" value={lessonPlan.subTopic} onChange={(v: string) => setLessonPlan({ ...lessonPlan, subTopic: v })} />
                <PlaceholderInput label="General Competences" value={lessonPlan.generalCompetences} onChange={(v: string) => setLessonPlan({ ...lessonPlan, generalCompetences: v })} />
                <PlaceholderInput label="Specific Competences" value={lessonPlan.specificCompetences} onChange={(v: string) => setLessonPlan({ ...lessonPlan, specificCompetences: v })} />
                <PlaceholderInput label="Lesson Goal" value={lessonPlan.lessonGoal} onChange={(v: string) => setLessonPlan({ ...lessonPlan, lessonGoal: v })} />
                <PlaceholderInput label="Rationale" value={lessonPlan.rationale} onChange={(v: string) => setLessonPlan({ ...lessonPlan, rationale: v })} />
                <PlaceholderInput label="Prior Knowledge" value={lessonPlan.priorKnowledge} onChange={(v: string) => setLessonPlan({ ...lessonPlan, priorKnowledge: v })} />
                <PlaceholderInput label="REFERENCES" value={lessonPlan.references} onChange={(v: string) => setLessonPlan({ ...lessonPlan, references: v })} />
              </div>

              {/* Learning Environment */}
              <div className="space-y-2 mb-8 text-[13px]">
                <h4 className="font-bold underline uppercase">Learning Environment:</h4>
                <div className="pl-4 space-y-1">
                  <PlaceholderInput label="(i) Natural" value={lessonPlan.learningEnvironment?.natural} onChange={(v: string) => setLessonPlan({ ...lessonPlan, learningEnvironment: { ...lessonPlan.learningEnvironment, natural: v } })} />
                  <PlaceholderInput label="(ii) Artificial" value={lessonPlan.learningEnvironment?.artificial} onChange={(v: string) => setLessonPlan({ ...lessonPlan, learningEnvironment: { ...lessonPlan.learningEnvironment, artificial: v } })} />
                  <PlaceholderInput label="(iii) Technological" value={lessonPlan.learningEnvironment?.technological} onChange={(v: string) => setLessonPlan({ ...lessonPlan, learningEnvironment: { ...lessonPlan.learningEnvironment, technological: v } })} />
                </div>
                <PlaceholderInput label="Teaching and Learning Resources / Materials" value={lessonPlan.resources} onChange={(v: string) => setLessonPlan({ ...lessonPlan, resources: v })} />
                <PlaceholderInput label="Expected Standards" value={lessonPlan.expectedStandards} onChange={(v: string) => setLessonPlan({ ...lessonPlan, expectedStandards: v })} />
              </div>

              {/* Instructional Table */}
              <div className="mb-8 overflow-hidden border-2 border-black">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-muted/30 border-b-2 border-black">
                      <th className="border-r-2 border-black p-2 font-black uppercase w-24">STAGE/TIME</th>
                      <th className="border-r-2 border-black p-2 font-black uppercase">TEACHER'S ROLE</th>
                      <th className="border-r-2 border-black p-2 font-black uppercase">PUPIL'S ROLE</th>
                      <th className="p-2 font-black uppercase w-48">ASSESSMENT CRITERIA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lessonPlan.steps?.map((step: any, i: number) => (
                      <tr key={i} className="border-b border-black last:border-0">
                        <td className="border-r-2 border-black p-2 align-top font-bold">
                          {isEditing ? <Input value={step.stageTime} onChange={(e) => {
                            const newSteps = [...lessonPlan.steps];
                            newSteps[i].stageTime = e.target.value;
                            setLessonPlan({...lessonPlan, steps: newSteps});
                          }} className="h-6 text-[11px] p-1 border-none bg-primary/5" /> : step.stageTime}
                        </td>
                        <td className="border-r-2 border-black p-2 align-top">
                          {isEditing ? <Textarea value={step.teacherRole} onChange={(e) => {
                            const newSteps = [...lessonPlan.steps];
                            newSteps[i].teacherRole = e.target.value;
                            setLessonPlan({...lessonPlan, steps: newSteps});
                          }} className="min-h-[60px] text-[11px] p-1 border-none bg-primary/5" /> : step.teacherRole}
                        </td>
                        <td className="border-r-2 border-black p-2 align-top">
                          {isEditing ? <Textarea value={step.pupilRole} onChange={(e) => {
                            const newSteps = [...lessonPlan.steps];
                            newSteps[i].pupilRole = e.target.value;
                            setLessonPlan({...lessonPlan, steps: newSteps});
                          }} className="min-h-[60px] text-[11px] p-1 border-none bg-primary/5" /> : step.pupilRole}
                        </td>
                        <td className="p-2 align-top italic">
                          {isEditing ? <Textarea value={step.assessmentCriteria} onChange={(e) => {
                            const newSteps = [...lessonPlan.steps];
                            newSteps[i].assessmentCriteria = e.target.value;
                            setLessonPlan({...lessonPlan, steps: newSteps});
                          }} className="min-h-[60px] text-[11px] p-1 border-none bg-primary/5" /> : step.assessmentCriteria}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Evaluation */}
              <div className="space-y-2">
                <h4 className="font-bold underline uppercase text-[13px]">Evaluation:</h4>
                {isEditing ? (
                  <Textarea 
                    value={lessonPlan.evaluation} 
                    onChange={(e) => setLessonPlan({ ...lessonPlan, evaluation: e.target.value })} 
                    className="min-h-[100px] text-[13px] bg-primary/5 border-none"
                    placeholder="Type lesson evaluation here..."
                  />
                ) : (
                  <p className="text-[13px] italic min-h-[100px] p-2 border border-dashed rounded">
                    {lessonPlan.evaluation || "…………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………………"}
                  </p>
                )}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plansLoading ? (
              <div className="col-span-full py-20 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></div>
            ) : savedPlans && savedPlans.length > 0 ? (
              savedPlans.map((p) => (
                <Card key={p.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white font-black text-[10px] uppercase">{p.gradeLevel}</Badge>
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
