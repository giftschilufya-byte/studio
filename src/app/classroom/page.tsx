'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking, useDoc, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, serverTimestamp, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Video, 
  Mic, 
  MicOff, 
  VideoOff, 
  Monitor, 
  PhoneOff, 
  Users, 
  MessageSquare,
  Layout,
  Circle,
  Settings,
  MoreVertical,
  AlertCircle,
  Loader2,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  XCircle,
  Tv,
  Radio
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function LiveClassroomPage() {
  const { firestore, user } = useFirebase();
  const [isJoined, setIsJoined] = React.useState(false);
  const [isMicOn, setIsMicOn] = React.useState(true);
  const [isCamOn, setIsCamOn] = React.useState(true);
  const [isLocalScreenSharing, setIsLocalScreenSharing] = React.useState(false);
  const [hasCameraPermission, setHasCameraPermission] = React.useState(false);
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(null);
  
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const screenVideoRef = React.useRef<HTMLVideoElement>(null);
  const [screenStream, setScreenStream] = React.useState<MediaStream | null>(null);

  // User Context
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userData } = useDoc(userDocRef);
  const isTeacher = userData?.role === 'teacher';

  // Active Session Detail (to watch for screen sharing status)
  const currentSessionRef = useMemoFirebase(() => {
    if (!firestore || !activeSessionId) return null;
    return doc(firestore, 'liveSessions', activeSessionId);
  }, [firestore, activeSessionId]);
  const { data: sessionData } = useDoc(currentSessionRef);

  // Available Sessions Stream
  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'liveSessions'), where('status', '==', 'active'));
  }, [firestore]);
  const { data: activeSessions, isLoading: sessionsLoading } = useCollection(sessionsQuery);

  // Camera Management
  React.useEffect(() => {
    let stream: MediaStream | null = null;

    if (isJoined && isCamOn && isTeacher) {
      const getCameraPermission = async () => {
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Media APIs not supported.");
          }

          stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 1280, height: 720 }, 
            audio: true 
          });
          
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error: any) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Media Access Denied',
            description: 'Could not start video. Please ensure camera permissions are active.',
          });
        }
      };
      getCameraPermission();
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isJoined, isCamOn, isTeacher]);

  // Screen Share Management Effect
  React.useEffect(() => {
    if (isLocalScreenSharing && screenStream && screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [isLocalScreenSharing, screenStream]);

  const toggleMic = () => setIsMicOn(!isMicOn);
  const toggleCam = () => setIsCamOn(!isCamOn);

  const toggleScreenShare = async () => {
    if (!isTeacher || !activeSessionId || !firestore) return;

    if (isLocalScreenSharing) {
      if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
      }
      setScreenStream(null);
      setIsLocalScreenSharing(false);
      updateDocumentNonBlocking(doc(firestore, 'liveSessions', activeSessionId), {
        isSharingScreen: false
      });
      toast({ title: "Sharing Ended", description: "Screen broadcast has been stopped." });
    } else {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          throw new Error("Screen sharing not supported in this browser.");
        }

        const stream = await navigator.mediaDevices.getDisplayMedia({ 
          video: { cursor: "always" } as any,
          audio: false 
        });
        
        setScreenStream(stream);
        setIsLocalScreenSharing(true);
        updateDocumentNonBlocking(doc(firestore, 'liveSessions', activeSessionId), {
          isSharingScreen: true
        });

        stream.getVideoTracks()[0].onended = () => {
          setIsLocalScreenSharing(false);
          setScreenStream(null);
          updateDocumentNonBlocking(doc(firestore, 'liveSessions', activeSessionId), {
            isSharingScreen: false
          });
        };

        toast({ title: "Screen Sharing Active", description: "Students can now see your screen." });
      } catch (error: any) {
        console.error("Error capturing screen:", error);
        setIsLocalScreenSharing(false);
        toast({
          variant: "destructive",
          title: "Sharing Unavailable",
          description: error.message || "Could not capture screen."
        });
      }
    }
  };

  const handleStartClass = () => {
    if (!firestore || !user) return;
    
    const payload = {
      teacherId: user.uid,
      teacherName: `${userData?.firstName} ${userData?.lastName}`,
      subject: "Professional Instruction",
      status: 'active',
      isSharingScreen: false,
      createdAt: serverTimestamp(),
    };

    addDocumentNonBlocking(collection(firestore, 'liveSessions'), payload)
      .then((docRef) => {
        setActiveSessionId(docRef.id);
        setIsJoined(true);
        toast({ title: "Class Session Live", description: "Learners can now join your virtual room." });
      });
  };

  const handleJoinClass = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setIsJoined(true);
    toast({ title: "Connected to Room", description: "Viewing teacher's live broadcast." });
  };

  const handleEndCall = () => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
    }
    if (isTeacher && activeSessionId && firestore) {
      deleteDocumentNonBlocking(doc(firestore, 'liveSessions', activeSessionId));
    }
    setIsJoined(false);
    setActiveSessionId(null);
    setIsLocalScreenSharing(false);
    setScreenStream(null);
    toast({ title: "Session Closed", description: "You have left the classroom." });
  };

  if (!isJoined) {
    return (
      <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
        <OfficialHeader />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
              <Layout className="h-8 w-8" /> Live Digital Classroom
            </h1>
            <p className="text-muted-foreground">Join active sessions for synchronous competence-based instruction.</p>
          </div>
          {isTeacher && (
            <Button onClick={handleStartClass} className="bg-primary hover:bg-primary/90 h-12 px-8 text-lg font-bold">
              <Video className="h-5 w-5 mr-2" /> Start New Class
            </Button>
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
                      Live Room
                    </Badge>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <CardTitle className="text-xl font-headline mt-2">{session.teacherName}</CardTitle>
                  <CardDescription className="uppercase text-[10px] font-black tracking-widest text-primary">
                    {session.subject}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <Button className="w-full bg-accent hover:bg-accent/90 font-bold group-hover:gap-3 transition-all" onClick={() => handleJoinClass(session.id)}>
                    Join Class Room <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-32 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-white/50 text-center space-y-4">
              <div className="p-6 rounded-full bg-muted/20">
                <VideoOff className="h-12 w-12 text-muted-foreground opacity-30" />
              </div>
              <h3 className="text-xl font-headline font-bold text-muted-foreground">No Classes Active</h3>
              <p className="text-sm text-muted-foreground/60 max-w-xs">Educators must start a session before learners can join.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Dual view logic
  const showScreenSlot = isLocalScreenSharing || sessionData?.isSharingScreen;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <Tv className="h-8 w-8" /> {isTeacher ? "Broadcasting Session" : "Participating in Live Class"}
          </h1>
          <p className="text-muted-foreground">
            {isTeacher ? "Your camera and screen are being transmitted to learners." : `Currently viewing ${sessionData?.teacherName || 'Instructor'}'s feed.`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-red-500 text-white animate-pulse px-4 py-1">
            <Radio className="h-3 w-3 mr-2" /> {isTeacher ? "LIVE BROADCAST" : "SECURE FEED ACTIVE"}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-9 space-y-6">
          
          <div className={`grid gap-6 ${showScreenSlot ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
            {/* Main Video Card */}
            <Card className="bg-neutral-900 border-none shadow-2xl overflow-hidden aspect-video relative group">
              {isTeacher ? (
                <>
                  <video 
                    ref={videoRef} 
                    className={`w-full h-full object-cover rounded-xl ${!isCamOn ? 'hidden' : ''}`} 
                    autoPlay 
                    muted 
                  />
                  {!isCamOn && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white space-y-4">
                      <div className="h-24 w-24 rounded-full bg-neutral-800 flex items-center justify-center">
                        <VideoOff className="h-10 w-10 opacity-50" />
                      </div>
                      <p className="font-bold opacity-50 uppercase text-xs tracking-widest">Camera Disabled</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="absolute inset-0 bg-neutral-950 flex flex-col items-center justify-center text-white p-12 overflow-hidden">
                  <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--primary)_0%,_transparent_70%)]" />
                  </div>
                  <div className="h-32 w-32 rounded-full bg-primary/20 border-4 border-primary/40 flex items-center justify-center overflow-hidden relative z-10">
                    <img 
                      src={`https://picsum.photos/seed/${sessionData?.teacherId}/200/200`} 
                      alt="Teacher" 
                      className="object-cover w-full h-full opacity-60" 
                    />
                  </div>
                  <div className="text-center mt-6 z-10">
                    <p className="font-black uppercase text-lg tracking-[0.2em] text-primary">{sessionData?.teacherName}</p>
                    <div className="flex items-center justify-center gap-2 mt-2">
                      <span className="h-2 w-2 bg-red-500 rounded-full animate-pulse" />
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Instructor Transmission Live</p>
                    </div>
                  </div>
                </div>
              )}

              {/* In-Call Controls Overlay */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/40 backdrop-blur-xl p-4 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                {isTeacher && (
                  <>
                    <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isMicOn ? 'bg-white/10 text-white' : 'bg-red-500 text-white hover:bg-red-600'}`} onClick={toggleMic}>
                      {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isCamOn ? 'bg-white/10 text-white' : 'bg-red-500 text-white hover:bg-red-600'}`} onClick={toggleCam}>
                      {isCamOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isLocalScreenSharing ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-white/10 text-white'}`} onClick={toggleScreenShare}>
                      <Monitor className="h-5 w-5" />
                    </Button>
                    <div className="w-px h-8 bg-white/10 mx-2" />
                  </>
                )}
                <Button variant="destructive" size="icon" className="rounded-full h-12 w-12 shadow-xl" onClick={handleEndCall}>
                  <PhoneOff className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="absolute top-4 left-4">
                <Badge variant="outline" className="bg-black/20 text-white border-white/20 backdrop-blur-md uppercase font-black text-[9px]">
                  {isTeacher ? "Broadcasting" : "Teacher View Active"}
                </Badge>
              </div>
            </Card>

            {/* Screen Share Card */}
            {showScreenSlot && (
              <Card className="bg-neutral-950 border-none shadow-2xl overflow-hidden aspect-video relative animate-in fade-in zoom-in-95 duration-300">
                {isTeacher ? (
                  <video 
                    ref={screenVideoRef} 
                    className="w-full h-full object-contain" 
                    autoPlay 
                    muted 
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-neutral-950 p-12 overflow-hidden">
                    <div className="absolute top-0 right-0 p-4">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 bg-emerald-500 rounded-full animate-ping" />
                        <span className="text-[10px] font-black uppercase text-emerald-500 tracking-widest">Receiving Desktop Stream</span>
                      </div>
                    </div>
                    <Monitor className="h-20 w-20 text-emerald-500/40 mb-6" />
                    <h3 className="text-xl font-headline font-black uppercase tracking-[0.3em] text-emerald-500">Instructional Content</h3>
                    <p className="text-xs text-white/30 mt-4 text-center max-w-sm leading-relaxed font-medium">
                      The educator is sharing teaching materials. Ensure your portal connection is stable for real-time synchronization.
                    </p>
                    <div className="mt-8 flex gap-2">
                      <Badge variant="outline" className="border-emerald-500/20 text-emerald-500/60 font-black text-[8px] uppercase">
                        3-6-6-3 Protocol
                      </Badge>
                      <Badge variant="outline" className="border-emerald-500/20 text-emerald-500/60 font-black text-[8px] uppercase">
                        Encrypted
                      </Badge>
                    </div>
                  </div>
                )}
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <Badge className="bg-emerald-500 text-white border-none font-black text-[10px] uppercase">
                    Instructional Screen
                  </Badge>
                  {isTeacher && (
                    <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full bg-black/40 text-white hover:bg-red-500" onClick={toggleScreenShare}>
                      <XCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Users className="h-4 w-4" /> Class Attendance</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-black">Synchronizing...</p></CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Circle className="h-4 w-4 text-red-500 fill-red-500" /> Latency</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-black">Low (Local)</p></CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Session Security</CardTitle></CardHeader>
              <CardContent><Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 font-bold uppercase text-[10px]">Verified Portal</Badge></CardContent>
            </Card>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <Card className="h-full flex flex-col border-none shadow-lg bg-white">
            <CardHeader className="border-b bg-muted/30">
              <CardTitle className="text-sm font-black uppercase flex items-center justify-between">
                <span className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-primary" /> Session Chat</span>
                <MoreVertical className="h-4 w-4 text-muted-foreground cursor-pointer" />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-4 overflow-y-auto min-h-[400px] flex flex-col justify-center text-center space-y-4 opacity-40">
              <MessageSquare className="h-12 w-12 mx-auto text-primary" />
              <p className="text-xs font-medium">Chat messaging is enabled for students to ask questions during the live session.</p>
            </CardContent>
            <div className="p-4 border-t bg-muted/10">
              <div className="flex gap-2">
                <input placeholder="Ask instructor..." className="flex-1 bg-white border rounded-md px-3 text-xs focus:outline-none" />
                <Button size="sm" className="bg-primary h-8 px-4">Send</Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
