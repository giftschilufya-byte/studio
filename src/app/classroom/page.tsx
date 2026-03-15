
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, where, serverTimestamp, doc, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Video, 
  Users, 
  Layout,
  Loader2,
  ShieldCheck,
  Tv,
  ExternalLink,
  Link as LinkIcon,
  BookOpen,
  CalendarDays,
  PlayCircle,
  XCircle,
  MessageSquare
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

export default function LiveClassroomPage() {
  const { firestore, user } = useFirebase();
  const [isStartDialogOpen, setIsStartDialogOpen] = React.useState(false);
  const [isMissionDialogOpen, setIsMissionDialogOpen] = React.useState(false);
  const [selectedMission, setSelectedMission] = React.useState<any>(null);
  
  // Form States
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

  // Active Sessions Stream (Simplified query to avoid composite index requirement)
  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'liveSessions'), where('status', '==', 'active'));
  }, [firestore, user]);
  const { data: rawSessions, isLoading: sessionsLoading } = useCollection(sessionsQuery);

  // Sort sessions client-side
  const activeSessions = React.useMemo(() => {
    if (!rawSessions) return [];
    return [...rawSessions].sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() || 0;
      const timeB = b.createdAt?.toMillis?.() || 0;
      return timeB - timeA;
    });
  }, [rawSessions]);

  // Assigned Missions (Visible only to the teacher assigned to them)
  const assignedMissionsQuery = useMemoFirebase(() => {
    if (!firestore || !user || !isTeacher) return null;
    return query(
      collection(firestore, 'lessonRequests'), 
      where('teacherId', '==', user.uid), 
      where('status', '==', 'assigned')
    );
  }, [firestore, user, isTeacher]);
  const { data: assignedMissions, isLoading: missionsLoading } = useCollection(assignedMissionsQuery);

  const handleStartClass = (type: 'general' | 'mission') => {
    if (!firestore || !user || !newSessionLink) return;
    
    setIsSubmitting(true);
    const payload = {
      teacherId: user.uid,
      teacherName: `${userData?.firstName} ${userData?.lastName}`,
      subject: type === 'mission' ? selectedMission.subject : (newSessionSubject || "General Instruction"),
      topic: type === 'mission' ? selectedMission.topic : (newSessionTopic || "Interactive Session"),
      sessionLink: newSessionLink,
      requestId: type === 'mission' ? selectedMission.id : null,
      status: 'active',
      createdAt: serverTimestamp(),
    };

    addDocumentNonBlocking(collection(firestore, 'liveSessions'), payload)
      .then(() => {
        setIsStartDialogOpen(false);
        setIsMissionDialogOpen(false);
        setNewSessionSessionSubject('');
        setNewSessionTopic('');
        setNewSessionLink('');
        setSelectedMission(null);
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
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-10">
      <OfficialHeader />
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-headline font-black text-primary flex items-center gap-3 tracking-tighter">
            <Layout className="h-10 w-10" /> Digital Learning Hub
          </h1>
          <p className="text-muted-foreground font-medium">Access active platforms for real-time synchronous instruction.</p>
        </div>
        
        {isTeacher && (
          <Dialog open={isStartDialogOpen} onOpenChange={setIsStartDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 h-14 px-8 text-lg font-black shadow-xl shadow-primary/20">
                <Video className="h-5 w-5 mr-2" /> Start General Session
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter">General Session</DialogTitle>
                <DialogDescription>Setup a spontaneous session for any students to join.</DialogDescription>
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
                  <label className="text-[10px] font-black uppercase text-primary tracking-widest">Platform Link (Google Meet/Zoom)</label>
                  <div className="relative">
                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="https://meet.google.com/..." 
                      className="pl-9"
                      value={newSessionLink}
                      onChange={(e) => setNewSessionLink(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsStartDialogOpen(false)}>Cancel</Button>
                <Button onClick={() => handleStartClass('general')} disabled={isSubmitting || !newSessionLink} className="bg-primary font-bold">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Tv className="h-4 w-4 mr-2" />}
                  Go Live
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isTeacher && assignedMissions && assignedMissions.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-widest text-primary flex items-center gap-2">
            <MessageSquare className="h-5 w-5" /> Missions Ready for Instruction
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {assignedMissions.map((mission) => (
              <Card key={mission.id} className="border-2 border-primary/20 shadow-lg bg-primary/5 hover:border-primary transition-all">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start mb-2">
                    <Badge className="bg-primary text-white font-black text-[9px] uppercase">{mission.subject}</Badge>
                    <span className="text-[9px] font-black uppercase text-muted-foreground flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" /> Scheduled: {mission.scheduledTime}
                    </span>
                  </div>
                  <CardTitle className="text-xl font-black tracking-tight">{mission.topic}</CardTitle>
                  <CardDescription className="text-xs font-bold text-primary/60 uppercase">Learner: {mission.learnerName}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs text-muted-foreground line-clamp-2 italic">"{mission.description}"</p>
                  <Dialog open={isMissionDialogOpen && selectedMission?.id === mission.id} onOpenChange={(open) => {
                    setIsMissionDialogOpen(open);
                    if (open) setSelectedMission(mission);
                  }}>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-primary hover:bg-primary/90 font-black uppercase tracking-widest text-xs h-11 gap-2">
                        <PlayCircle className="h-4 w-4" /> Initialize Mission
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-black uppercase tracking-tighter">Mission Activation</DialogTitle>
                        <DialogDescription>Provide the classroom link for <strong>{mission.learnerName}</strong> to join.</DialogDescription>
                      </DialogHeader>
                      <div className="py-6 space-y-4">
                        <div className="p-4 bg-muted/50 rounded-xl space-y-1">
                          <p className="text-[10px] font-black uppercase opacity-50">Assigned Topic</p>
                          <p className="font-bold text-primary">{mission.topic}</p>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase text-primary tracking-widest">Instructional Link (URL)</label>
                          <div className="relative">
                            <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                              placeholder="https://meet.google.com/..." 
                              className="pl-9 h-12"
                              value={newSessionLink}
                              onChange={(e) => setNewSessionLink(e.target.value)}
                            />
                          </div>
                          <p className="text-[10px] text-muted-foreground italic px-1">Paste your Google Meet or external platform URL.</p>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsMissionDialogOpen(false)}>Cancel</Button>
                        <Button onClick={() => handleStartClass('mission')} disabled={isSubmitting || !newSessionLink} className="bg-primary font-bold">
                          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Tv className="h-4 w-4 mr-2" />}
                          Start Mission
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-6">
        <h2 className="text-xl font-black uppercase tracking-widest text-foreground flex items-center gap-2">
          <Users className="h-5 w-5 text-accent" /> Active Learning Sessions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sessionsLoading ? (
            <div className="col-span-full py-20 text-center">
              <Loader2 className="h-10 w-10 animate-spin mx-auto opacity-20" />
              <p className="mt-4 text-xs font-black uppercase tracking-widest text-muted-foreground">Scanning for Active Instruction...</p>
            </div>
          ) : activeSessions && activeSessions.length > 0 ? (
            activeSessions.map((session) => (
              <Card key={session.id} className="edu-card-hover border-none shadow-xl overflow-hidden group bg-white">
                <CardHeader className="bg-primary/5 pb-4">
                  <div className="flex justify-between items-start">
                    <Badge className="bg-red-500 text-white border-none font-black text-[10px] uppercase animate-pulse">
                      LIVE NOW
                    </Badge>
                    <Tv className="h-4 w-4 text-primary opacity-20" />
                  </div>
                  <CardTitle className="text-2xl font-headline font-black mt-2 tracking-tight group-hover:text-primary transition-colors">
                    {session.topic}
                  </CardTitle>
                  <CardDescription className="uppercase text-[10px] font-black tracking-widest text-primary flex items-center gap-2">
                    <BookOpen className="h-3 w-3" /> {session.subject}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center font-black text-primary">
                      {session.teacherName.charAt(0)}
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase text-muted-foreground">Certified Instructor</p>
                      <p className="text-sm font-bold">{session.teacherName}</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      className="flex-1 bg-accent hover:bg-accent/90 font-black uppercase tracking-widest text-xs h-12 gap-2"
                      asChild
                    >
                      <a href={session.sessionLink} target="_blank" rel="noopener noreferrer">
                        Join Platform <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                    
                    {isTeacher && session.teacherId === user?.uid && (
                      <Button 
                        variant="destructive" 
                        size="icon" 
                        className="shrink-0 h-12 w-12"
                        onClick={() => handleEndCall(session.id)}
                      >
                        <XCircle className="h-6 w-6" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-32 border-4 border-dashed rounded-[3rem] flex flex-col items-center justify-center bg-white/50 text-center space-y-6">
              <div className="p-8 rounded-full bg-muted/20 relative">
                <LinkIcon className="h-16 w-16 text-muted-foreground opacity-30" />
                <div className="absolute inset-0 animate-ping rounded-full border-2 border-muted/20" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-headline font-black text-muted-foreground uppercase tracking-tight">No Active Sessions</h3>
                <p className="text-sm text-muted-foreground/60 max-w-xs mx-auto">
                  {isTeacher 
                    ? "Activate an assigned mission or start a general session to begin teaching." 
                    : "Educators must create a session before learners can join. Check back soon!"}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Security Advisory */}
      <Card className="border-none shadow-lg bg-gradient-to-r from-primary/5 to-accent/5 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
        <CardContent className="p-8 flex items-start gap-6">
          <div className="p-4 bg-white rounded-2xl shadow-sm border border-primary/10">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-2">
            <h4 className="font-black text-sm uppercase tracking-[0.2em] text-primary">Protocol for Synchronous Instruction</h4>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
              For system integrity, all instructional sessions must be hosted on certified external platforms. Ensure you are signed in with your professional Ministry credentials. All session links are audited for user safety within the EDUGEN digital environment.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
