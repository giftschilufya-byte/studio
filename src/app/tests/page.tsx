
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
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
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from "@/components/ui/card"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Loader2, 
  FileText, 
  Printer,
  Download,
  Plus,
  BookOpen,
  CalendarDays
} from "lucide-react"
import { OfficialHeader } from "@/components/official-header"
import { generateAssessmentItems, GenerateAssessmentItemsOutput } from "@/ai/flows/generate-assessment-items"
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase"
import { collection, query, where } from "firebase/firestore"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { toast } from "@/hooks/use-toast"

const formSchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  gradeLevel: z.string().min(1, "Grade level is required"),
  topic: z.string().min(2, "Topic is required"),
  testType: z.enum(['Quiz', 'Mid-Term', 'Final Exam', 'Monthly Test']),
  numQuestions: z.coerce.number().min(1).max(20),
  preferredType: z.enum(['multiple-choice', 'short-answer', 'essay', 'mixed']),
})

export default function TestModulePage() {
  const { firestore, user } = useFirebase()
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [testData, setTestData] = React.useState<GenerateAssessmentItemsOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);
  const [selectedSchemeId, setSelectedSchemeId] = React.useState<string | null>(null);

  // Fetch saved schemes for the user
  const schemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'schemes'), 
      where('userId', '==', user.uid)
    ); 
  }, [firestore, user]);

  const { data: savedSchemes, isLoading: schemesLoading } = useCollection(schemesQuery);

  const activeScheme = React.useMemo(() => {
    return savedSchemes?.find(s => s.id === selectedSchemeId);
  }, [savedSchemes, selectedSchemeId]);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subject: "Mathematics",
      gradeLevel: "Grade 10",
      topic: "",
      testType: "Monthly Test",
      numQuestions: 10,
      preferredType: "mixed",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateAssessmentItems({
        topic: values.topic,
        bloomLevel: 'Apply',
        numQuestions: values.numQuestions,
        preferredType: values.preferredType
      })
      setTestData(data)
    } catch (error: any) {
      console.error(error)
      const message = error.message || String(error)
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        toast({
          variant: "destructive",
          title: "Quota Reached",
          description: "The AI is currently busy. Please wait about 10 seconds and try again.",
        })
      } else {
        toast({
          variant: "destructive",
          title: "Generation Error",
          description: "Failed to create examination paper. Please try again later.",
        })
      }
    } finally {
      setIsGenerating(false)
    }
  }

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

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Test Module</h1>
          <p className="text-muted-foreground">Construct structured examination papers with AI assistance.</p>
        </div>
        {testData && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" /> Print Paper</Button>
            <Button size="sm" className="bg-accent hover:bg-accent/90" onClick={() => setTestData(null)}><Plus className="h-4 w-4 mr-2" /> New Test</Button>
          </div>
        )}
      </div>

      {!testData ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="bg-primary/5">
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  Source Curriculum
                </CardTitle>
                <CardDescription>Select a saved scheme to pull topics.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Professional Scheme</label>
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
                        <div className="p-2 text-center text-xs text-muted-foreground italic">No schemes found</div>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {activeScheme && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Curriculum Week</label>
                    <Select onValueChange={(val) => handleWeekSelect(JSON.parse(val))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Week Focus" />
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

            {!selectedSchemeId && (
              <div className="p-6 border-2 border-dashed rounded-xl bg-muted/20 text-center">
                <p className="text-sm text-muted-foreground">Pro-tip: Save your curriculum schemes first to generate aligned tests automatically.</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            <Card className="border-none shadow-xl bg-white h-full">
              <CardHeader>
                <CardTitle>Examination Details</CardTitle>
                <CardDescription>Refine parameters for your formal test paper.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={!!selectedSchemeId}>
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
                            <FormLabel>Grade Level</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={!!selectedSchemeId}>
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

                    <FormField
                      control={form.control}
                      name="topic"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Test Focus / Topic</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter topic..." {...field} />
                          </FormControl>
                          <FormDescription>Pulled from curriculum week or entered manually.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="testType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type of Test</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Format" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Quiz">Quiz</SelectItem>
                                <SelectItem value="Monthly Test">Monthly Test</SelectItem>
                                <SelectItem value="Mid-Term">Mid-Term Examination</SelectItem>
                                <SelectItem value="Final Exam">Final Examination</SelectItem>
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
                            <FormLabel>Question Count</FormLabel>
                            <Select onValueChange={(v) => field.onChange(parseInt(v))} defaultValue={field.value.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Amount" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="5">5 Items</SelectItem>
                                <SelectItem value="10">10 Items</SelectItem>
                                <SelectItem value="15">15 Items</SelectItem>
                                <SelectItem value="20">20 Items</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="preferredType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Question Format</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="mixed">Mixed Types</SelectItem>
                              <SelectItem value="multiple-choice">Multiple Choice</SelectItem>
                              <SelectItem value="short-answer">Short Answers</SelectItem>
                              <SelectItem value="essay">Paragraph / Essay</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      className="w-full bg-primary py-6 text-lg" 
                      disabled={isGenerating}
                    >
                      {isGenerating ? (
                        <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Drafting Examination Paper...</>
                      ) : (
                        "Generate Aligned Test"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="border-none shadow-lg overflow-hidden bg-white">
            <CardHeader className="bg-primary/5 border-b text-center py-10">
              <h2 className="text-2xl font-headline font-black uppercase tracking-widest">{form.getValues().testType}</h2>
              <div className="mt-4 flex flex-wrap justify-center gap-6 text-sm font-bold uppercase text-primary">
                <span>SUBJECT: {form.getValues().subject}</span>
                <span>GRADE: {form.getValues().gradeLevel}</span>
                <span>TIME ALLOWED: 1 HOUR</span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table className="border-collapse border">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[80px] font-black uppercase text-xs border text-center">No.</TableHead>
                    <TableHead className="font-black uppercase text-xs border">Examination Question</TableHead>
                    <TableHead className="w-[100px] text-right font-black uppercase text-xs border">Marks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {testData.assessmentItems.map((item, idx) => (
                    <TableRow key={idx} className="hover:bg-muted/5">
                      <TableCell className="font-bold border text-center">{idx + 1}</TableCell>
                      <TableCell className="py-6 border">
                        <div className="space-y-4">
                          <p className="font-bold leading-relaxed">{item.question}</p>
                          {item.options && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                              {item.options.map((opt, i) => (
                                <div key={i} className="flex items-center gap-3 text-sm">
                                  <span className="h-6 w-6 rounded-full border border-primary/20 flex items-center justify-center text-[10px] font-black shrink-0">
                                    {String.fromCharCode(65 + i)}
                                  </span>
                                  {opt.text}
                                </div>
                              ))}
                            </div>
                          )}
                          {(item.type === 'short-answer' || item.type === 'essay') && (
                            <div className="mt-4 space-y-2">
                              {Array.from({ length: item.type === 'essay' ? 6 : 3 }).map((_, i) => (
                                <div key={i} className="h-6 border-b border-muted border-dotted" />
                              ))}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right border font-bold">
                        [{item.type === 'essay' ? '10' : item.type === 'short-answer' ? '5' : '1'}]
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Official Footer */}
          <div className="border-t-2 border-dashed border-muted pt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Invigilator Name</h4>
                <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0"></div>
              </div>
              <div className="space-y-2 text-center">
                 <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Examination Center Stamp</h4>
                 <div className="h-16 w-16 border-2 border-dashed border-primary/20 rounded-full mx-auto"></div>
              </div>
              <div className="space-y-2 md:text-right">
                <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Verification Date</h4>
                <p className="text-sm font-bold text-primary">{formattedDate} {formattedTime}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Ref: {form.getValues().testType.substring(0,3).toUpperCase()}-{form.getValues().subject.substring(0,3).toUpperCase()}-999</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
