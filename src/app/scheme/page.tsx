
"use client"

import * as React from "react"
import Image from "next/image"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { 
  GenerateCurriculumSchemeInput, 
  GenerateCurriculumSchemeOutput, 
  generateCurriculumScheme 
} from "@/ai/flows/generate-curriculum-scheme"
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
  BookOpen, 
  Loader2, 
  Calendar, 
  ChevronRight, 
  Download, 
  Share2,
  Landmark,
  Clock
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { PlaceHolderImages } from "@/lib/placeholder-images"

const formSchema = z.object({
  subject: z.string().min(2, "Subject is required"),
  gradeLevel: z.string().min(1, "Grade level is required"),
  termDuration: z.coerce.number().min(1).max(20),
  curriculumStandards: z.string().min(5, "Standards description is required"),
})

export default function SchemePage() {
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [result, setResult] = React.useState<GenerateCurriculumSchemeOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => setCurrentDateTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime ? currentDateTime.toLocaleDateString('en-GB') : "Loading...";
  const formattedTime = currentDateTime ? currentDateTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : "Loading...";

  const moeLogo = PlaceHolderImages.find(img => img.id === 'zambia-moe-logo');

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subject: "Mathematics",
      gradeLevel: "Grade 8",
      termDuration: 12,
      curriculumStandards: "Zambian Junior Secondary School Syllabus",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateCurriculumScheme(values)
      setResult(data)
    } catch (error) {
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      {/* Official Top Model */}
      <div className="border-2 border-primary/20 rounded-xl p-6 bg-white shadow-sm mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 overflow-hidden shrink-0">
              <Image 
                src={moeLogo?.imageUrl || "https://picsum.photos/seed/moe/200/200"} 
                alt={moeLogo?.description || "Ministry of Education Logo"}
                width={64}
                height={64}
                data-ai-hint={moeLogo?.imageHint}
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="font-headline font-bold text-lg leading-tight uppercase">REPUBLIC OF ZAMBIA</h2>
              <p className="text-xs font-bold text-primary uppercase tracking-widest">Ministry of Education</p>
            </div>
          </div>
          <div className="text-center md:border-x px-4">
            <h3 className="text-xl font-headline font-black text-primary uppercase">Kabwata Secondary School</h3>
            <p className="text-sm font-medium text-muted-foreground">Termly Scheme of Work</p>
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Calendar className="h-4 w-4 text-primary" />
              <span>Date: {formattedDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Clock className="h-4 w-4 text-primary" />
              <span>Time: {formattedTime}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Scheme Builder</h1>
          <p className="text-muted-foreground">Generate comprehensive pacing guides based on Ministry standards.</p>
        </div>
        {result && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm"><Download className="h-4 w-4 mr-2" /> Export PDF</Button>
            <Button variant="outline" size="sm"><Share2 className="h-4 w-4 mr-2" /> Sync Calendar</Button>
          </div>
        )}
      </div>

      {!result ? (
        <Card className="border-none shadow-xl bg-white max-w-2xl">
          <CardHeader>
            <CardTitle>Define Term Parameters</CardTitle>
            <CardDescription>Fill in the details below to generate your comprehensive scheme.</CardDescription>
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
                        <FormControl>
                          <Input placeholder="e.g. Physics" {...field} />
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
                        <FormLabel>Grade Level</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Grade 10" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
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

                <FormField
                  control={form.control}
                  name="curriculumStandards"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Curriculum Standards / Syllabus</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. CDC Zambian Syllabus" {...field} />
                      </FormControl>
                      <FormDescription>Mention specific codes or curriculum bodies for better accuracy.</FormDescription>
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
                      Designing Curriculum Structure...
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="lg:col-span-1 space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subject:</span>
                  <span className="font-medium">{form.getValues().subject}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Grade:</span>
                  <span className="font-medium">{form.getValues().gradeLevel}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="font-medium">{form.getValues().termDuration} Weeks</span>
                </div>
                <Button variant="ghost" className="w-full text-accent" onClick={() => setResult(null)}>
                  Edit Parameters
                </Button>
              </CardContent>
            </Card>

            <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
              <h3 className="font-headline font-semibold text-primary flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Next Steps
              </h3>
              <p className="text-xs text-muted-foreground mt-2">
                You can now select a week to generate specific daily lesson plans or export this scheme to your LMS.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {result.schemeOfWork.map((week) => (
              <Card key={week.week} className="border-none shadow-sm hover:shadow-md transition-shadow group overflow-hidden">
                <div className="bg-primary h-1 w-full opacity-10 group-hover:opacity-100 transition-opacity" />
                <CardHeader className="flex flex-row items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="rounded-md font-bold">WEEK {week.week}</Badge>
                      <CardTitle className="text-xl font-headline">{week.topic}</CardTitle>
                    </div>
                    <CardDescription className="max-w-xl">{week.pacingNotes}</CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" asChild>
                    <a href={`/lessons?week=${week.week}&topic=${encodeURIComponent(week.topic)}`}>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </a>
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Learning Objectives</h4>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {week.learningObjectives.map((obj, i) => (
                        <li key={i} className="text-sm flex items-start gap-2">
                          <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5" />
                          {obj}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Key Activities</h4>
                    <div className="flex flex-wrap gap-2">
                      {week.keyActivities.map((act, i) => (
                        <Badge key={i} variant="secondary" className="font-normal">{act}</Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Official Bottom Model */}
      <div className="border-t-2 border-dashed border-muted pt-8 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Approved By</h4>
            <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0"></div>
            <p className="text-sm font-medium">Deputy Head Teacher (Academic)</p>
          </div>
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="relative w-16 h-16 flex items-center justify-center opacity-50">
                <Image 
                  src={moeLogo?.imageUrl || "https://picsum.photos/seed/moe/200/200"} 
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
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Document Authenticity</h4>
            <p className="text-sm font-bold text-primary">SCHEME ID: CDC-2023-V1</p>
            <p className="text-[10px] text-muted-foreground">Generated at: {formattedDate} {formattedTime}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
