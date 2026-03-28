
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, GraduationCap, Sparkles, Send, FileText, Printer, Quote, Save, Library, Trash2, BookOpen, History, Plus } from 'lucide-react';
import { getAssignmentHelp } from '@/ai/flows/assignment-assistant';
import { UNIVERSITY_FIELDS } from '@/app/lib/zambian-curriculum';
import { toast } from '@/hooks/use-toast';
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, serverTimestamp, doc, orderBy } from 'firebase/firestore';

export default function AssignmentAssistantPage() {
  const { firestore, user } = useFirebase();
  const [activeTab, setActiveTab] = React.useState('generator');
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  
  const [field, setField] = React.useState('');
  const [course, setCourse] = React.useState('');
  const [taskType, setTaskType] = React.useState<any>('Full Assignment Draft');
  const [details, setDetails] = React.useState('');

  // Fetch saved assignments
  const savedQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'assignments'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
  }, [firestore, user]);

  const { data: savedAssignments, isLoading: savedLoading } = useCollection(savedQuery);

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

  const handleSaveToLibrary = () => {
    if (!firestore || !user || !result) return;
    setIsSaving(true);
    
    addDocumentNonBlocking(collection(firestore, 'assignments'), {
      userId: user.uid,
      title: result.title,
      field,
      course,
      taskType,
      content: result,
      createdAt: serverTimestamp(),
    }).then(() => {
      toast({ title: "Assignment Saved", description: "Document archived in your library." });
    }).finally(() => {
      setIsSaving(false);
    });
  };

  const handleDelete = (id: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'assignments', id));
    toast({ variant: 'destructive', title: "Document Deleted" });
  };

  const handleOpenSaved = (saved: any) => {
    setResult(saved.content);
    setField(saved.field);
    setCourse(saved.course);
    setTaskType(saved.taskType);
    setActiveTab("generator");
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 print:p-0">
      <div className="print:hidden">
        <OfficialHeader />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-headline font-black text-primary flex items-center gap-3">
            <GraduationCap className="h-8 w-8 text-accent" /> Assignment Assistant
          </h1>
          <p className="text-muted-foreground">Full academic assignment drafting with citations and references.</p>
        </div>
        <div className="flex gap-2">
          {result && activeTab === 'generator' && (
            <>
              <Button variant="outline" size="sm" onClick={handleSaveToLibrary} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save Library
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-2" /> Print PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => setResult(null)}>
                <Plus className="h-4 w-4 mr-2" /> New Assignment
              </Button>
            </>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8 print:block">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl print:hidden">
          <TabsTrigger value="generator" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <GraduationCap className="h-4 w-4 mr-2" /> Assignment Creator
          </TabsTrigger>
          <TabsTrigger value="library" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Library className="h-4 w-4 mr-2" /> Saved Assignments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="print:block">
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
                    <label className="text-[10px] font-black uppercase text-primary tracking-widest">Request Type</label>
                    <Select onValueChange={setTaskType} defaultValue={taskType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Full Assignment Draft">Full Assignment Draft</SelectItem>
                        <SelectItem value="Topic Suggestions">Topic Suggestions</SelectItem>
                        <SelectItem value="Outline Generation">Outline Generation</SelectItem>
                        <SelectItem value="Writing Guide">Writing Guide</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-primary tracking-widest">Assignment Brief / Details</label>
                    <Textarea 
                      placeholder="Paste your assignment instructions or describe what you need help with..."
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
                    Generate Full Assignment
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-7 flex flex-col gap-6">
                <div className="flex-1 flex items-center justify-center border-4 border-dashed rounded-3xl bg-muted/10 p-12 text-center">
                  <div className="max-w-xs space-y-4">
                    <FileText className="h-12 w-12 text-accent mx-auto opacity-20" />
                    <h3 className="text-xl font-bold opacity-40 uppercase tracking-tighter">Academic Generator</h3>
                    <p className="text-xs text-muted-foreground opacity-60">
                      Generate high-quality, long-form assignments with professional structure, citations, and references.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Card className="border-none shadow-2xl bg-white overflow-hidden print:shadow-none print:border">
                <CardHeader className="bg-primary text-white p-10 print:bg-white print:text-black print:border-b-2">
                  <div className="flex justify-between items-start mb-4 print:hidden">
                    <Badge variant="outline" className="text-white border-white/40 uppercase font-black text-[10px] tracking-widest">
                      {taskType}
                    </Badge>
                    <span className="text-xs font-bold text-white/60">{field} | {course}</span>
                  </div>
                  <CardTitle className="text-4xl font-headline font-black uppercase tracking-tight">{result.title}</CardTitle>
                  <CardDescription className="text-white/80 mt-2 print:text-black">
                    Formal Academic Assignment Draft
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-10 space-y-12">
                  <div className="space-y-4">
                    <h3 className="text-xl font-black uppercase tracking-widest text-primary print:text-black">Introduction</h3>
                    <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-primary/20 print:border-black print:text-black">
                      {result.introduction}
                    </div>
                  </div>

                  {result.sections.map((section: any, i: number) => (
                    <div key={i} className="space-y-4">
                      <h3 className="text-xl font-black uppercase tracking-widest text-primary print:text-black">{section.heading}</h3>
                      <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-primary/20 print:border-black print:text-black">
                        {section.content}
                      </div>
                    </div>
                  ))}

                  <div className="space-y-4">
                    <h3 className="text-xl font-black uppercase tracking-widest text-primary print:text-black">Conclusion</h3>
                    <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-primary/20 print:border-black print:text-black">
                      {result.conclusion}
                    </div>
                  </div>

                  <div className="pt-10 border-t-2 border-dashed">
                    <h3 className="text-xl font-black uppercase tracking-widest text-accent flex items-center gap-2 mb-6 print:text-black">
                      <Quote className="h-5 w-5" /> Reference List
                    </h3>
                    <div className="space-y-3 pl-4">
                      {result.references.map((ref: string, i: number) => (
                        <p key={i} className="text-sm text-muted-foreground leading-tight italic print:text-black">
                          {ref}
                        </p>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 bg-primary/5 rounded-2xl border-2 border-primary/10 print:hidden">
                    <h4 className="font-black text-sm uppercase tracking-widest text-primary flex items-center gap-2 mb-4">
                      <FileText className="h-4 w-4" /> Strategic Takeaways
                    </h4>
                    <ul className="space-y-2">
                      {result.keyTakeaways.map((point: string, i: number) => (
                        <li key={i} className="text-xs flex items-start gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library" className="animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-20" />
                <p className="mt-4 text-muted-foreground font-medium">Accessing Archives...</p>
              </div>
            ) : savedAssignments && savedAssignments.length > 0 ? (
              savedAssignments.map((a) => (
                <Card key={a.id} className="border-none shadow-lg bg-white overflow-hidden edu-card-hover">
                  <CardHeader className="bg-primary/5 pb-4">
                    <div className="flex justify-between items-start">
                      <Badge className="bg-primary text-white border-none font-black text-[10px] uppercase">
                        {a.course}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(a.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardTitle className="text-xl font-headline mt-2">{a.title}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <History className="h-3 w-3" /> Saved {a.createdAt?.toDate().toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground uppercase font-black tracking-widest">Type</span>
                      <span className="font-bold">{a.taskType}</span>
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90 gap-2" onClick={() => handleOpenSaved(a)}>
                      <BookOpen className="h-4 w-4" /> View Full Assignment
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
                <div className="p-6 rounded-full bg-muted/20">
                  <GraduationCap className="h-12 w-12 text-muted-foreground opacity-30" />
                </div>
                <h3 className="text-xl font-headline font-bold text-muted-foreground">Archive Empty</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs">Your generated assignments will appear here.</p>
                <Button variant="outline" onClick={() => setActiveTab("generator")}>Create First Assignment</Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
