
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
  ListOrdered
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"
import { toast } from "@/hooks/use-toast"

const formSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  bloomLevel: z.enum(['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create']),
  numQuestions: z.coerce.number().min(1).max(20),
})

export default function AssessmentBankPage() {
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [items, setItems] = React.useState<GenerateAssessmentItemsOutput | null>(null)
  const [currentDateTime, setCurrentDateTime] = React.useState<Date | null>(null);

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
      const message = error.message || String(error)
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        toast({
          variant: "destructive",
          title: "Service Busy",
          description: "AI limits reached. Please wait 15 seconds and try again.",
        })
      } else {
        toast({
          variant: "destructive",
          title: "Generation Error",
          description: "Could not generate assessment items. Please check your inputs.",
        })
      }
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Exam Assistant</h1>
          <p className="text-muted-foreground">Build high-quality item banks by Bloom's Taxonomy levels.</p>
        </div>
        {items && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}><FileText className="h-4 w-4 mr-2" /> Export to Exam Paper</Button>
            <Button size="sm" className="bg-accent hover:bg-accent/90" onClick={() => setItems(null)}><Plus className="h-4 w-4 mr-2" /> New Generation</Button>
          </div>
        )}
      </div>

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
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select level" />
                              </SelectTrigger>
                            </FormControl>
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
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Quantity" />
                              </SelectTrigger>
                            </FormControl>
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
                      {isGenerating ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating Items...</>
                      ) : (
                        "Generate Questions"
                      )}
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
                      <CardDescription className="text-white/80">Topic: {form.getValues().topic} | Bloom Level: {form.getValues().bloomLevel}</CardDescription>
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
                        <TableHead className="w-[100px] text-right font-black uppercase text-xs border">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.assessmentItems.map((item, idx) => (
                        <TableRow key={idx} className="group hover:bg-muted/5 transition-colors">
                          <TableCell className="font-bold text-primary align-top pt-5 border text-center">{idx + 1}</TableCell>
                          <TableCell className="align-top pt-5 border">
                            <Badge variant="outline" className="uppercase text-[9px] font-bold tracking-tighter rounded-sm">
                              {item.type}
                            </Badge>
                          </TableCell>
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
                          <TableCell className="text-right align-top pt-4 border">
                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                                <Copy className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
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
        </div>
      </div>

      {/* Official Bottom Model */}
      {items && (
        <div className="border-t-2 border-dashed border-muted pt-8 mt-12 print:mt-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Internal Reviewer</h4>
              <div className="h-10 border-b border-primary/20 w-48 mx-auto md:mx-0"></div>
              <p className="text-sm font-medium">Head of Subject Department</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1 text-center">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">Ministry of Education</p>
                <p className="text-xs font-medium text-muted-foreground">Republic of Zambia</p>
              </div>
            </div>
            <div className="space-y-2 md:text-right">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Security Token</h4>
              <p className="text-sm font-bold text-primary">BANK REF: EB-{form.getValues().topic.substring(0,3).toUpperCase() || "GEN"}-99</p>
              <p className="text-[10px] text-muted-foreground">Verified: {formattedDate} {formattedTime}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
