
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Zap, ListOrdered, BookOpen, Quote, ShieldCheck } from 'lucide-react';
import { getResearchHelp } from '@/ai/flows/research-assistant';
import { UNIVERSITY_FIELDS } from '@/app/lib/zambian-curriculum';
import { toast } from '@/hooks/use-toast';

export default function ResearchAssistantPage() {
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  
  const [topic, setTopic] = React.useState('');
  const [field, setField] = React.useState('');
  const [stage, setStage] = React.useState<any>('Literature Review Strategy');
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
      toast({ variant: 'destructive', title: 'System Busy', description: 'Could not generate research plan. Please retry.' });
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
            <Search className="h-8 w-8 text-accent" /> Research Assistant
          </h1>
          <p className="text-muted-foreground">Literature review, methodology design, and citation tools.</p>
        </div>
        {result && (
          <Button variant="outline" size="sm" onClick={() => setResult(null)}>
            <Zap className="h-4 w-4 mr-2" /> New Research Inquiry
          </Button>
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
                <label className="text-[10px] font-black uppercase text-accent tracking-widest">Research Stage</label>
                <Select onValueChange={setStage} defaultValue={stage}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Literature Review Strategy">Literature Review Strategy</SelectItem>
                    <SelectItem value="Methodology Design">Methodology Design</SelectItem>
                    <SelectItem value="Citation & Formatting Help">Citation & Formatting Help</SelectItem>
                    <SelectItem value="Data Analysis Planning">Data Analysis Planning</SelectItem>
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
                Generate Research Strategy
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-7 space-y-6">
            {[
              { icon: BookOpen, title: "Literature Mastery", text: "Get strategies for identifying and synthesizing the best academic sources." },
              { icon: ListOrdered, title: "Methodological Rigor", text: "Design robust qualitative or quantitative frameworks for your study." },
              { icon: Quote, title: "Precision Citations", text: "Ensure your references meet international APA, Harvard, or MLA standards." }
            ].map((tip, i) => (
              <div key={i} className="flex gap-4 p-6 rounded-2xl bg-white border shadow-sm border-accent/10">
                <div className="p-3 rounded-xl bg-accent/5 h-fit"><tip.icon className="h-6 w-6 text-accent" /></div>
                <div className="space-y-1">
                  <h4 className="font-black text-sm uppercase tracking-widest">{tip.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{tip.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="border-none shadow-2xl bg-white">
            <CardHeader className="bg-accent text-white p-8">
              <div className="flex justify-between items-start mb-4">
                <Badge variant="outline" className="text-white border-white/40 uppercase font-black text-[10px] tracking-widest">
                  {stage}
                </Badge>
                <span className="text-xs font-bold text-white/60">{field}</span>
              </div>
              <CardTitle className="text-3xl font-headline font-black uppercase tracking-tight">Research Framework</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {result.strategy}
              </div>

              {result.recommendedMethodologies && (
                <div className="space-y-4 pt-6 border-t">
                  <h4 className="font-black text-sm uppercase tracking-widest text-accent underline">Potential Methodologies</h4>
                  <div className="flex flex-wrap gap-2">
                    {result.recommendedMethodologies.map((m: string, i: number) => (
                      <Badge key={i} className="bg-accent/10 text-accent border-accent/20 px-3 py-1 font-bold">
                        {m}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {result.formattingTips && (
                <div className="p-6 bg-muted/30 rounded-2xl border-2 border-muted italic text-xs leading-relaxed">
                  <p className="font-black uppercase text-[10px] text-muted-foreground mb-2">Formatting Advisor:</p>
                  {result.formattingTips}
                </div>
              )}

              <div className="space-y-4 pt-6 border-t">
                <h4 className="font-black text-sm uppercase tracking-widest text-primary">Strategic Next Steps</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.nextSteps.map((step: string, i: number) => (
                    <div key={i} className="p-4 rounded-xl border bg-white flex items-center gap-3">
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center font-black text-primary text-[10px]">{i + 1}</div>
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
