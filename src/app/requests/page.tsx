
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, serverTimestamp, where, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Search, 
  BookOpen, 
  User, 
  MessageSquare, 
  Clock, 
  Loader2, 
  ChevronRight,
  Filter,
  CheckCircle2,
  Trash2,
  CalendarDays,
  ArrowRight
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { ZAMBIAN_SUBJECTS, ZAMBIAN_GRADES } from '@/app/lib/zambian-curriculum';
import { toast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export default function LessonRequestsPage() {
  const { firestore, user } = useFirebase();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isPostDialogOpen, setIsPostDialogOpen] = React.useState(false);
  const [isAcceptDialogOpen, setIsAcceptDialogOpen] = React.useState(false);
  const [selectedRequestId, setSelectedRequestId] = React.useState<string | null>(null);
  const [scheduledTime, setScheduledTime] = React.useState('');

  // User context
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'users'), where('id', '==', user.uid));
  }, [firestore, user]);
  const { data: userProfile } = useCollection(userDocRef);
  const isLearner = userProfile?.[0]?.role === 'learner';

  // Requests stream
  const requestsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'lessonRequests'), orderBy('createdAt', 'desc'));
  }, [firestore]);
  const { data: requests, isLoading } = useCollection(requestsQuery);

  const handlePostRequest = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!firestore || !user) return;

    const formData = new FormData(e.currentTarget);
    setIsSubmitting(true);

    const payload = {
      learnerId: user.uid,
      learnerName: userProfile?.[0]?.firstName || 'A Student',
      subject: formData.get('subject'),
      topic: formData.get('topic'),
      gradeLevel: formData.get('grade'),
      description: formData.get('description'),
      status: 'open',
      createdAt: serverTimestamp(),
    };

    addDocumentNonBlocking(collection(firestore, 'lessonRequests'), payload)
      .then(() => {
        toast({ title: "Request Posted", description: "Your teaching request is now visible to educators." });
        setIsPostDialogOpen(false);
      })
      .finally(() => setIsSubmitting(false));
  };

  const handleConfirmAccept = () => {
    if (!firestore || !user || !selectedRequestId || !scheduledTime) {
      toast({ variant: 'destructive', title: "Missing Information", description: "Please indicate a start time for the lesson." });
      return;
    }
    
    setIsSubmitting(true);
    updateDocumentNonBlocking(doc(firestore, 'lessonRequests', selectedRequestId), {
      status: 'assigned',
      teacherId: user.uid,
      teacherName: (userProfile?.[0]?.firstName || '') + ' ' + (userProfile?.[0]?.lastName || ''),
      scheduledTime: scheduledTime,
      assignedAt: serverTimestamp(),
    });
    
    toast({ title: "Mission Accepted", description: `You have been assigned. Go to Live Classroom to start the session when ready.` });
    setIsAcceptDialogOpen(false);
    setSelectedRequestId(null);
    setScheduledTime('');
    setIsSubmitting(false);
  };

  const handleCompleteMission = (req: any) => {
    if (!firestore || !user) return;
    
    updateDocumentNonBlocking(doc(firestore, 'lessonRequests', req.id), {
      status: 'completed',
      completedAt: serverTimestamp(),
    });

    addDocumentNonBlocking(collection(firestore, 'missionPayouts'), {
      teacherId: user.uid,
      teacherName: (userProfile?.[0]?.firstName || '') + ' ' + (userProfile?.[0]?.lastName || ''),
      teacherEmail: user.email,
      learnerId: req.learnerId,
      learnerName: req.learnerName,
      topic: req.topic,
      subject: req.subject,
      requestId: req.id,
      status: 'pending',
      amount: 50,
      createdAt: serverTimestamp(),
    });

    toast({ 
      title: "Mission Completed", 
      description: "Well done! Your payout request has been sent to administration." 
    });
  };

  const handleDeleteRequest = (requestId: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'lessonRequests', requestId));
    toast({ variant: 'destructive', title: "Request Cancelled", description: "Your request has been removed." });
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Lesson Marketplace</h1>
          <p className="text-muted-foreground">Request specific help or browse student needs.</p>
        </div>
        {isLearner && (
          <Dialog open={isPostDialogOpen} onOpenChange={setIsPostDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 h-12 px-6 font-bold">
                <Plus className="h-5 w-5 mr-2" /> Request New Lesson
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>What do you need to learn?</DialogTitle>
              </DialogHeader>
              <form onSubmit={handlePostRequest} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest opacity-50">Subject</label>
                    <Select name="subject" required>
                      <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                      <SelectContent>{ZAMBIAN_SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest opacity-50">Grade</label>
                    <Select name="grade" required>
                      <SelectTrigger><SelectValue placeholder="Grade" /></SelectTrigger>
                      <SelectContent>{ZAMBIAN_GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest opacity-50">Specific Topic</label>
                  <Input name="topic" placeholder="e.g. Simultaneous Equations" required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest opacity-50">Detailed Narrative</label>
                  <Textarea name="description" placeholder="Describe exactly what you are struggling with..." className="resize-none h-32" />
                </div>
                <Button type="submit" className="w-full h-12 font-bold" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Post Request (10 Learning Coins)"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-md">
            <CardHeader><CardTitle className="text-lg">Search & Filter</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                <Input placeholder="Search topics..." className="pl-9 text-xs" />
              </div>
              <Button variant="outline" className="w-full justify-start text-xs"><Filter className="h-3.5 w-3.5 mr-2" /> Filter by Subject</Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="py-20 text-center"><Loader2 className="h-10 w-10 animate-spin mx-auto opacity-20" /></div>
          ) : requests && requests.length > 0 ? (
            <div className="grid gap-4">
              {requests.map((req) => (
                <Card key={req.id} className="edu-card-hover border-none shadow-md group overflow-hidden">
                  <div className={`h-1 w-full ${req.status === 'open' ? 'bg-primary' : req.status === 'assigned' ? 'bg-blue-500' : 'bg-emerald-500'}`} />
                  <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
                        <BookOpen className="h-6 w-6 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-black text-lg">{req.topic}</h3>
                          <Badge variant="secondary" className="text-[10px] uppercase font-black">{req.subject}</Badge>
                          <Badge variant="outline" className={`text-[10px] uppercase font-black ${req.status === 'open' ? 'text-primary' : 'text-blue-600'}`}>
                            {req.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1">{req.description}</p>
                        <div className="flex flex-wrap items-center gap-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60 pt-2">
                          <span className="flex items-center gap-1"><User className="h-3 w-3" /> {req.learnerName}</span>
                          <span className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> {req.gradeLevel}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {req.createdAt?.toDate().toLocaleDateString()}</span>
                          {req.scheduledTime && (
                            <span className="flex items-center gap-1 text-primary font-black"><CalendarDays className="h-3 w-3" /> Scheduled: {req.scheduledTime}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      {!isLearner && req.status === 'open' && (
                        <Button 
                          onClick={() => {
                            setSelectedRequestId(req.id);
                            setIsAcceptDialogOpen(true);
                          }} 
                          className="bg-primary hover:bg-primary/90 font-bold h-9"
                        >
                          Accept Teaching Mission
                        </Button>
                      )}

                      {!isLearner && req.status === 'assigned' && req.teacherId === user?.uid && (
                        <div className="flex gap-2">
                          <Button 
                            variant="outline"
                            onClick={() => router.push('/classroom')}
                            className="font-bold h-9 gap-2"
                          >
                            Go to Class <ArrowRight className="h-4 w-4" />
                          </Button>
                          <Button onClick={() => handleCompleteMission(req)} className="bg-blue-600 hover:bg-blue-700 font-bold h-9">
                            Complete Mission
                          </Button>
                        </div>
                      )}

                      {!isLearner && req.status === 'assigned' && req.teacherId !== user?.uid && (
                        <Badge variant="outline" className="bg-muted text-muted-foreground font-black uppercase text-[10px]">
                          Assigned to {req.teacherName}
                        </Badge>
                      )}

                      {isLearner && req.learnerId === user?.uid && req.status !== 'completed' && (
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteRequest(req.id)} className="text-destructive hover:bg-destructive/10">
                          <Trash2 className="h-4 w-4 mr-2" /> Cancel Request
                        </Button>
                      )}

                      {req.status === 'completed' && (
                        <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs">
                          <CheckCircle2 className="h-5 w-5" /> Mission Finalized
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="h-[400px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center p-12 text-center opacity-40">
              <MessageSquare className="h-16 w-16 mb-4" />
              <h3 className="text-xl font-black">No Active Requests</h3>
              <p className="text-xs">Once students request lessons, they will appear here for teachers to view.</p>
            </div>
          )}
        </div>
      </div>

      {/* Accept Mission Dialog */}
      <Dialog open={isAcceptDialogOpen} onOpenChange={setIsAcceptDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule This Lesson</DialogTitle>
            <DialogDescription>Indicate to the student when you will be available to start this lesson.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-primary">Start Time / Day</label>
              <Input 
                placeholder="e.g. Today at 14:00 or tomorrow morning" 
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
              <p className="text-[10px] text-muted-foreground italic">This will be visible to the student immediately.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsAcceptDialogOpen(false); setScheduledTime(''); }}>Cancel</Button>
            <Button className="bg-primary" onClick={handleConfirmAccept} disabled={!scheduledTime || isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
              Confirm & Accept Mission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
