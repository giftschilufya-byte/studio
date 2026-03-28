'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Zap, BookOpen, Quote, ShieldCheck, Printer, FileText } from 'lucide-react';
import { getResearchHelp } from '@/ai/flows/research-assistant';
import { UNIVERSITY_FIELDS } from '@/app/lib/zambian-curriculum';
import { toast } from '@/hooks/use-toast';

export default function ResearchAssistantPage() {
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  
  const [topic, setTopic] = React.useState('');
  const [field, setField] = React.useState('');
  const [stage, setStage] = React.useState<any>('Full Research Proposal');
  const [context, setContext] = React.useState('');

  const handleGenerate = async () => {
    if (!topic || !field) {
      toast({ variant: 'destructive', title: 'Missing Info', description: 'Please provide a topic and academic field.' });
      return;
    }

    setIsGenerating(true);
    try {
      const data = await getResearchHelp({ researchTopic: topic, field, stage, context });
      setResult(data);
    } catch (error) {
      toast({ variant: 'destructive', title: 'System Busy', description: 'Could not generate research work. Please retry.' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 print:p-0">
      <div className="print:hidden">
        <OfficialHeader />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-black text-primary flex items-center gap-3">
            <Search className="h-8 w-8 text-accent" /> Research Assistant
          </h1>
          <p className="text-muted-foreground">Full research work drafting with citations and bibliography.</p>
        </div>
        {result && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" /> Print PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => setResult(null)}>
              <Zap className="h-4 w-4 mr-2" /> New Research Work
            </Button>
          </div>
        )}
      </div>

      {!result ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Card className="lg:col-span-5 border-none shadow-xl bg-white">
            <CardHeader className="bg-accent/5">
              <CardTitle>Research Parameters</CardTitle>
              <CardDescription>Specify your current research focus.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-accent tracking-widest">Research Topic / Question</label>
                <Input placeholder="e.g. Impact of Mobile Banking on Rural Zambia" value={topic} onChange={e => setTopic(e.target.value)} />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-accent tracking-widest">Academic Discipline</label>
                <Select onValueChange={setField}>
                  <SelectTrigger><SelectValue placeholder="Select Field" /></SelectTrigger>
                  <SelectContent>
                    {UNIVERSITY_FIELDS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-accent tracking-widest">Target Document</label>
                <Select onValueChange={setStage} defaultValue={stage}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Full Research Proposal">Full Research Proposal</SelectItem>
                    <SelectItem value="Literature Review Draft">Literature Review Draft</SelectItem>
                    <SelectItem value="Methodology Draft">Methodology Draft</SelectItem>
                    <SelectItem value="Data Analysis Strategy">Data Analysis Strategy</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-accent tracking-widest">Context / Constraints (Optional)</label>
                <Textarea 
                  placeholder="Describe your specific research goals or any feedback from your supervisor..."
                  className="h-32 resize-none"
                  value={context}
                  onChange={e => setContext(e.target.value)}
                />
              </div>

              <Button 
                className="w-full h-12 bg-accent hover:bg-accent/90 font-black uppercase tracking-widest text-xs" 
                onClick={handleGenerate}
                disabled={isGenerating}
              >
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                Generate Research Work
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-7 space-y-6">
            <div className="p-8 border-4 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
              <BookOpen className="h-12 w-12 text-accent opacity-20" />
              <h3 className="text-xl font-black opacity-40 uppercase">Research Thesis Engine</h3>
              <p className="text-xs text-muted-foreground opacity-60 max-w-sm">
                Get full-length research drafts with integrated academic citations and professional bibliographies.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="border-none shadow-2xl bg-white overflow-hidden print:shadow-none print:border">
            <CardHeader className="bg-accent text-white p-10 print:bg-white print:text-black print:border-b-2">
              <div className="flex justify-between items-start mb-4 print:hidden">
                <Badge variant="outline" className="text-white border-white/40 uppercase font-black text-[10px] tracking-widest">
                  {stage}
                </Badge>
                <span className="text-xs font-bold text-white/60">{field}</span>
              </div>
              <CardTitle className="text-4xl font-headline font-black uppercase tracking-tight">{result.title}</CardTitle>
              <CardDescription className="text-white/80 mt-2 print:text-black">
                Professional Research Document Draft
              </CardDescription>
            </CardHeader>
            <CardContent className="p-10 space-y-12">
              <div className="space-y-4">
                <h3 className="text-xl font-black uppercase tracking-widest text-accent print:text-black">Abstract</h3>
                <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed italic whitespace-pre-wrap pl-4 border-l-2 border-accent/20 print:border-black print:text-black">
                  {result.abstract}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-black uppercase tracking-widest text-accent print:text-black">Full Work Draft</h3>
                <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-accent/20 print:border-black print:text-black">
                  {result.fullDraft}
                </div>
              </div>

              {result.methodology && (
                <div className="space-y-4">
                  <h3 className="text-xl font-black uppercase tracking-widest text-accent print:text-black">Methodological Framework</h3>
                  <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-accent/20 print:border-black print:text-black">
                    {result.methodology}
                  </div>
                </div>
              )}

              <div className="pt-10 border-t-2 border-dashed">
                <h3 className="text-xl font-black uppercase tracking-widest text-primary flex items-center gap-2 mb-6 print:text-black">
                  <Quote className="h-5 w-5" /> Bibliography / References
                </h3>
                <div className="space-y-3 pl-4">
                  {result.references.map((ref: string, i: number) => (
                    <p key={i} className="text-sm text-muted-foreground leading-tight italic print:text-black">
                      {ref}
                    </p>
                  ))}
                </div>
              </div>

              <div className="pt-8 border-t space-y-4 print:hidden">
                <h4 className="font-black text-sm uppercase tracking-widest text-accent flex items-center gap-2">
                  <Zap className="h-4 w-4" /> Implementation Next Steps
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.nextSteps.map((step: string, i: number) => (
                    <div key={i} className="p-4 rounded-xl border bg-muted/5 flex items-center gap-3">
                      <div className="h-6 w-6 rounded-full bg-accent/10 flex items-center justify-center font-black text-accent text-[10px]">{i + 1}</div>
                      <p className="text-xs font-medium">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
