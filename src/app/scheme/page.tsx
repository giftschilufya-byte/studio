
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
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
  Loader2, 
  Download, 
  FileUp,
  X,
  Save,
  Trash2,
  BookOpen,
  PlusCircle,
  Library,
  History,
  CalendarDays,
  Zap,
  Printer,
  Plus
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import Link from "next/link"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useDoc } from "@/firebase"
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
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("builder")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [result, setResult] = React.useState<GenerateCurriculumSchemeOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);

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

  // Fetch saved schemes
  const savedSchemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: savedSchemes, isLoading: schemesLoading } = useCollection(savedSchemesQuery);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => setCurrentDateTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "";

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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'text/plain') {
        alert('Please upload a .txt file.');
        return;
      }
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        form.setValue('referenceContent', text);
      };
      reader.readAsText(file);
    }
  };

  const removeFile = () => {
    setFileName(null);
    form.setValue('referenceContent', "");
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateCurriculumScheme(values)
      setResult(data)
    } catch (error: any) {
      console.error(error)
      const message = error.message || String(error)
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        toast({ variant: "destructive", title: "Service Busy", description: "AI generation limits reached. Please wait 15 seconds." })
      } else {
        toast({ variant: "destructive", title: "Generation Failed", description: "Failed to design curriculum scheme." })
      }
    } finally {
      setIsGenerating(false)
    }
  }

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
    toast({ variant: "destructive", title: "Scheme Removed", description: "Record deleted." });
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

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <div className="print:hidden">
        <OfficialHeader />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Scheme Builder</h1>
          <p className="text-muted-foreground">Strategic pacing and competence-based planning for the 3-6-6-3 structure.</p>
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
                <Plus className="h-4 w-4 mr-2" /> Start New Scheme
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
            <PlusCircle className="h-4 w-4 mr-2" /> Scheme Builder
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Saved Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="animate-in fade-in slide-in-from-left-4 duration-300 print:block">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:block">
            {!result && (
              <div className="lg:col-span-1 space-y-6 print:hidden">
                <Card className="border-none shadow-md">
                  <CardHeader>
                    <CardTitle className="text-lg">Scheme Form</CardTitle>
                    <CardDescription>Plan your Form or Grade-level scheme.</CardDescription>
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
                              <FormLabel>Level</FormLabel>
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
                          name="termDuration"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Term Weeks</FormLabel>
                              <FormControl><Input type="number" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="curriculumStandards"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Syllabus Detail</FormLabel>
                              <FormControl><Input placeholder="e.g. ECZ 3-6-6-3 Competence Syllabus" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>
                          {isGenerating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Designing...</> : "Generate Scheme"}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className={result ? "lg:col-span-4 print:w-full" : "lg:col-span-3 print:hidden"}>
              {!result ? (
                <div className="h-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-white/50 min-h-[400px]">
                  <BookOpen className="h-16 w-16 mb-4 text-primary/10" />
                  <h3 className="text-xl font-headline font-semibold text-muted-foreground">Term Planner</h3>
                  <p className="max-w-xs mt-2 text-muted-foreground/60">Generate a comprehensive week-by-week scheme of work.</p>
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500 print:w-full print:max-w-none">
                  <div className="bg-white p-6 md:p-10 border shadow-lg print:shadow-none print:border-none print:p-0 print:w-full">
                    {/* Official Document Header */}
                    <div className="text-center space-y-1 mb-8 border-b-2 border-black pb-4">
                      <h3 className="text-sm font-black uppercase tracking-[0.2em]">Republic of Zambia</h3>
                      <h2 className="text-lg font-black uppercase tracking-widest">Ministry of Education</h2>
                      <h1 className="text-xl font-black uppercase mt-2">
                        {form.getValues().subject.toUpperCase()} SCHEME OF WORK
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
                          <span className="font-black uppercase w-28 shrink-0">Term Duration:</span>
                          <span className="font-medium">{form.getValues().termDuration} Weeks</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-black uppercase w-28 shrink-0">Date Printed:</span>
                          <span className="font-medium">{formattedDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* Section 1: Curriculum Standards */}
                    <div className="mb-8 text-[13px]">
                      <h3 className="font-black uppercase text-xs mb-1 underline">1. Curriculum Standards / Syllabus</h3>
                      <p className="leading-relaxed">{form.getValues().curriculumStandards}</p>
                    </div>

                    {/* Section 2: Weekly Breakdown Table */}
                    <div className="mb-8 print:break-inside-avoid">
                      <h3 className="font-black uppercase text-xs mb-2 underline">2. Weekly Breakdown</h3>
                      <table className="w-full border-collapse border-2 border-black text-[11px]">
                        <thead>
                          <tr className="bg-muted/30">
                            <th className="border-2 border-black p-1 font-black uppercase w-12 text-center">Week</th>
                            <th className="border-2 border-black p-1 font-black uppercase w-48 text-left">Competence Theme / Topic</th>
                            <th className="border-2 border-black p-1 font-black uppercase text-left">Learning Objectives</th>
                            <th className="border-2 border-black p-1 font-black uppercase w-40 text-left">Key Activities</th>
                            <th className="border-2 border-black p-1 font-black uppercase w-24 text-center">Pacing</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.schemeOfWork?.map((week, i) => (
                            <tr key={i}>
                              <td className="border-2 border-black p-2 font-black text-center align-top">{week.week}</td>
                              <td className="border-2 border-black p-2 align-top font-bold">{week.topic}</td>
                              <td className="border-2 border-black p-2 align-top">
                                <ul className="list-disc pl-3">
                                  {week.learningObjectives.map((obj, j) => <li key={j}>{obj}</li>)}
                                </ul>
                              </td>
                              <td className="border-2 border-black p-2 align-top">
                                <div className="flex flex-wrap gap-1">
                                  {week.keyActivities.map((act, j) => (
                                    <span key={j} className="border border-black px-1 rounded-sm text-[9px]">{act}</span>
                                  ))}
                                </div>
                              </td>
                              <td className="border-2 border-black p-2 text-center text-[10px] italic align-top">{week.pacingNotes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Section 3: Professional Remarks */}
                    <div className="mb-8 print:break-inside-avoid">
                      <h3 className="font-black uppercase text-xs mb-1 underline">3. Professional Remarks</h3>
                      <div className="p-3 border-2 border-black bg-muted/5 min-h-[80px] text-[13px] italic">
                        Record any adjustments or remarks for official review...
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
            {schemesLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Accessing Scheme Archives...</p>
              </div>
            ) : savedSchemes && savedSchemes.length > 0 ? (
              savedSchemes.map((s) => (
                <Card key={s.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        {s.gradeLevel}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteScheme(s.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{s.subject}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <History className="h-3 w-3" /> Saved {s.createdAt?.toDate().toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Duration</span>
                      <span className="font-bold">{s.termDuration} Weeks</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(s)}>
                      <BookOpen className="h-4 w-4" /> View Full Scheme
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <Library className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">Archive Empty</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated schemes will appear here.</p>
                <Button variant="outline" onClick={() => setActiveTab("builder")}>Create First Scheme</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
