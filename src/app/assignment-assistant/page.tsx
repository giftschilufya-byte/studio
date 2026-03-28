
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, GraduationCap, Sparkles, BookOpen, Send, ListChecks, FileText } from 'lucide-react';
import { getAssignmentHelp } from '@/ai/flows/assignment-assistant';
import { UNIVERSITY_FIELDS } from '@/app/lib/zambian-curriculum';
import { toast } from '@/hooks/use-toast';

export default function AssignmentAssistantPage() {
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  
  const [field, setField] = React.useState('');
  const [course, setCourse] = React.useState('');
  const [taskType, setTaskType] = React.useState<any>('Topic Suggestions');
  const [details, setDetails] = React.useState('');

  const handleGenerate = async () => {
    if (!field || !course || !details) {
      toast({ variant: 'destructive', title: 'Form Incomplete', description: 'Please fill in all required fields.' });
      return;
    }

    setIsGenerating(true);
    try {
      const data = await getAssignmentHelp({ field, course, taskType, details });
      setResult(data);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Generation Error', description: 'The assistant is currently busy. Please try again.' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-black text-primary flex items-center gap-3">
            <GraduationCap className="h-8 w-8 text-accent" /> Assignment Assistant
          </h1>
          <p className="text-muted-foreground">Instant academic support for university-level assignments.</p>
        </div>
        {result && (
          <Button variant="outline" size="sm" onClick={() => setResult(null)}>
            <Sparkles className="h-4 w-4 mr-2" /> New Task
          </Button>
        )}
      </div>

      {!result ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Card className="lg:col-span-5 border-none shadow-xl bg-white">
            <CardHeader className="bg-primary/5">
              <CardTitle>Assignment Details</CardTitle>
              <CardDescription>Provide context for your academic task.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-primary tracking-widest">Field of Study</label>
                <Select onValueChange={setField}>
                  <SelectTrigger><SelectValue placeholder="Select Field" /></SelectTrigger>
                  <SelectContent>
                    {UNIVERSITY_FIELDS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-primary tracking-widest">Course Code / Name</label>
                <Input placeholder="e.g. NUR 101 or Intro to Marketing" value={course} onChange={e => setCourse(e.target.value)} />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-primary tracking-widest">What do you need help with?</label>
                <Select onValueChange={setTaskType} defaultValue={taskType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Topic Suggestions">Topic Suggestions</SelectItem>
                    <SelectItem value="Outline Generation">Outline Generation</SelectItem>
                    <SelectItem value="Writing Guide">Writing Guide</SelectItem>
                    <SelectItem value="Literature Search Strategy">Search Strategy</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-primary tracking-widest">Assignment Brief / Details</label>
                <Textarea 
                  placeholder="Paste your assignment instructions or describes what you need help with..."
                  className="h-32 resize-none"
                  value={details}
                  onChange={e => setDetails(e.target.value)}
                />
              </div>

              <Button 
                className="w-full h-12 bg-primary font-black uppercase tracking-widest text-xs" 
                onClick={handleGenerate}
                disabled={isGenerating}
              >
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                Get AI Guidance
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-7 flex items-center justify-center border-4 border-dashed rounded-3xl bg-muted/10 p-12 text-center">
            <div className="max-w-xs space-y-4">
              <Sparkles className="h-12 w-12 text-accent mx-auto opacity-20" />
              <h3 className="text-xl font-bold opacity-40 uppercase tracking-tighter">Ready to Assist</h3>
              <p className="text-xs text-muted-foreground opacity-60">
                Generate high-quality academic support tailored to Zambian university standards.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="border-none shadow-2xl bg-white overflow-hidden">
            <CardHeader className="bg-primary text-white p-8">
              <div className="flex justify-between items-start mb-4">
                <Badge variant="outline" className="text-white border-white/40 uppercase font-black text-[10px] tracking-widest">
                  {taskType}
                </Badge>
                <span className="text-xs font-bold text-white/60">{field} | {course}</span>
              </div>
              <CardTitle className="text-3xl font-headline font-black uppercase tracking-tight">{result.title}</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-10">
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {result.content}
              </div>

              {result.suggestedStructure && (
                <div className="space-y-4">
                  <h4 className="font-black text-sm uppercase tracking-widest text-primary flex items-center gap-2">
                    <ListChecks className="h-4 w-4" /> Recommended Assignment Structure
                  </h4>
                  <div className="grid gap-4">
                    {result.suggestedStructure.map((sec: any, i: number) => (
                      <div key={i} className="p-4 rounded-xl border-2 border-muted bg-muted/5">
                        <p className="font-black text-xs text-primary underline mb-1">{sec.section}</p>
                        <p className="text-xs text-muted-foreground">{sec.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-6 bg-accent/5 rounded-2xl border-2 border-accent/10">
                <h4 className="font-black text-sm uppercase tracking-widest text-accent flex items-center gap-2 mb-4">
                  <FileText className="h-4 w-4" /> Key Academic Takeaways
                </h4>
                <ul className="space-y-2">
                  {result.keyTakeaways.map((point: string, i: number) => (
                    <li key={i} className="text-xs flex items-start gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
