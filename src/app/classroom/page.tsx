
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, where, serverTimestamp, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Video, 
  Users, 
  MessageSquare,
  Layout,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Tv,
  Radio,
  ExternalLink,
  Link as LinkIcon,
  BookOpen
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

export default function LiveClassroomPage() {
  const { firestore, user } = useFirebase();
  const [isStartDialogOpen, setIsStartDialogOpen] = React.useState(false);
  const [newSessionSubject, setNewSessionSessionSubject] = React.useState('');
  const [newSessionTopic, setNewSessionTopic] = React.useState('');
  const [newSessionLink, setNewSessionLink] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // User Context
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userData } = useDoc(userDocRef);
  const isTeacher = userData?.role === 'teacher';

  // Available Sessions Stream
  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'liveSessions'), where('status', '==', 'active'));
  }, [firestore]);
  const { data: activeSessions, isLoading: sessionsLoading } = useCollection(sessionsQuery);

  const handleStartClass = () => {
    if (!firestore || !user || !newSessionLink) return;
    
    setIsSubmitting(true);
    const payload = {
      teacherId: user.uid,
      teacherName: `${userData?.firstName} ${userData?.lastName}`,
      subject: newSessionSubject || "General Instruction",
      topic: newSessionTopic || "Interactive Session",
      sessionLink: newSessionLink,
      status: 'active',
      createdAt: serverTimestamp(),
    };

    addDocumentNonBlocking(collection(firestore, 'liveSessions'), payload)
      .then(() => {
        setIsStartDialogOpen(false);
        setNewSessionSessionSubject('');
        setNewSessionTopic('');
        setNewSessionLink('');
        toast({ title: "Class Session Live", description: "Learners can now join your virtual room." });
      })
      .finally(() => setIsSubmitting(false));
  };

  const handleEndCall = (sessionId: string) => {
    if (isTeacher && firestore) {
      deleteDocumentNonBlocking(doc(firestore, 'liveSessions', sessionId));
      toast({ title: "Session Closed", description: "The live session has been removed from the portal." });
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <Layout className="h-8 w-8" /> Digital Learning Hub
          </h1>
          <p className="text-muted-foreground">Access active learning platforms for synchronous instruction.</p>
        </div>
        
        {isTeacher && (
          <Dialog open={isStartDialogOpen} onOpenChange={setIsStartDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 h-12 px-8 text-lg font-bold">
                <Video className="h-5 w-5 mr-2" /> Start New Session
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Session Configuration</DialogTitle>
                <CardDescription>Enter details for your Google Meet, Classroom, or Zoom session.</CardDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-primary tracking-widest">Subject Name</label>
                  <Input 
                    placeholder="e.g. Mathematics" 
                    value={newSessionSubject}
                    onChange={(e) => setNewSessionSessionSubject(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-primary tracking-widest">Lesson Topic</label>
                  <Input 
                    placeholder="e.g. Simultaneous Equations" 
                    value={newSessionTopic}
                    onChange={(e) => setNewSessionTopic(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-primary tracking-widest">Platform Link (URL)</label>
                  <div className="relative">
                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="https://meet.google.com/..." 
                      className="pl-9"
                      value={newSessionLink}
                      onChange={(e) => setNewSessionLink(e.target.value)}
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground italic">Paste your Google Meet or external classroom link here.</p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsStartDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleStartClass} disabled={isSubmitting || !newSessionLink} className="bg-primary">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Tv className="h-4 w-4 mr-2" />}
                  Go Live
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sessionsLoading ? (
          <div className="col-span-full py-20 text-center">
            <Loader2 className="h-10 w-10 animate-spin mx-auto opacity-20" />
            <p className="mt-4 text-xs font-black uppercase tracking-widest text-muted-foreground">Scanning for Active Sessions...</p>
          </div>
        ) : activeSessions && activeSessions.length > 0 ? (
          activeSessions.map((session) => (
            <Card key={session.id} className="edu-card-hover border-none shadow-lg overflow-hidden group">
              <CardHeader className="bg-primary/5 pb-4">
                <div className="flex justify-between items-start">
                  <Badge className="bg-red-500 text-white border-none font-black text-[10px] uppercase animate-pulse">
                    Session Active
                  </Badge>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </div>
                <CardTitle className="text-xl font-headline mt-2">{session.topic}</CardTitle>
                <CardDescription className="uppercase text-[10px] font-black tracking-widest text-primary flex items-center gap-2">
                  <BookOpen className="h-3 w-3" /> {session.subject}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="p-3 bg-muted/30 rounded-lg space-y-1">
                  <p className="text-[9px] font-black uppercase text-muted-foreground">Instructional Provider</p>
                  <p className="text-sm font-bold">{session.teacherName}</p>
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    className="flex-1 bg-accent hover:bg-accent/90 font-bold gap-2"
                    asChild
                  >
                    <a href={session.sessionLink} target="_blank" rel="noopener noreferrer">
                      Join External Class <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                  
                  {isTeacher && session.teacherId === user?.uid && (
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="shrink-0"
                      onClick={() => handleEndCall(session.id)}
                    >
                      <XCircleIcon className="h-5 w-5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
            <div className="p-6 rounded-full bg-muted/20">
              <LinkIcon className="h-12 w-12 text-muted-foreground opacity-30" />
            </div>
            <h3 className="text-xl font-headline font-bold text-muted-foreground">No Live Sessions</h3>
            <p className="text-sm text-muted-foreground/60 max-w-xs">Educators must create a session with a link before learners can join.</p>
          </div>
        )}
      </div>

      {/* Instructional Reminder */}
      <Card className="border-none shadow-md bg-primary/5">
        <CardContent className="p-6 flex items-start gap-4">
          <div className="p-3 bg-primary/10 rounded-xl">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm uppercase tracking-widest text-primary">Security Protocol</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              For security, only join sessions hosted by certified educators within the EDUGEN portal. Clicking "Join External Class" will open your session in a new tab on platforms like Google Meet or Zoom.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function XCircleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  );
}
