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
  Zap, 
  Loader2, 
  FileDown, 
  Printer, 
  Clock, 
  UserCircle,
  AlertCircle
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { OfficialHeader } from "@/components/official-header"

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

  const form = useForm<z.infer<typeof lessonSchema>>({
    resolver: zodResolver(lessonSchema),
    defaultValues: {
      topic: searchParams.get('topic') || "",
      gradeLevel: "Grade 8",
      subject: "Mathematics",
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
            <Button variant="outline" size="sm"><Printer className="h-4 w-4 mr-2" /> Print</Button>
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
                        <Select onValueChange={field.onChange} defaultValue={field.value.toString()}>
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
              <Card className="border-none shadow-lg overflow-hidden">
                <div className="bg-primary p-6 text-white">
                  <div className="flex justify-between items-start mb-4">
                    <Badge className="bg-white/20 hover:bg-white/30 text-white border-none uppercase tracking-widest text-[10px]">
                      {lesson.templateType}
                    </Badge>
                    <div className="flex items-center gap-4 text-xs font-medium text-white/80">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {lesson.durationMinutes}m</span>
                      <span className="flex items-center gap-1"><UserCircle className="h-3 w-3" /> {lesson.gradeLevel}</span>
                    </div>
                  </div>
                  <h2 className="text-3xl font-headline font-bold">{lesson.lessonTitle}</h2>
                  <p className="mt-2 text-white/90 italic">{lesson.subject} | {lesson.lessonTitle}</p>
                </div>
                
                <CardContent className="p-0">
                  <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="w-full justify-start rounded-none border-b h-12 bg-muted/20 px-4">
                      <TabsTrigger value="overview" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none shadow-none">Overview</TabsTrigger>
                      <TabsTrigger value="sequence" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none shadow-none">Sequence</TabsTrigger>
                      <TabsTrigger value="support" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none shadow-none">Support & Homework</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="overview" className="p-6 space-y-6">
                      <section>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-3">Learning Objectives</h3>
                        <ul className="space-y-2">
                          {lesson.learningObjectives.map((obj, i) => (
                            <li key={i} className="flex gap-3 text-sm p-3 bg-secondary/30 rounded-lg border border-secondary">
                              <span className="text-primary font-bold">0{i+1}</span>
                              {obj}
                            </li>
                          ))}
                        </ul>
                      </section>

                      <section>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-3">Materials Needed</h3>
                        <div className="flex flex-wrap gap-2">
                          {lesson.materialsNeeded.map((mat, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{mat}</Badge>
                          ))}
                        </div>
                      </section>
                    </TabsContent>

                    <TabsContent value="sequence" className="p-6">
                      <div className="space-y-4">
                        {lesson.sections.map((section, i) => (
                          <div key={i} className="relative pl-6 border-l-2 border-primary/20 pb-6 last:pb-0">
                            <div className="absolute left-[-9px] top-0 h-4 w-4 rounded-full bg-primary border-4 border-white shadow-sm" />
                            <div className="flex justify-between items-center mb-2">
                              <h4 className="font-headline font-bold text-lg">{section.sectionTitle}</h4>
                              <Badge variant="secondary" className="font-mono text-[10px]">{section.estimatedTimeMinutes}m</Badge>
                            </div>
                            <ul className="space-y-2">
                              {section.activities.map((act, j) => (
                                <li key={j} className="text-sm text-muted-foreground flex gap-2">
                                  <span className="text-primary/50">•</span> {act}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="support" className="p-6 space-y-6">
                      <section className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-purple-700 mb-3 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" /> Differentiation Strategies
                        </h3>
                        <ul className="space-y-2">
                          {lesson.differentiationStrategies.map((strat, i) => (
                            <li key={i} className="text-sm text-purple-900 list-disc ml-4">{strat}</li>
                          ))}
                        </ul>
                      </section>

                      <section className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-orange-700 mb-3">Homework Assignment</h3>
                        <p className="text-sm text-orange-900">{lesson.homeworkAssignment}</p>
                      </section>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
