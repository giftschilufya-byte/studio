
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useSearchParams } from "next/navigation"
import { 
  generateStudyNotes, 
  GenerateStudyNotesOutput 
} from "@/ai/flows/generate-study-notes"
import { generateImage } from "@/ai/flows/generate-image"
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
  Loader2, 
  FileDown, 
  Save, 
  Trash2, 
  BookOpen, 
  Plus,
  StickyNote,
  Highlighter,
  Layout,
  Library,
  History,
  Printer,
  Sparkles,
  ImageIcon
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, addDocumentNonBlocking, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from "@/firebase"
import { collection, serverTimestamp, query, where, doc } from "firebase/firestore"
import { toast } from "@/hooks/use-toast"

const formSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  subject: z.string().min(1, "Subject is required"),
  gradeLevel: z.string().min(1, "Level is required"),
  depth: z.enum(['Brief', 'Detailed', 'Comprehensive']),
  focus: z.enum(['General', 'Exam Prep', 'Simplified']),
})

function NoteVisualAid({ prompt }: { prompt?: string }) {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  if (!prompt) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      // Use the server action to get an image or a valid placeholder
      const url = await generateImage({ prompt });
      setImageUrl(url);
    } catch (error) {
      console.error("Image generation error:", error);
      toast({ variant: 'destructive', title: 'Visual Error', description: 'Could not render illustration.' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mt-6 mb-8 print:my-4">
      {imageUrl ? (
        <div className="rounded-2xl overflow-hidden border-4 border-white shadow-xl bg-white animate-in zoom-in-95 duration-500">
          <img src={imageUrl} alt="Instructional Visual" className="w-full h-auto object-cover max-h-[500px]" />
          <div className="p-3 bg-primary/5 text-center">
            <p className="text-[10px] font-black uppercase tracking-widest text-primary/60">Professional Pedagogical Illustration</p>
          </div>
        </div>
      ) : (
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 bg-accent/5 border-accent/20 hover:bg-accent hover:text-white transition-all print:hidden h-10"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isGenerating ? "Synthesizing Illustration..." : "Generate Lesson Illustration"}
        </Button>
      )}
    </div>
  );
}

export default function NotesPage() {
  const searchParams = useSearchParams()
  const { firestore, user } = useFirebase()
  const [activeTab, setActiveTab] = React.useState("generator")
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [result, setResult] = React.useState<GenerateStudyNotesOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  // Fetch saved notes
  const savedNotesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'studyNotes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: savedNotes, isLoading: notesLoading } = useCollection(savedNotesQuery);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topic: "",
      subject: "Integrated Science",
      gradeLevel: "Grade 10",
      depth: "Detailed",
      focus: "General",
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
        gradeLevel: gradeLevel || "Grade 10",
        depth: "Detailed",
        focus: "General",
      });
    }
  }, [searchParams, form]);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateStudyNotes(values)
      setResult(data)
    } catch (error: any) {
      console.error(error)
      const message = error.message || String(error)
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        toast({
          variant: "destructive",
          title: "Service Throttled",
          description: "Usage limit reached. Please wait 10-15 seconds and try again.",
        })
      } else {
        toast({
          variant: "destructive",
          title: "Generation Error",
          description: "Failed to generate study notes. Please check your network.",
        })
      }
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveNotes = () => {
    if (!firestore || !user || !result) return;
    setIsSaving(true);
    
    const values = form.getValues();
    const noteRef = collection(firestore, 'studyNotes');
    
    addDocumentNonBlocking(noteRef, {
      userId: user.uid,
      topic: values.topic,
      subject: values.subject,
      gradeLevel: values.gradeLevel,
      depth: values.depth,
      content: result,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({
        title: "Notes Saved",
        description: "Study notes have been added to your professional library.",
      });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDeleteNote = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'studyNotes', id));
    toast({
      variant: "destructive",
      title: "Note Removed",
      description: "The study note has been deleted from your library.",
    });
  };

  const handleOpenSaved = (note: any) => {
    setResult(note.content);
    form.reset({
      topic: note.topic,
      subject: note.subject,
      gradeLevel: note.gradeLevel,
      depth: note.depth as any,
      focus: "General",
    });
    setActiveTab("generator");
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Study Notes Generator</h1>
          <p className="text-muted-foreground">Synthesize academic content into professional classroom handouts.</p>
        </div>
        {result && activeTab === 'generator' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveNotes} disabled={isSaving} className="bg-primary text-white hover:bg-primary/90">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Library
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" /> Print PDF</Button>
            <Button variant="outline" size="sm" onClick={() => setResult(null)}>New Generation</Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8 print:block">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl print:hidden">
          <TabsTrigger value="generator" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <StickyNote className="h-4 w-4 mr-2" /> Notes Creator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Note Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="animate-in fade-in slide-in-from-left-4 duration-300">
          {!result ? (
            <Card className="border-none shadow-xl bg-white max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle>Content Parameters</CardTitle>
                <CardDescription>Specify the subject and topic depth for your study notes.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="topic"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Topic Focus</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Respiratory System in Humans" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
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
                            <FormLabel>Grade/Form Level</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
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
                        name="depth"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Note Depth</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select Depth" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Brief">Brief (Key Points)</SelectItem>
                                <SelectItem value="Detailed">Detailed (Standard)</SelectItem>
                                <SelectItem value="Comprehensive">Comprehensive (Advanced)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="focus"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pedagogical Focus</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select Focus" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="General">General Classroom</SelectItem>
                                <SelectItem value="Exam Prep">Exam Preparation</SelectItem>
                                <SelectItem value="Simplified">Simplified Learning</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full bg-accent hover:bg-accent/90 py-6 text-lg" 
                      disabled={isGenerating}
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Synthesizing Notes...
                        </>
                      ) : (
                        "Generate Study Notes"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 print:w-full">
              <Card className="border-none shadow-xl bg-white overflow-hidden print:shadow-none print:border print:border-black print:rounded-none">
                <CardHeader className="bg-primary text-white p-10 print:bg-white print:text-black print:border-b-2 print:border-primary">
                  <div className="flex justify-between items-start mb-4">
                    <Badge variant="outline" className="text-white border-white/40 uppercase tracking-widest text-[10px] print:text-primary print:border-primary">
                      {form.getValues().depth} | {form.getValues().focus}
                    </Badge>
                    <div className="text-xs font-black text-white/60 print:text-black">{form.getValues().subject} - {form.getValues().gradeLevel}</div>
                  </div>
                  <CardTitle className="text-4xl font-headline font-black uppercase tracking-tight">{result.title}</CardTitle>
                  <CardDescription className="text-white/80 mt-2 text-lg italic print:text-black">
                    {result.introduction}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="p-10 space-y-10 print:p-6 print:space-y-8">
                  {result.sections.map((section, idx) => (
                    <div key={idx} className="space-y-4 print:break-inside-avoid">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-1 bg-primary rounded-full" />
                        <h3 className="text-xl font-headline font-bold text-primary print:text-black">{section.title}</h3>
                      </div>
                      <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap pl-4 print:text-black">
                        {section.content}
                      </div>
                      <NoteVisualAid prompt={section.visualAidPrompt} />
                    </div>
                  ))}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:grid-cols-1">
                    <div className="p-6 bg-muted/30 rounded-2xl border print:bg-transparent print:border-black print:rounded-none">
                      <div className="flex items-center gap-2 mb-4">
                        <Highlighter className="h-5 w-5 text-accent print:text-black" />
                        <h4 className="font-bold uppercase tracking-widest text-xs">Glossary of Terms</h4>
                      </div>
                      <dl className="space-y-4">
                        {result.keyDefinitions.map((def, i) => (
                          <div key={i}>
                            <dt className="font-black text-sm text-primary print:text-black underline">{def.term}</dt>
                            <dd className="text-sm text-muted-foreground mt-1 print:text-black">{def.definition}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 print:bg-transparent print:border-black print:rounded-none">
                      <div className="flex items-center gap-2 mb-4">
                        <Layout className="h-5 w-5 text-primary print:text-black" />
                        <h4 className="font-bold uppercase tracking-widest text-xs">Summary / Conclusion</h4>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed italic print:text-black">
                        {result.summary}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notesLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Retrieving Archives...</p>
              </div>
            ) : savedNotes && savedNotes.length > 0 ? (
              savedNotes.map((n) => (
                <Card key={n.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        {n.gradeLevel}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteNote(n.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{n.topic}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <History className="h-3 w-3" /> Created {n.createdAt?.toDate().toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Subject</span>
                      <span className="font-bold">{n.subject}</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(n)}>
                      <BookOpen className="h-4 w-4" /> View Notes
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <Library className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">No Notes Saved</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated study notes will appear here once you save them to your library.</p>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Notes</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {result && activeTab === 'generator' && (
        <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8 print:border-black print:w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left print:grid-cols-3">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">Authenticated By</h4>
              <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0 print:border-black"></div>
              <p className="text-sm font-medium print:text-black">Subject Coordinator</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1 text-center">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] print:text-black">Ministry of Education</p>
                <p className="text-xs font-medium text-muted-foreground print:text-black">Teaching & Learning Content</p>
              </div>
            </div>
            <div className="space-y-2 md:text-right print:text-right">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">Resource ID</h4>
              <p className="text-sm font-bold text-primary print:text-black">NOTES-{result.title.substring(0, 3).toUpperCase()}-REF</p>
              <p className="text-[10px] text-muted-foreground print:text-black">Verified: {formattedDate} {formattedTime}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
