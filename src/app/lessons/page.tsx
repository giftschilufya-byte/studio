
"use client"

import * as React from "react"
import Image from "next/image"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useSearchParams } from "next/navigation"
import { generateLessonPlan, GenerateLessonPlanOutput } from "@/ai/flows/generate-lesson-plan"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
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
  Zap, 
  Loader2, 
  FileDown, 
  Printer, 
  Clock, 
  UserCircle,
  AlertCircle,
  CheckCircle2,
  StickyNote
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { PlaceHolderImages } from "@/lib/placeholder-images"
import { ZAMBIAN_GRADES, ZAMBIAN_SUBJECTS } from "@/app/lib/zambian-curriculum"

const lessonSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  gradeLevel: z.string().min(1, "Level is required"),
  subject: z.string().min(1, "Subject is required"),
  durationMinutes: z.coerce.number().min(40).max(60),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']),
  previousKnowledge: z.string().optional(),
})

function LessonPlannerContent() {
  const searchParams = useSearchParams()
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [lesson, setLesson] = React.useState<GenerateLessonPlanOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => setCurrentDateTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";
  const moeLogo = PlaceHolderImages.find(img => img.id === 'zambia-moe-logo');

  const form = useForm<z.infer<typeof lessonSchema>>({
    resolver: zodResolver(lessonSchema),
    defaultValues: {
      topic: searchParams.get('topic') || "",
      gradeLevel: searchParams.get('gradeLevel') || "Form 2",
      subject: searchParams.get('subject') || "History",
      durationMinutes: 45,
      templateType: "inquiry",
      previousKnowledge: "",
    },
  })

  async function onSubmit(values: z.infer<typeof lessonSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateLessonPlan(values)
      setLesson(data)
    } catch (error) {
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 print:p-0">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Dynamic Lesson Planner</h1>
          <p className="text-muted-foreground">Competence-based 40-60 min plans aligned with the 3-6-6-3 structure.</p>
        </div>
        {lesson && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()} className="bg-accent text-white border-none hover:bg-accent/90">
              <FileDown className="h-4 w-4 mr-2" /> Export to PDF
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:block">
        <div className="lg:col-span-4 space-y-6 print:hidden">
          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Lesson Context</CardTitle>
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
                          <Input placeholder="e.g. Causes of WWI" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-3">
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
                      name="gradeLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Level</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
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
                    name="durationMinutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (Mins)</FormLabel>
                        <Select onValueChange={(val) => field.onChange(parseInt(val))} defaultValue={field.value.toString()}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select time" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="40">40 Minutes</SelectItem>
                            <SelectItem value="45">45 Minutes</SelectItem>
                            <SelectItem value="50">50 Minutes</SelectItem>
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
                        <FormLabel>Pedagogical Template</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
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

                  <FormField
                    control={form.control}
                    name="previousKnowledge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Competence Prerequisites</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="What competencies should students have?" 
                            className="resize-none text-xs"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full bg-primary hover:bg-primary/90 mt-2" 
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Crafting Plan...</>
                    ) : (
                      "Generate Lesson Plan"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-8 print:block print:w-full">
          {!lesson ? (
            <div className="h-full min-h-[400px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-8 text-center text-muted-foreground bg-white/50 print:hidden">
              <Zap className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-xl font-headline font-semibold">Ready to Generate</h3>
              <p className="max-w-xs mt-2">Specify the level and topic to see your competence-based lesson plan.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 print:space-y-4">
              <Card className="border-none shadow-lg overflow-hidden bg-white print:shadow-none print:border print:rounded-none">
                <CardHeader className="bg-primary text-white space-y-2 print:bg-white print:text-black print:border-b-2 print:border-primary">
                  <div className="flex justify-between items-start">
                    <Badge variant="outline" className="text-white border-white/40 uppercase tracking-widest text-[10px] print:text-primary print:border-primary">
                      {lesson.templateType}
                    </Badge>
                    <div className="flex gap-4 text-xs font-bold uppercase text-white/80 print:text-black">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {lesson.durationMinutes}m</span>
                      <span className="flex items-center gap-1"><UserCircle className="h-3 w-3" /> {lesson.gradeLevel}</span>
                    </div>
                  </div>
                  <CardTitle className="text-3xl font-headline font-black uppercase print:text-2xl">{lesson.lessonTitle}</CardTitle>
                </CardHeader>
                
                <CardContent className="p-0">
                  <div className="p-6 space-y-8 print:p-4 print:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
                      <div className="space-y-3">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Competence Objectives</h3>
                        <div className="bg-muted/30 rounded-lg border p-4 print:bg-white">
                          <ul className="space-y-3">
                            {lesson.learningObjectives.map((obj, i) => (
                              <li key={i} className="text-sm flex gap-3">
                                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                                {obj}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Instructional Materials</h3>
                        <div className="bg-muted/30 rounded-lg border p-4 print:bg-white">
                          <div className="flex flex-wrap gap-2">
                            {lesson.materialsNeeded.map((mat, i) => (
                              <Badge key={i} variant="secondary" className="bg-white border text-primary font-bold">
                                {mat}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Lesson Sequence</h3>
                      <div className="rounded-lg border overflow-hidden">
                        <Table className="border-collapse border">
                          <TableHeader className="bg-muted/50 print:bg-muted/10">
                            <TableRow>
                              <TableHead className="w-[100px] font-black uppercase text-[10px] border">Timing</TableHead>
                              <TableHead className="w-[180px] font-black uppercase text-[10px] border">Section</TableHead>
                              <TableHead className="font-black uppercase text-[10px] border">Activities & Tasks</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {lesson.sections.map((section, i) => (
                              <TableRow key={i} className="hover:bg-muted/10 transition-colors">
                                <TableCell className="font-bold text-primary border">{section.estimatedTimeMinutes} mins</TableCell>
                                <TableCell className="font-black uppercase text-xs border">{section.sectionTitle}</TableCell>
                                <TableCell className="border">
                                  <ul className="space-y-2">
                                    {section.activities.map((act, j) => (
                                      <li key={j} className="text-sm flex gap-2">
                                        <span className="text-primary font-bold">•</span>
                                        {act}
                                      </li>
                                    ))}
                                  </ul>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
                      <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3 print:bg-white print:border-black">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-accent flex items-center gap-2">
                          <AlertCircle className="h-3 w-3" /> Differentiation
                        </h4>
                        <ul className="space-y-2 text-sm">
                          {lesson.differentiationStrategies.map((strat, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="text-accent font-bold">•</span>
                              {strat}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3 print:bg-white print:border-black">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Homework</h4>
                        <p className="text-sm italic text-muted-foreground leading-relaxed print:text-black">
                          {lesson.homeworkAssignment}
                        </p>
                      </div>
                    </div>

                    <div className="pt-6 border-t print:pt-4">
                      <div className="flex items-center gap-2 mb-4 print:mb-2">
                        <StickyNote className="h-5 w-5 text-primary" />
                        <h3 className="text-lg font-headline font-bold">Teacher's Lesson Notes</h3>
                      </div>
                      <div className="bg-amber-50/50 rounded-xl p-6 border border-amber-200/50 shadow-inner print:bg-white print:border-black print:min-h-[200px]">
                        <div className="prose prose-sm max-w-none text-muted-foreground space-y-4 text-xs italic print:text-black/50">
                          <p>Record your personal observations and adjustments for this Form-level competence-based session here...</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {lesson && (
        <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8 print:border-black">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left print:grid-cols-3">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Certified By</h4>
              <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0 print:border-black"></div>
              <p className="text-sm font-medium">Head of Department</p>
            </div>
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="relative w-16 h-16 flex items-center justify-center opacity-50">
                  <Image 
                    src={moeLogo?.imageUrl || "https://picsum.photos/seed/zambia-moe/200/200"} 
                    alt={moeLogo?.description || "Ministry of Education Logo"}
                    width={48}
                    height={48}
                    data-ai-hint={moeLogo?.imageHint}
                    className="object-contain"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">Ministry of Education</p>
                <p className="text-xs font-medium text-muted-foreground">Republic of Zambia</p>
              </div>
            </div>
            <div className="space-y-2 md:text-right print:text-right">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Audit Log</h4>
              <p className="text-sm font-bold text-primary">LP ID: LP-{lesson.lessonTitle.substring(0, 3).toUpperCase()}-3663</p>
              <p className="text-[10px] text-muted-foreground">Verified: {formattedDate} {formattedTime}</p>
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
