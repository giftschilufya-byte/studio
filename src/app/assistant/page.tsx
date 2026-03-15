
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Sparkles, 
  Send, 
  Loader2, 
  Bot, 
  User, 
  Zap, 
  BookOpen, 
  Lightbulb,
  History,
  MessageCircle,
  Info
} from 'lucide-react';
import { askAssistant } from '@/ai/flows/learning-assistant';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

export default function AssistantPage() {
  const { firestore, user } = useFirebase();
  const [messages, setMessages] = React.useState<Array<{ role: 'user' | 'assistant', content: string }>>([]);
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const [input, setInput] = React.useState('');
  const [isTyping, setIsTyping] = React.useState(false);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'users'), where('id', '==', user.uid));
  }, [firestore, user]);
  const { data: userProfile } = useCollection(userDocRef);
  const gradeLevel = userProfile?.[0]?.learnerGrade || 'Form 1';

  const handleSend = async (overrideInput?: string) => {
    const messageToSend = overrideInput || input.trim();
    if (!messageToSend || isTyping) return;

    setInput('');
    setSuggestions([]);
    setMessages(prev => [...prev, { role: 'user', content: messageToSend }]);
    setIsTyping(true);

    try {
      const data = await askAssistant({
        query: messageToSend,
        gradeLevel,
        history: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', content: m.content }))
      });

      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
      if (data.suggestions && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
      }
    } catch (error: any) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Assistant Busy', description: 'The learning portal is high demand. Please retry in a few seconds.' });
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto h-[calc(100vh-2rem)] flex flex-col gap-8">
      <OfficialHeader />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-black text-primary flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-accent" /> Learning Assistant
          </h1>
          <p className="text-muted-foreground">Your personal AI academic tutor, available 24/7.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { setMessages([]); setSuggestions([]); }}><History className="h-4 w-4 mr-2" /> Clear History</Button>
        </div>
      </div>

      <Card className="flex-1 border-none shadow-2xl bg-white overflow-hidden flex flex-col relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary" />
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-8 py-12">
              <div className="p-6 rounded-full bg-primary/5 relative">
                <Bot className="h-16 w-16 text-primary" />
                <Sparkles className="h-6 w-6 text-accent absolute top-0 right-0 animate-pulse" />
              </div>
              <div className="space-y-4 max-w-lg">
                <h3 className="text-2xl font-headline font-black">How can I help you today?</h3>
                <div className="p-4 bg-primary/5 border border-primary/10 rounded-2xl text-left space-y-3">
                  <div className="flex items-center gap-2 text-primary font-black uppercase text-[10px] tracking-widest">
                    <Info className="h-3 w-3" /> Educational Generation Scope
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    The ZAM-LEARN Learning Assistant generates detailed pedagogical responses strictly aligned with the Zambian 3-6-6-3 curriculum. 
                    Each response includes competence-based explanations, relevant local examples, and tailored follow-up 
                    suggestions to ensure comprehensive understanding of complex academic topics.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-lg">
                {[
                  { icon: BookOpen, text: "Explain Photosynthesis", query: "Can you explain photosynthesis in simple terms for my biology class?" },
                  { icon: Zap, text: "Solve Math Problem", query: "How do I solve simultaneous equations using the substitution method?" },
                  { icon: Lightbulb, text: "Exam Study Strategy", query: "What are the best study techniques for Zambian history exams?" },
                  { icon: User, text: "Career Advice", query: "What career paths are available for someone who likes integrated science?" }
                ].map((hint, i) => (
                  <Button key={i} variant="outline" className="h-auto py-4 px-6 justify-start gap-4 text-left border-2 hover:border-primary/50 hover:bg-primary/5" onClick={() => { handleSend(hint.query) }}>
                    <hint.icon className="h-5 w-5 text-accent shrink-0" />
                    <span className="text-xs font-bold leading-tight">{hint.text}</span>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-4 ${m.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                  {m.role === 'assistant' && (
                    <Avatar className="h-10 w-10 border-2 border-primary/20 shrink-0">
                      <AvatarFallback className="bg-primary text-white"><Bot className="h-5 w-5" /></AvatarFallback>
                    </Avatar>
                  )}
                  <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'assistant' 
                      ? 'bg-muted/50 border font-medium text-foreground' 
                      : 'bg-primary text-white font-bold shadow-lg'
                  }`}>
                    {m.content}
                  </div>
                  {m.role === 'user' && (
                    <Avatar className="h-10 w-10 border-2 border-primary/20 shrink-0">
                      <AvatarFallback className="bg-accent text-white"><User className="h-5 w-5" /></AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              
              {suggestions.length > 0 && !isTyping && (
                <div className="flex flex-col items-start gap-3 ml-14 animate-in fade-in slide-in-from-left-2 duration-500">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-primary tracking-widest opacity-60">
                    <MessageCircle className="h-3 w-3" /> Related Follow-ups
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((s, i) => (
                      <Badge 
                        key={i} 
                        variant="secondary" 
                        className="px-4 py-2 bg-primary/5 text-primary border-primary/20 cursor-pointer hover:bg-primary hover:text-white transition-all font-bold text-xs"
                        onClick={() => handleSend(s)}
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          {isTyping && (
            <div className="flex gap-4 animate-in fade-in">
              <Avatar className="h-10 w-10 border-2 border-primary/20">
                <AvatarFallback className="bg-primary text-white"><Bot className="h-5 w-5" /></AvatarFallback>
              </Avatar>
              <div className="bg-muted/50 p-4 rounded-2xl flex items-center gap-2">
                <div className="h-2 w-2 bg-primary/40 rounded-full animate-bounce" />
                <div className="h-2 w-2 bg-primary/40 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="h-2 w-2 bg-primary/40 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
        </div>

        <div className="p-6 bg-muted/10 border-t mt-auto">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-xl blur opacity-10 group-focus-within:opacity-20 transition duration-1000"></div>
            <div className="relative flex gap-2 bg-white p-2 rounded-xl border-2 focus-within:border-primary transition-colors shadow-sm">
              <textarea 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Ask your academic question here..."
                className="flex-1 h-14 resize-none px-4 py-3 text-sm focus:outline-none bg-transparent"
              />
              <Button 
                onClick={() => handleSend()} 
                disabled={!input.trim() || isTyping} 
                className="h-14 w-14 rounded-lg bg-primary shadow-xl shadow-primary/20"
              >
                {isTyping ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-6 w-6" />}
              </Button>
            </div>
          </div>
          <p className="text-[10px] text-center mt-4 text-muted-foreground uppercase font-black tracking-widest">
            ZAM-LEARN AI Tutor • 1 Learning Coin per response
          </p>
        </div>
      </Card>
    </div>
  );
}
