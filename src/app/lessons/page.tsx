"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useSearchParams } from "next/navigation"
import { generateLessonPlan, GenerateLessonPlanOutput } from "@/ai/flows/generate-lesson-plan"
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
  Zap, 
  Loader2, 
  Printer, 
  Clock, 
  UserCircle,
  AlertCircle,
  CheckCircle2,
  StickyNote
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"
import { useFirebase, useDoc, useMemoFirebase } from "@/firebase"
import { doc } from "firebase/firestore"
import { toast } from "@/hooks/use-toast"

const lessonSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  gradeLevel: z.string().min(1, "Level is required"),
  subject: z.string().min(1, "Subject is required"),
  durationMinutes: z.coerce.number().min(40).max(60),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']),
  previousKnowledge: z.string().optional(),
})

export default function LessonPlannerPage() {
  const searchParams = useSearchParams()
  const { firestore, user } = useFirebase()
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [lessonPlan, setLessonPlan] = React.useState<GenerateLessonPlanOutput | null>(null)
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
    },
  })

  async function onSubmit(values: z.infer<typeof lessonSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateLessonPlan(values)
      setLessonPlan(data)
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

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0 print:max-w-full print:m-0">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Ministry Lesson Planner</h1>
          <p className="text-muted-foreground">Formal template generation for official classroom instructional records.</p>
        </div>
        {lessonPlan && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-accent text-white border-none hover:bg-accent/90">
              <Printer className="h-4 w-4 mr-2" /> Export to PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => setLessonPlan(null)}>New Plan</Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:block">
        {!lessonPlan ? (
          <div className="lg:col-span-1 space-y-6 print:hidden">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Planner Form</CardTitle>
                <CardDescription>Specify parameters for formal generation.</CardDescription>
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
                            <FormControl>
                              <SelectTrigger>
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
                      name="topic"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Topic Focus</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Simple Fractions" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="gradeLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Grade / Class</FormLabel>
                          <Input placeholder="e.g. Grade 5B" {...field} />
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <FormField
                        control={form.control}
                        name="durationMinutes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duration</FormLabel>
                            <Select onValueChange={(val) => field.onChange(parseInt(val))} defaultValue={field.value.toString()}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="40">40m</SelectItem>
                                <SelectItem value="45">45m</SelectItem>
                                <SelectItem value="60">60m</SelectItem>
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
                            <FormLabel>Method</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="direct instruction">Direct</SelectItem>
                                <SelectItem value="inquiry">Inquiry</SelectItem>
                                <SelectItem value="lab">Practical</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>
                      {isGenerating ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Compiling...</>
                      ) : (
                        "Generate Plan"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        ) : null}

        <div className={lessonPlan ? "lg:col-span-4 print:w-full" : "lg:col-span-3 print:hidden"}>
          {!lessonPlan ? (
            <div className="h-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-white/50 min-h-[400px]">
              <StickyNote className="h-16 w-16 mb-4 text-primary/10" />
              <h3 className="text-xl font-headline font-semibold text-muted-foreground">Ready to Plan</h3>
              <p className="max-w-xs mt-2 text-muted-foreground/60">Fill out the form to generate a formal Ministry-style lesson plan document.</p>
            </div>
          ) : (
            <div className="space-y-12 animate-in fade-in zoom-in-95 duration-500 print:space-y-8 print:w-full">
              <div className="bg-white p-8 md:p-12 border shadow-lg print:shadow-none print:border-black print:rounded-none print:w-full min-h-[1000px]">
                {/* Official Header */}
                <div className="text-center space-y-2 mb-10 border-b-2 border-black pb-6">
                  <h2 className="text-xl font-black uppercase tracking-widest">Ministry of Education</h2>
                  <h1 className="text-2xl font-black uppercase">SAMPLE {form.getValues().subject.toUpperCase()} LESSON PLAN</h1>
                </div>

                {/* Metadata Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-10 text-sm">
                  <div className="space-y-2">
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
                      <span className="border-b border-black flex-1 italic">{formattedDate}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-black uppercase w-32 shrink-0">Time/Duration:</span>
                      <span className="border-b border-black flex-1 italic">08:30 to 09:10 ({lessonPlan.steps.reduce((acc, s) => acc + parseInt(s.timeAllocated), 0) || 40} mins)</span>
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
                        <span>Boys: {lessonPlan.sampleEnrolment.boys}</span>
                        <span>Girls: {lessonPlan.sampleEnrolment.girls}</span>
                        <span>Total: {lessonPlan.sampleEnrolment.total}</span>
                      </div>
                    </div>
                    <div className="p-3 border border-black bg-muted/5">
                      <p className="font-black uppercase text-[10px] mb-2 border-b border-black pb-1">Attendance</p>
                      <div className="flex justify-between font-medium">
                        <span>Boys: {lessonPlan.samplePresent.boys}</span>
                        <span>Girls: {lessonPlan.samplePresent.girls}</span>
                        <span>Total: {lessonPlan.samplePresent.total}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center px-3 font-black uppercase text-xs">
                      <span>Absent:</span>
                      <span className="text-destructive">{lessonPlan.sampleAbsent}</span>
                    </div>
                  </div>
                </div>

                {/* Content Sections */}
                <div className="space-y-6 mb-10">
                  <div>
                    <h3 className="font-black uppercase text-xs mb-1 underline">1. Rationale</h3>
                    <p className="text-sm leading-relaxed text-justify">{lessonPlan.rationale}</p>
                  </div>
                  <div>
                    <h3 className="font-black uppercase text-xs mb-1 underline">2. Specific Competence</h3>
                    <p className="text-sm leading-relaxed">{lessonPlan.specificCompetence}</p>
                  </div>
                  <div>
                    <h3 className="font-black uppercase text-xs mb-1 underline">3. Expected Standard</h3>
                    <p className="text-sm leading-relaxed">{lessonPlan.expectedStandard}</p>
                  </div>
                  <div>
                    <h3 className="font-black uppercase text-xs mb-1 underline">4. Prerequisite Knowledge</h3>
                    <p className="text-sm leading-relaxed italic">{lessonPlan.prerequisiteKnowledge}</p>
                  </div>
                  <div>
                    <h3 className="font-black uppercase text-xs mb-1 underline">5. References</h3>
                    <ul className="list-disc pl-5 text-sm">
                      {lessonPlan.references.map((ref, i) => <li key={i}>{ref}</li>)}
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
                      {lessonPlan.steps.map((step, i) => (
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
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
