
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { generateAssessmentItems, GenerateAssessmentItemsOutput } from "@/ai/flows/generate-assessment-items"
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
  ShieldCheck, 
  Loader2, 
  Plus, 
  Copy, 
  Trash2,
  FileText,
  ListOrdered,
  Save,
  Library,
  History,
  BookOpen
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OfficialHeader } from "@/components/official-header"
import { toast } from "@/hooks/use-toast"
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, serverTimestamp, doc, orderBy } from 'firebase/firestore';

const formSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  bloomLevel: z.enum(['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create']),
  numQuestions: z.coerce.number().min(1).max(20),
})

export default function AssessmentBankPage() {
  const { firestore, user } = useFirebase();
  const [activeTab, setActiveTab] = React.useState('generator');
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [items, setItems] = React.useState<GenerateAssessmentItemsOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  // Fetch saved item banks
  const savedQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'savedTests'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
  }, [firestore, user]);

  const { data: savedBanks, isLoading: savedLoading } = useCollection(savedQuery);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topic: "",
      bloomLevel: "Understand",
      numQuestions: 10,
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateAssessmentItems(values)
      setItems(data)
    } catch (error: any) {
      console.error(error)
      toast({ variant: "destructive", title: "Generation Error", description: "Could not generate assessment items." })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveToLibrary = () => {
    if (!firestore || !user || !items) return;
    setIsSaving(true);
    
    const values = form.getValues();
    addDocumentNonBlocking(collection(firestore, 'savedTests'), {
      userId: user.uid,
      subject: "General",
      gradeLevel: "All Levels",
      topic: values.topic,
      testType: "Item Bank",
      content: items,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Bank Saved", description: "Assessment item bank archived in your library." });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDelete = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'savedTests', id));
    toast({ variant: 'destructive', title: "Bank Deleted" });
  };

  const handleOpenSaved = (saved: any) => {
    setItems(saved.content);
    form.reset({
      topic: saved.topic,
      bloomLevel: "Apply",
      numQuestions: saved.content.assessmentItems.length,
    });
    setActiveTab("generator");
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Exam Assistant</h1>
          <p className="text-muted-foreground">Build high-quality item banks by Bloom's Taxonomy levels.</p>
        </div>
        {items && activeTab === 'generator' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveToLibrary} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Library
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}><FileText className="h-4 w-4 mr-2" /> Export to Exam Paper</Button>
            <Button size="sm" className="bg-accent hover:bg-accent/90" onClick={() => setItems(null)}><Plus className="h-4 w-4 mr-2" /> New Generation</Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
          <TabsTrigger value="generator" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Zap className="h-4 w-4 mr-2" /> Item Generator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Bank Library
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {!items && (
              <div className="lg:col-span-1 space-y-6">
                <Card className="border-none shadow-md">
                  <CardHeader>
                    <CardTitle className="text-lg">Generator</CardTitle>
                    <CardDescription>Specify the focus for new questions.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="topic"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Topic</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. Plate Tectonics" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="bloomLevel"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Bloom's Level</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>
                                  <SelectItem value="Remember">Remember</SelectItem>
                                  <SelectItem value="Understand">Understand</SelectItem>
                                  <SelectItem value="Apply">Apply</SelectItem>
                                  <SelectItem value="Analyze">Analyze</SelectItem>
                                  <SelectItem value="Evaluate">Evaluate</SelectItem>
                                  <SelectItem value="Create">Create</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="numQuestions"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Number of Questions</FormLabel>
                              <Select onValueChange={(v) => field.onChange(parseInt(v))} defaultValue={field.value.toString()}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>
                                  <SelectItem value="5">5 Questions</SelectItem>
                                  <SelectItem value="10">10 Questions</SelectItem>
                                  <SelectItem value="15">15 Questions</SelectItem>
                                  <SelectItem value="20">20 Questions</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>
                          {isGenerating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating Items...</> : "Generate Questions"}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className={items ? "lg:col-span-4" : "lg:col-span-3"}>
              {!items ? (
                <div className="h-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-white/50 min-h-[400px]">
                  <ShieldCheck className="h-16 w-16 mb-4 text-primary/10" />
                  <h3 className="text-xl font-headline font-semibold text-muted-foreground">Empty Item Bank</h3>
                  <p className="max-w-xs mt-2 text-muted-foreground/60">Your generated questions will appear here for review and export.</p>
                </div>
              ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <Card className="border-none shadow-lg bg-white overflow-hidden">
                    <CardHeader className="bg-primary text-white">
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle className="text-xl uppercase tracking-widest font-black">Item Bank Report</CardTitle>
                          <CardDescription className="text-white/80">Topic: {form.getValues().topic}</CardDescription>
                        </div>
                        <Badge className="bg-white/20 text-white border-none">{items.assessmentItems.length} Total Items</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table className="border-collapse border">
                        <TableHeader className="bg-muted/50">
                          <TableRow>
                            <TableHead className="w-[60px] font-black uppercase text-xs border text-center">#</TableHead>
                            <TableHead className="w-[120px] font-black uppercase text-xs border">Type</TableHead>
                            <TableHead className="font-black uppercase text-xs border">Assessment Question & Options</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.assessmentItems.map((item, idx) => (
                            <TableRow key={idx} className="hover:bg-muted/5 transition-colors">
                              <TableCell className="font-bold text-primary align-top pt-5 border text-center">{idx + 1}</TableCell>
                              <TableCell className="align-top pt-5 border"><Badge variant="outline" className="uppercase text-[9px] font-bold">{item.type}</Badge></TableCell>
                              <TableCell className="py-5 border">
                                <div className="space-y-4">
                                  <p className="font-bold text-sm leading-relaxed">{item.question}</p>
                                  {item.options && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      {item.options.map((opt, i) => (
                                        <div key={i} className="flex items-center gap-2 p-2 rounded border bg-muted/10 text-xs">
                                          <span className="font-black text-primary/60">{String.fromCharCode(65 + i)}</span>
                                          {opt.text}
                                        </div>
                                      ))}
                                    </div>
                                  )}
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
            </div>
          </div>
        </TabsContent>

        <TabsContent value="library">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Accessing Archives...</p>
              </div>
            ) : savedBanks && savedBanks.length > 0 ? (
              savedBanks.map((b) => (
                <Card key={b.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        {b.testType}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(b.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{b.topic}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <History className="h-3 w-3" /> Saved {b.createdAt?.toDate().toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Items</span>
                      <span className="font-bold">{b.content.assessmentItems.length} Questions</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(b)}>
                      <BookOpen className="h-4 w-4" /> View Item Bank
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <ListOrdered className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">Archive Empty</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated item banks will appear here.</p>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Bank</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
