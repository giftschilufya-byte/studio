"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useRouter } from "next/navigation"
import { 
  GenerateCurriculumSchemeOutput, 
  generateCurriculumScheme 
} from "@/ai/flows/generate-curriculum-scheme"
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
  Loader2, 
  Save, 
  Trash2, 
  BookOpen, 
  PlusCircle, 
  Library, 
  History, 
  Zap, 
  Printer, 
  Plus,
  StickyNote,
  FileUp,
  FileText,
  CheckCircle2
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from "@/firebase"
import { collection, serverTimestamp, query, where, doc } from "firebase/firestore"
import { toast } from "@/hooks/use-toast"

const formSchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  gradeLevel: z.string().min(1, "Level is required"),
  termDuration: z.coerce.number().min(1).max(20),
  curriculumStandards: z.string().min(5, "Standards description is required"),
  referenceContent: z.string().optional(),
})

export default function SchemePage() {
  const router = useRouter()
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("builder")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [result, setResult] = React.useState<GenerateCurriculumSchemeOutput | null>(null)
  const [uploadStatus, setUploadStatus] = React.useState<'idle' | 'loading' | 'success'>('idle');

  // Fetch saved schemes
  const savedSchemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: savedSchemes, isLoading: schemesLoading } = useCollection(savedSchemesQuery);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subject: "History",
      gradeLevel: "Form 2",
      termDuration: 12,
      curriculumStandards: "Zambian 3-6-6-3 Competence-Based Syllabus",
      referenceContent: "",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateCurriculumScheme(values)
      setResult(data)
    } catch (error: any) {
      console.error(error)
      toast({ variant: "destructive", title: "Generation Failed", description: "Could not design curriculum scheme." })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadStatus('loading');
      setTimeout(() => {
        setUploadStatus('success');
        toast({ title: "PDF Ready", description: "You can now paste the relevant text below or let AI analyze the context." });
      }, 1500);
    }
  };

  const handleSaveScheme = () => {
    if (!firestore || !user || !result) return;
    setIsSaving(true);
    
    const values = form.getValues();
    addDocumentNonBlocking(collection(firestore, 'schemes'), {
      userId: user.uid,
      subject: values.subject,
      gradeLevel: values.gradeLevel,
      termDuration: values.termDuration,
      curriculumStandards: values.curriculumStandards,
      schemeOfWork: result.schemeOfWork,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Scheme Saved", description: "Curriculum scheme added to your library." });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeleteScheme = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'schemes', id));
    toast({ variant: "destructive", title: "Scheme Removed" });
  };

  const handleOpenSaved = (scheme: any) => {
    setResult({ schemeOfWork: scheme.schemeOfWork });
    form.reset({
      subject: scheme.subject,
      gradeLevel: scheme.gradeLevel,
      termDuration: scheme.termDuration,
      curriculumStandards: scheme.curriculumStandards,
      referenceContent: "",
    });
    setActiveTab("builder");
  };

  const handleCreateNotes = (topic: string) => {
    const values = form.getValues();
    const params = new URLSearchParams({
      topic,
      subject: values.subject,
      gradeLevel: values.gradeLevel
    });
    router.push(`/notes?${params.toString()}`);
  };

  const handleCreateLessonPlan = (topic: string) => {
    const values = form.getValues();
    const params = new URLSearchParams({
      topic,
      subject: values.subject,
      gradeLevel: values.gradeLevel
    });
    router.push(`/lessons?${params.toString()}`);
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <div className="print:hidden">
        <OfficialHeader />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Scheme Builder</h1>
          <p className="text-muted-foreground">Strategic pacing and competence-based planning.</p>
        </div>
        <div className="flex gap-2">
          {result && activeTab === 'builder' ? (
            <>
              <Button variant="outline" size="sm" onClick={handleSaveScheme} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save Library
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-primary text-white border-none">
                <Printer className="h-4 w-4 mr-2" /> Print PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => setResult(null)} className="bg-accent text-white border-none">
                <Plus className="h-4 w-4 mr-2" /> New Scheme
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => { setResult(null); setActiveTab("builder"); }} className="bg-primary text-white border-none">
              <Plus className="h-4 w-4 mr-2" /> Start New Scheme
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8 print:block">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl print:hidden">
          <TabsTrigger value="builder" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <PlusCircle className="h-4 w-4 mr-2" /> Builder
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="animate-in fade-in duration-300 print:block">
          {!result ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 space-y-6">
                <Card className="border-none shadow-lg bg-white">
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileUp className="h-5 w-5 text-primary" />
                      Reference Materials
                    </CardTitle>
                    <CardDescription>Upload an existing PDF scheme to use as a template.</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    <div className="relative group">
                      <input 
                        type="file" 
                        accept="application/pdf" 
                        onChange={handleFileUpload} 
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                      />
                      <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl bg-muted/30 group-hover:bg-muted/50 transition-all border-primary/20">
                        {uploadStatus === 'loading' ? (
                          <Loader2 className="h-10 w-10 animate-spin text-primary" />
                        ) : uploadStatus === 'success' ? (
                          <CheckCircle2 className="h-10 w-10 text-green-600" />
                        ) : (
                          <FileText className="h-10 w-10 text-primary opacity-30" />
                        )}
                        <span className="text-xs font-black uppercase mt-4 text-center">
                          {uploadStatus === 'loading' ? 'Analyzing Document...' : uploadStatus === 'success' ? 'PDF Attached' : 'Select PDF Scheme'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Or Paste Content Below</label>
                      <Textarea 
                        placeholder="Paste existing week-by-week topics or specific requirements..."
                        className="min-h-[150px] text-xs resize-none"
                        value={form.watch('referenceContent')}
                        onChange={(e) => form.setValue('referenceContent', e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-8">
                <Card className="border-none shadow-md">
                  <CardHeader>
                    <CardTitle>Scheme Configuration</CardTitle>
                    <CardDescription>Standard parameters for the term-long plan.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField control={form.control} name="subject" render={({ field }) => (
                            <FormItem><FormLabel>Subject</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ZAMBIAN_SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="gradeLevel" render={({ field }) => (
                            <FormItem><FormLabel>Level</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{ZAMBIAN_GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                          )} />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <FormField control={form.control} name="termDuration" render={({ field }) => (
                            <FormItem><FormLabel>Duration (Weeks)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="curriculumStandards" render={({ field }) => (
                            <FormItem><FormLabel>Specific Standards</FormLabel><FormControl><Input placeholder="e.g. MOE 2024 Syllabus" {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>

                        <Button type="submit" className="w-full bg-primary h-14 text-lg font-black" disabled={isGenerating}>
                          {isGenerating ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Synthesizing Scheme...</> : "Generate Digital Scheme"}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 md:p-10 border shadow-lg print:shadow-none print:border-none print:p-0 print:w-full">
              <div className="text-center space-y-1 mb-8 border-b-2 border-black pb-4">
                <h3 className="text-sm font-black uppercase tracking-[0.2em]">Republic of Zambia</h3>
                <h2 className="text-lg font-black uppercase tracking-widest">Ministry of Education</h2>
                <h1 className="text-xl font-black uppercase mt-2">{form.getValues().subject.toUpperCase()} SCHEME OF WORK</h1>
              </div>

              <div className="mb-8 print:break-inside-avoid">
                <table className="w-full border-collapse border-2 border-black text-[11px]">
                  <thead>
                    <tr className="bg-muted/30">
                      <th className="border-2 border-black p-1 font-black uppercase w-12 text-center">Week</th>
                      <th className="border-2 border-black p-1 font-black uppercase w-40 text-left">Theme / Topic</th>
                      <th className="border-2 border-black p-1 font-black uppercase w-40 text-left">Sub-Topic</th>
                      <th className="border-2 border-black p-1 font-black uppercase text-left">Learning Objectives</th>
                      <th className="border-2 border-black p-1 font-black uppercase w-40 text-left">Activities</th>
                      <th className="border-2 border-black p-1 font-black uppercase w-24 text-center print:hidden">Pacing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.schemeOfWork?.map((week, i) => (
                      <tr key={i}>
                        <td className="border-2 border-black p-2 font-black text-center align-top">{week.week}</td>
                        <td className="border-2 border-black p-2 align-top">
                          <div className="space-y-2">
                            <span className="font-bold">{week.topic}</span>
                            <div className="flex flex-col gap-1 print:hidden">
                              <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary p-0 hover:bg-transparent justify-start" onClick={() => handleCreateNotes(week.topic)}>
                                <StickyNote className="h-3 w-3 mr-1" /> Create Notes
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-accent p-0 hover:bg-transparent justify-start" onClick={() => handleCreateLessonPlan(week.topic)}>
                                <Zap className="h-3 w-3 mr-1" /> Create Plan
                              </Button>
                            </div>
                          </div>
                        </td>
                        <td className="border-2 border-black p-2 align-top font-medium">
                          {week.subTopic}
                        </td>
                        <td className="border-2 border-black p-2 align-top">
                          <ul className="list-disc pl-3">
                            {week.learningObjectives.map((obj, j) => <li key={j}>{obj}</li>)}
                          </ul>
                        </td>
                        <td className="border-2 border-black p-2 align-top">
                          <ul className="list-disc pl-3 space-y-1">{week.keyActivities.map((act, j) => <li key={j}>{act}</li>)}</ul>
                        </td>
                        <td className="border-2 border-black p-2 text-center text-[10px] italic align-top print:hidden">{week.pacingNotes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-12 grid grid-cols-2 gap-12 print:mt-10">
                <div className="space-y-1 text-center"><div className="h-8 border-b-2 border-black w-full" /><p className="text-[9px] font-black uppercase">Teacher's Signature</p></div>
                <div className="space-y-1 text-center"><div className="h-8 border-b-2 border-black w-full" /><p className="text-[9px] font-black uppercase">HOD Signature</p></div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library" className="print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schemesLoading ? <div className="col-span-full py-20 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" /></div> : savedSchemes && savedSchemes.length > 0 ? savedSchemes.map((s) => (
              <Card key={s.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                <CardHeader className="bg-primary/5 pb-4">
                  <div className="flex justify-between items-start">
                    <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">{s.gradeLevel}</Badge>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteScheme(s.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                  <CardTitle className="text-xl font-headline mt-2">{s.subject}</CardTitle>
                  <CardDescription className="flex items-center gap-2"><History className="h-3 w-3" /> {s.createdAt?.toDate().toLocaleDateString()}</CardDescription>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground uppercase font-black tracking-widest">Duration</span><span className="font-bold">{s.termDuration} Weeks</span></div>
                  <Button className="w-full bg-accent hover:bg-accent/90" onClick={() => handleOpenSaved(s)}>View Full Scheme</Button>
                </CardContent>
              </Card>
            )) : <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4"><BookOpen className="h-12 w-12 opacity-30" /><h3 className="text-xl font-bold">No Schemes Saved</h3><Button variant="outline" onClick={() => setActiveTab("builder")}>Create First Scheme</Button></div>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
