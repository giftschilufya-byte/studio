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
  ExternalLink,
  FileUp,
  X,
  Save,
  Trash2,
  BookOpen,
  PlusCircle,
  Library,
  History,
  CalendarDays,
  Zap
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import Link from "next/link"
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
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("builder")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [result, setResult] = React.useState<GenerateCurriculumSchemeOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);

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

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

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
        toast({
          variant: "destructive",
          title: "Service Busy",
          description: "AI generation limits reached. Please wait a few moments and try again.",
        })
      } else {
        toast({
          variant: "destructive",
          title: "Generation Failed",
          description: "Failed to design curriculum scheme. Please check your inputs.",
        })
      }
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveScheme = () => {
    if (!firestore || !user || !result) return;
    setIsSaving(true);
    
    const values = form.getValues();
    const schemeRef = collection(firestore, 'schemes');
    
    addDocumentNonBlocking(schemeRef, {
      userId: user.uid,
      subject: values.subject,
      gradeLevel: values.gradeLevel,
      termDuration: values.termDuration,
      curriculumStandards: values.curriculumStandards,
      schemeOfWork: result.schemeOfWork,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({
        title: "Scheme Saved",
        description: "Curriculum scheme has been stored in your professional portal.",
      });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeleteScheme = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'schemes', id));
    toast({
      variant: "destructive",
      title: "Scheme Removed",
      description: "The curriculum scheme has been deleted from your library.",
    });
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
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Curriculum Intelligence</h1>
          <p className="text-muted-foreground">Strategic pacing and competence-based planning for the 3-6-6-3 structure.</p>
        </div>
        {result && activeTab === 'builder' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveScheme} disabled={isSaving} className="bg-primary text-white hover:bg-primary/90">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save to Portal
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}><Download className="h-4 w-4 mr-2" /> Print PDF</Button>
            <Button variant="outline" size="sm" onClick={() => setResult(null)}>New Plan</Button>
          </div>
        )}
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

        <TabsContent value="builder" className="animate-in fade-in slide-in-from-left-4 duration-300">
          {!result ? (
            <Card className="border-none shadow-xl bg-white max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle>Define Term Parameters</CardTitle>
                <CardDescription>Plan your Form or Grade-level scheme using the competence-based framework.</CardDescription>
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
                            <FormLabel>Level (3-6-6-3 Structure)</FormLabel>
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
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="termDuration"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Term Duration (Weeks)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormItem>
                        <FormLabel>Curriculum Reference (.txt)</FormLabel>
                        <FormControl>
                          <div className="flex flex-col gap-2">
                            {!fileName ? (
                              <div className="relative">
                                <Input 
                                  type="file" 
                                  accept=".txt" 
                                  onChange={handleFileUpload} 
                                  className="cursor-pointer opacity-0 absolute inset-0 z-10"
                                />
                                <div className="flex items-center justify-center p-2 border-2 border-dashed rounded-md bg-muted/30 text-muted-foreground text-xs">
                                  <FileUp className="h-4 w-4 mr-2" /> Upload reference
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between p-2 bg-primary/5 border border-primary/20 rounded-md text-xs font-medium text-primary">
                                <span className="truncate">{fileName}</span>
                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={removeFile}>
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </FormControl>
                      </FormItem>
                    </div>

                    <FormField
                      control={form.control}
                      name="curriculumStandards"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Syllabus Detail</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Form 1 History Competence Syllabus" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      className="w-full bg-accent hover:bg-accent/90 py-6 text-lg" 
                      disabled={isGenerating}
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Designing Scheme...
                        </>
                      ) : (
                        "Generate Term Scheme"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300 print:w-full">
              <Card className="border-none shadow-md bg-white overflow-hidden print:shadow-none print:border print:border-black print:rounded-none">
                <CardHeader className="bg-primary/5 border-b print:bg-transparent print:border-black">
                  <div className="flex flex-wrap gap-6 text-sm">
                    <div className="space-y-1">
                      <span className="text-muted-foreground uppercase text-[10px] font-bold print:text-black">Subject</span>
                      <p className="font-bold text-primary print:text-black">{form.getValues().subject}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-muted-foreground uppercase text-[10px] font-bold print:text-black">Level</span>
                      <p className="font-bold text-primary print:text-black">{form.getValues().gradeLevel}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-muted-foreground uppercase text-[10px] font-bold print:text-black">Duration</span>
                      <p className="font-bold text-primary print:text-black">{form.getValues().termDuration} Weeks</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table className="border-collapse border">
                    <TableHeader className="bg-muted/30 print:bg-muted/10">
                      <TableRow>
                        <TableHead className="w-[80px] font-black text-xs uppercase text-center border print:text-black">Week</TableHead>
                        <TableHead className="w-[200px] font-black text-xs uppercase border print:text-black">Competence Theme</TableHead>
                        <TableHead className="font-black text-xs uppercase border print:text-black">Learning Objectives</TableHead>
                        <TableHead className="font-black text-xs uppercase border print:text-black">Activities</TableHead>
                        <TableHead className="w-[120px] text-right font-black text-xs uppercase border print:hidden">Next Step</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.schemeOfWork.map((week) => (
                        <TableRow key={week.week} className="hover:bg-muted/10 transition-colors">
                          <TableCell className="text-center font-bold text-primary border print:text-black">{week.week}</TableCell>
                          <TableCell className="border print:text-black">
                            <div className="font-bold">{week.topic}</div>
                            <div className="text-[10px] text-muted-foreground italic mt-1 print:text-black/70">{week.pacingNotes}</div>
                          </TableCell>
                          <TableCell className="border print:text-black">
                            <ul className="space-y-1">
                              {week.learningObjectives.map((obj, idx) => (
                                <li key={idx} className="text-xs flex gap-2">
                                  <span className="text-primary font-bold print:text-black">•</span>
                                  {obj}
                                </li>
                              ))}
                            </ul>
                          </TableCell>
                          <TableCell className="border print:text-black">
                            <div className="flex flex-wrap gap-1">
                              {week.keyActivities.map((act, idx) => (
                                <Badge key={idx} variant="secondary" className="text-[9px] font-normal rounded-sm print:bg-transparent print:border print:border-black">
                                  {act}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right border print:hidden">
                            <div className="flex flex-col gap-1">
                              <Button variant="ghost" size="sm" className="h-7 text-[10px] px-2 font-bold" asChild>
                                <Link href={`/lessons?topic=${encodeURIComponent(week.topic)}&gradeLevel=${encodeURIComponent(form.getValues().gradeLevel)}&subject=${encodeURIComponent(form.getValues().subject)}`}>
                                  <Zap className="h-3 w-3 mr-1 text-primary" /> Plan Lesson
                                </Link>
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 text-[10px] px-2 font-bold" asChild>
                                <Link href={`/forecast?week=${week.week}&subject=${encodeURIComponent(form.getValues().subject)}&gradeLevel=${encodeURIComponent(form.getValues().gradeLevel)}`}>
                                  <CalendarDays className="h-3 w-3 mr-1 text-accent" /> Forecast
                                </Link>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300">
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
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Topics</span>
                      <span className="font-bold">{s.schemeOfWork?.length || 0} Themes</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(s)}>
                      <BookOpen className="h-4 w-4" /> Open Full Scheme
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
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated schemes will appear here once you save them to the portal.</p>
                <Button variant="outline" onClick={() => setActiveTab("builder")}>Start First Scheme</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {result && activeTab === 'builder' && (
        <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8 print:border-black print:w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left print:grid-cols-3">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">Approved By</h4>
              <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0 print:border-black"></div>
              <p className="text-sm font-medium print:text-black">Academic Committee Head</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1 text-center">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] print:text-black">Ministry of Education</p>
                <p className="text-xs font-medium text-muted-foreground print:text-black">3-6-6-3 Structure Certified</p>
              </div>
            </div>
            <div className="space-y-2 md:text-right print:text-right">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">Authenticity</h4>
              <p className="text-sm font-bold text-primary print:text-black">SCHEME ID: ZAM-3663-CDC</p>
              <p className="text-[10px] text-muted-foreground print:text-black">Generated: {formattedDate} {formattedTime}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
