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
  ShieldCheck, 
  Loader2, 
  Plus, 
  Copy, 
  Trash2,
  Filter
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { OfficialHeader } from "@/components/official-header"

const formSchema = z.object({
  topic: z.string().min(2, "Topic is required"),
  bloomLevel: z.enum(['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create']),
})

export default function AssessmentBankPage() {
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [items, setItems] = React.useState<GenerateAssessmentItemsOutput | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topic: "",
      bloomLevel: "Understand",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsGenerating(true)
    try {
      const data = await generateAssessmentItems(values)
      setItems(data)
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
          <h1 className="text-3xl font-headline font-bold text-primary">Exam Assistant</h1>
          <p className="text-muted-foreground">Build high-quality item banks by Bloom's Taxonomy levels.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm"><Filter className="h-4 w-4 mr-2" /> Filter Bank</Button>
          <Button size="sm" className="bg-accent hover:bg-accent/90"><Plus className="h-4 w-4 mr-2" /> Add Manually</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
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

                  <Button type="submit" className="w-full bg-primary" disabled={isGenerating}>
                    {isGenerating ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
                    ) : (
                      "Generate Questions"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          {!items ? (
            <div className="h-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-white/50">
              <ShieldCheck className="h-16 w-16 mb-4 text-primary/10" />
              <h3 className="text-xl font-headline font-semibold text-muted-foreground">Empty Item Bank</h3>
              <p className="max-w-xs mt-2 text-muted-foreground/60">Your generated questions will appear here for review and export.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center justify-between px-2">
                <h2 className="font-headline font-bold text-xl">{items.assessmentItems.length} New Questions</h2>
                <Badge variant="outline" className="text-xs uppercase bg-primary/5 text-primary border-primary/20">
                  Bloom Level: {form.getValues().bloomLevel}
                </Badge>
              </div>
              
              <div className="grid gap-4">
                {items.assessmentItems.map((item, idx) => (
                  <Card key={idx} className="border-none shadow-sm hover:shadow-md transition-shadow group">
                    <CardHeader className="flex flex-row items-start justify-between pb-2">
                      <div className="space-y-1">
                        <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-tighter rounded-sm">
                          {item.type}
                        </Badge>
                        <CardTitle className="text-lg font-medium leading-relaxed">{item.question}</CardTitle>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    {item.options && (
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                          {item.options.map((opt, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/20 text-sm">
                              <span className="font-bold text-muted-foreground">{String.fromCharCode(65 + i)}</span>
                              {opt.text}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
