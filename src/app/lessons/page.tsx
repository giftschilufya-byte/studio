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
  Sparkles
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from "@/firebase"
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

function VisualAid({ prompt }: { prompt?: string }) {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  if (!prompt) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const url = await generateImage({ prompt });
      setImageUrl(url);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Generation Failed', description: 'Could not create visual aid.' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mt-4 print:mt-2">
      {imageUrl ? (
        <div className="rounded-xl overflow-hidden border-2 border-primary/10 shadow-sm bg-white">
          <img src={imageUrl} alt="Visual Aid" className="w-full h-auto object-cover max-h-[400px]" />
          <p className="p-2 text-[10px] italic text-muted-foreground bg-muted/30 text-center">AI-Generated Instructional Aid</p>
        </div>
      ) : (
        <Button 
          variant="outline" 
          size="sm" 
          className="h-8 text-[10px] font-black uppercase tracking-widest gap-2 bg-primary/5 border-primary/20 hover:bg-primary hover:text-white transition-all print:hidden"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
          Generate Visual Aid
        </Button>
      )}
    </div>
  );
}

function LessonPlannerContent() {
  const searchParams = useSearchParams()
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("planner")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [generatedLessons, setGeneratedLessons] = React.useState<Array<{ content: GenerateLessonPlanOutput, date: string }>>([])
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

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
      gradeLevel: searchParams.get('gradeLevel') || "Form 2",
      subject: searchParams.get('subject') || "History",
      durationMinutes: 45,
      templateType: "inquiry",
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

  // Watch subject and grade to find matching schemes automatically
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
        description: "Could not craft lesson plan sequence. Please check your inputs.",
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
        description: `${generatedLessons.length} plan(s) added to your professional library.`,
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
      durationMinutes: saved.content.durationMinutes || 45,
      templateType: saved.content.templateType || "inquiry",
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
          <h1 className="text-3xl font-headline font-bold text-primary">Dynamic Lesson Planner</h1>
          <p className="text-muted-foreground">Competence-based 40-60 min plans with multi-part sequence support.</p>
        </div>
        {generatedLessons.length > 0 && activeTab === 'planner' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveLessons} disabled={isSaving} className="bg-primary text-white hover:bg-primary/90">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save sequence to Library
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-accent text-white border-none hover:bg-accent/90">
              <Printer className="h-4 w-4 mr-2" /> Export to PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => setGeneratedLessons([])}>New Plan</Button>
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
            {/* Curriculum Alignment Card */}
            <Card className="border-none shadow-md bg-white overflow-hidden">
              <CardHeader className="bg-primary/5 pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  Curriculum Source
                </CardTitle>
                <CardDescription>Aligned with your saved schemes.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {matchingSchemes.length > 0 ? (
                  <div className="space-y-4">
                    <div className="p-3 rounded-lg bg-green-50 border border-green-100 flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-black uppercase text-green-700">Scheme Detected</p>
                        <p className="text-xs font-medium text-green-600">Found {matchingSchemes.length} matching scheme(s).</p>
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

            <div className="p-6 bg-accent/5 rounded-2xl border border-accent/10 space-y-3">
              <div className="flex items-center gap-2 text-accent">
                <Layers className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">Sequence Logic</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                When splitting a topic into a sequence, the AI automatically structures the content to flow from foundational introduction to advanced application over several sessions.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 print:block print:w-full">
            {generatedLessons.length === 0 ? (
              <Card className="border-none shadow-xl bg-white h-full">
                <CardHeader>
                  <CardTitle>Lesson Parameters</CardTitle>
                  <CardDescription>Refine the details for your competence-based instruction.</CardDescription>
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
                              <FormLabel>Grade / Form Level</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-12">
                                    <SelectValue placeholder="Level" />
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
                        name="topic"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Lesson Topic Focus</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. Simultaneous Equations" {...field} className="h-12" />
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
                              <FormLabel>Pedagogical Strategy</FormLabel>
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
                          <CardDescription className="text-xs">Split this topic into multiple lesson plans if required.</CardDescription>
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
                          <><Loader2 className="mr-2 h-6 w-6 animate-spin" /> Synthesizing Professional sequence...</>
                        ) : (
                          "Generate Aligned Lesson Sequence"
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-12 animate-in fade-in zoom-in-95 duration-500 print:space-y-8 print:w-full">
                {generatedLessons.map((lesson, idx) => (
                  <Card key={idx} className="border-none shadow-lg overflow-hidden bg-white print:shadow-none print:border print:rounded-none print:w-full print:break-after-page">
                    <CardHeader className="bg-primary text-white space-y-2 print:bg-white print:text-black print:border-b-2 print:border-primary">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-2">
                          <Badge variant="outline" className="text-white border-white/40 uppercase tracking-widest text-[10px] print:text-primary print:border-primary">
                            {lesson.content.templateType}
                          </Badge>
                          {generatedLessons.length > 1 && (
                            <Badge className="bg-accent text-white font-black text-[10px] border-none">
                              PART {idx + 1} OF {generatedLessons.length}
                            </Badge>
                          )}
                        </div>
                        <div className="flex gap-4 text-xs font-bold uppercase text-white/80 print:text-black">
                          <span className="flex items-center gap-1"><CalendarIcon className="h-3 w-3" /> {new Date(lesson.date).toLocaleDateString()}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {lesson.content.durationMinutes}m</span>
                        </div>
                      </div>
                      <CardTitle className="text-3xl font-headline font-black uppercase print:text-2xl">{lesson.content.lessonTitle}</CardTitle>
                    </CardHeader>
                    
                    <CardContent className="p-0">
                      <div className="p-6 space-y-8 print:p-4 print:space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
                          <div className="space-y-3">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Competence Objectives</h3>
                            <div className="bg-muted/30 rounded-lg border p-4 print:bg-white print:p-0 print:border-none">
                              <ul className="space-y-3">
                                {lesson.content.learningObjectives.map((obj, i) => (
                                  <li key={i} className="text-sm flex gap-3">
                                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 print:text-black" />
                                    {obj}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Instructional Materials</h3>
                            <div className="bg-muted/30 rounded-lg border p-4 print:bg-white print:p-0 print:border-none">
                              <div className="flex flex-wrap gap-2">
                                {lesson.content.materialsNeeded.map((mat, i) => (
                                  <Badge key={i} variant="secondary" className="bg-white border text-primary font-bold print:text-black print:border-black">
                                    {mat}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Lesson Sequence</h3>
                          <div className="rounded-lg border overflow-hidden print:border-black">
                            <Table className="border-collapse border">
                              <TableHeader className="bg-muted/50 print:bg-muted/10">
                                <TableRow>
                                  <TableHead className="w-[100px] font-black uppercase text-[10px] border print:text-black">Timing</TableHead>
                                  <TableHead className="w-[180px] font-black uppercase text-[10px] border print:text-black">Section</TableHead>
                                  <TableHead className="font-black uppercase text-[10px] border print:text-black">Activities & Tasks</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {lesson.content.sections.map((section, i) => (
                                  <TableRow key={i} className="hover:bg-muted/10 transition-colors">
                                    <TableCell className="font-bold text-primary border print:text-black">{section.estimatedTimeMinutes} mins</TableCell>
                                    <TableCell className="font-black uppercase text-xs border print:text-black">{section.sectionTitle}</TableCell>
                                    <TableCell className="border print:text-black">
                                      <div className="space-y-4">
                                        <ul className="space-y-2">
                                          {section.activities.map((act, j) => (
                                            <li key={j} className="text-sm flex gap-2">
                                              <span className="text-primary font-bold print:text-black">•</span>
                                              {act}
                                            </li>
                                          ))}
                                        </ul>
                                        <VisualAid prompt={section.visualAidPrompt} />
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
                          <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3 print:bg-white print:border-black print:rounded-none">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-accent flex items-center gap-2 print:text-black">
                              <AlertCircle className="h-3 w-3" /> Differentiation
                            </h4>
                            <ul className="space-y-2 text-sm">
                              {lesson.content.differentiationStrategies.map((strat, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="text-accent font-bold print:text-black">•</span>
                                  {strat}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3 print:bg-white print:border-black print:rounded-none">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-primary print:text-black">Homework</h4>
                            <p className="text-sm italic text-muted-foreground leading-relaxed print:text-black">
                              {lesson.content.homeworkAssignment}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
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
                    {l.sequencePart && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground uppercase font-black tracking-widest">Part</span>
                        <span className="font-bold">Module {l.sequencePart}</span>
                      </div>
                    )}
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
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated lesson plans will appear here once you save them.</p>
                <Button variant="outline" onClick={() => setActiveTab("planner")}>Create First Plan</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {generatedLessons.length > 0 && activeTab === 'planner' && (
        <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8 print:border-black print:w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left print:grid-cols-3">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">Certified By</h4>
              <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0 print:border-black"></div>
              <p className="text-sm font-medium print:text-black">Head of Department</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1 text-center">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] print:text-black">Ministry of Education</p>
                <p className="text-xs font-medium text-muted-foreground print:text-black">Republic of Zambia</p>
              </div>
            </div>
            <div className="space-y-2 md:text-right print:text-right">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">Audit Log</h4>
              <p className="text-sm font-bold text-primary print:text-black">BATCH ID: LP-SEQ-{generatedLessons[0].content.lessonTitle.substring(0, 3).toUpperCase()}</p>
              <p className="text-[10px] text-muted-foreground print:text-black">Verified: {formattedDate} {formattedTime}</p>
            </div>
          </div>
        </div>
      )}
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
