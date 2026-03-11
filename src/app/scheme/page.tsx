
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
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  BookOpen, 
  Loader2, 
  Calendar, 
  ChevronRight, 
  Download, 
  Share2,
  Clock,
  ExternalLink
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { PlaceHolderImages } from "@/lib/placeholder-images"
import { OfficialHeader } from "@/components/official-header"
import Link from "next/link"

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
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Scheme Builder</h1>
          <p className="text-muted-foreground">Generate comprehensive pacing guides based on Ministry standards.</p>
        </div>
        {result && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Download className="h-4 w-4 mr-2" /> Print PDF</Button>
            <Button variant="outline" size="sm" onClick={() => setResult(null)}>Edit Parameters</Button>
          </div>
        )}
      </div>

      {!result ? (
        <Card className="border-none shadow-xl bg-white max-w-2xl mx-auto">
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
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="border-none shadow-md bg-white overflow-hidden">
            <CardHeader className="bg-primary/5 border-b">
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="space-y-1">
                  <span className="text-muted-foreground uppercase text-[10px] font-bold">Subject</span>
                  <p className="font-bold text-primary">{form.getValues().subject}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground uppercase text-[10px] font-bold">Grade</span>
                  <p className="font-bold text-primary">{form.getValues().gradeLevel}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground uppercase text-[10px] font-bold">Duration</span>
                  <p className="font-bold text-primary">{form.getValues().termDuration} Weeks</p>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground uppercase text-[10px] font-bold">Syllabus</span>
                  <p className="font-bold text-primary">{form.getValues().curriculumStandards}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table className="border-collapse border">
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="w-[80px] font-black text-xs uppercase text-center border">Week</TableHead>
                    <TableHead className="w-[200px] font-black text-xs uppercase border">Topic / Theme</TableHead>
                    <TableHead className="font-black text-xs uppercase border">Learning Objectives</TableHead>
                    <TableHead className="font-black text-xs uppercase border">Key Activities</TableHead>
                    <TableHead className="w-[100px] text-right font-black text-xs uppercase border">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.schemeOfWork.map((week) => (
                    <TableRow key={week.week} className="hover:bg-muted/10 transition-colors">
                      <TableCell className="text-center font-bold text-primary border">{week.week}</TableCell>
                      <TableCell className="border">
                        <div className="font-bold">{week.topic}</div>
                        <div className="text-[10px] text-muted-foreground italic mt-1">{week.pacingNotes}</div>
                      </TableCell>
                      <TableCell className="border">
                        <ul className="space-y-1">
                          {week.learningObjectives.map((obj, idx) => (
                            <li key={idx} className="text-xs flex gap-2">
                              <span className="text-primary font-bold">•</span>
                              {obj}
                            </li>
                          ))}
                        </ul>
                      </TableCell>
                      <TableCell className="border">
                        <div className="flex flex-wrap gap-1">
                          {week.keyActivities.map((act, idx) => (
                            <Badge key={idx} variant="secondary" className="text-[9px] font-normal rounded-sm">
                              {act}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right border">
                        <Button variant="ghost" size="sm" className="h-8 px-2" asChild>
                          <Link href={`/lessons?topic=${encodeURIComponent(week.topic)}&gradeLevel=${encodeURIComponent(form.getValues().gradeLevel)}&subject=${encodeURIComponent(form.getValues().subject)}`}>
                            <ExternalLink className="h-3.5 w-3.5 mr-1" />
                            Plan
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Official Bottom Model */}
      <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8">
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
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Document Authenticity</h4>
            <p className="text-sm font-bold text-primary">SCHEME ID: CDC-2023-V1</p>
            <p className="text-[10px] text-muted-foreground">Generated at: {formattedDate} {formattedTime}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
