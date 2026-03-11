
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { OfficialHeader } from "@/components/official-header"
import { PlaceHolderImages } from "@/lib/placeholder-images"

const lessonSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  gradeLevel: z.string().min(1, "Grade is required"),
  subject: z.string().min(1, "Subject is required"),
  durationMinutes: z.coerce.number().min(40).max(60),
  templateType: z.enum(['direct instruction', 'inquiry', 'lab', 'discussion']),
  previousKnowledge: z.string().optional(),
})

export default function LessonPlannerPage() {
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
      gradeLevel: searchParams.get('gradeLevel') || "Grade 8",
      subject: searchParams.get('subject') || "Mathematics",
      durationMinutes: 45,
      templateType: "direct instruction",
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
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Dynamic Lesson Planner</h1>
          <p className="text-muted-foreground">High-fidelity 40-60 min plans tailored to your classroom needs.</p>
        </div>
        {lesson && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" /> Print</Button>
            <Button variant="outline" size="sm" className="bg-accent text-white border-none hover:bg-accent/90">
              <FileDown className="h-4 w-4 mr-2" /> Export to PDF
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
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
                          <Input placeholder="e.g. Newton's Second Law" {...field} />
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
                          <FormControl>
                            <Input {...field} />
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
                          <FormLabel>Grade</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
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
                        <FormLabel>Prerequisites (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="What should students know?" 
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

        <div className="lg:col-span-8">
          {!lesson ? (
            <div className="h-full min-h-[400px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-8 text-center text-muted-foreground bg-white/50">
              <Zap className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-xl font-headline font-semibold">Ready to Generate</h3>
              <p className="max-w-xs mt-2">Fill in the context on the left to see your AI-powered lesson plan appear here.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
              <Card className="border-none shadow-lg overflow-hidden bg-white">
                <CardHeader className="bg-primary text-white space-y-2">
                  <div className="flex justify-between items-start">
                    <Badge variant="outline" className="text-white border-white/40 uppercase tracking-widest text-[10px]">
                      {lesson.templateType}
                    </Badge>
                    <div className="flex gap-4 text-xs font-bold uppercase text-white/80">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {lesson.durationMinutes}m</span>
                      <span className="flex items-center gap-1"><UserCircle className="h-3 w-3" /> {lesson.gradeLevel}</span>
                    </div>
                  </div>
                  <CardTitle className="text-3xl font-headline font-black uppercase">{lesson.lessonTitle}</CardTitle>
                  <CardDescription className="text-white/80 font-medium">
                    {lesson.subject} | {lesson.gradeLevel} | {lesson.lessonTitle}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="p-0">
                  <div className="p-6 space-y-8">
                    {/* Rows & Columns Section: Objectives & Materials */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Learning Objectives</h3>
                        <div className="bg-muted/30 rounded-lg border p-4">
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
                        <div className="bg-muted/30 rounded-lg border p-4">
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

                    {/* Detailed Sequence Table (Rows & Columns) */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-l-4 border-primary pl-3">Lesson Sequence / Activities</h3>
                      <div className="rounded-lg border overflow-hidden">
                        <Table className="border-collapse border">
                          <TableHeader className="bg-muted/50">
                            <TableRow>
                              <TableHead className="w-[100px] font-black uppercase text-[10px] border">Timing</TableHead>
                              <TableHead className="w-[180px] font-black uppercase text-[10px] border">Section</TableHead>
                              <TableHead className="font-black uppercase text-[10px] border">Description of Activities</TableHead>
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

                    {/* Support & Homework (Rows & Columns) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-accent flex items-center gap-2">
                          <AlertCircle className="h-3 w-3" /> Differentiation Strategies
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
                      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Homework Assignment</h4>
                        <p className="text-sm italic text-muted-foreground leading-relaxed">
                          {lesson.homeworkAssignment}
                        </p>
                      </div>
                    </div>

                    {/* Free-form Lesson Notes (Not in columns/rows) */}
                    <div className="pt-6 border-t">
                      <div className="flex items-center gap-2 mb-4">
                        <StickyNote className="h-5 w-5 text-primary" />
                        <h3 className="text-lg font-headline font-bold">Teacher's Lesson Notes</h3>
                      </div>
                      <div className="bg-amber-50/50 rounded-xl p-6 border border-amber-200/50 shadow-inner">
                        <div className="prose prose-sm max-w-none text-muted-foreground space-y-4">
                          <p className="font-medium text-amber-900/80">Preparation Checklist & Reflections:</p>
                          <p>• Ensure all student tablets are charged before the Exposition phase.</p>
                          <p>• Monitor group 3 closely during Practice as they struggled with {lesson.topic} last week.</p>
                          <p>• Prepare the physical demonstration materials listed in the materials section 10 minutes prior to class.</p>
                          <p>• Note for future: Consider extending the Starter activity if engagement is high, reducing exposition time accordingly.</p>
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

      {/* Official Bottom Model */}
      {lesson && (
        <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Certified By</h4>
              <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0"></div>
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
            <div className="space-y-2 md:text-right">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Audit Log</h4>
              <p className="text-sm font-bold text-primary">LP ID: LP-{lesson.lessonTitle.substring(0, 3).toUpperCase()}-2023</p>
              <p className="text-[10px] text-muted-foreground">Verified: {formattedDate} {formattedTime}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
