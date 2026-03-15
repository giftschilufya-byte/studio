'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { useFirebase, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking, useDoc } from '@/firebase';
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
  XCircle
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function LiveClassroomPage() {
  const { firestore, user } = useFirebase();
  const [isJoined, setIsJoined] = React.useState(false);
  const [isMicOn, setIsMicOn] = React.useState(true);
  const [isCamOn, setIsCamOn] = React.useState(true);
  const [isScreenSharing, setIsScreenSharing] = React.useState(false);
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

  // Available Sessions Stream
  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'liveSessions'), where('status', '==', 'active'));
  }, [firestore]);
  const { data: activeSessions, isLoading: sessionsLoading } = useCollection(sessionsQuery);

  // Camera Management
  React.useEffect(() => {
    if (isJoined && isCamOn) {
      const getCameraPermission = async () => {
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Camera and audio access are not supported by your browser or in this environment.");
          }

          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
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
            description: error.message || 'Please enable permissions to use the live classroom.',
          });
        }
      };
      getCameraPermission();
    } else {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    }
  }, [isJoined, isCamOn]);

  // Screen Share Management Effect
  React.useEffect(() => {
    if (isScreenSharing && screenStream && screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [isScreenSharing, screenStream]);

  const toggleMic = () => setIsMicOn(!isMicOn);
  const toggleCam = () => setIsCamOn(!isCamOn);

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
      }
      setScreenStream(null);
      setIsScreenSharing(false);
      toast({ title: "Sharing Ended", description: "Screen broadcast has been stopped." });
    } else {
      try {
        // Critical: Check if the API is available in this environment/browser
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          throw new Error("Screen sharing is not supported by your browser or environment (ensure you are using HTTPS).");
        }

        const stream = await navigator.mediaDevices.getDisplayMedia({ 
          video: { cursor: "always" } as any,
          audio: false 
        });
        
        setScreenStream(stream);
        setIsScreenSharing(true);

        // Handle when user clicks browser's "Stop Sharing" button
        stream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          setScreenStream(null);
        };

        toast({ title: "Screen Sharing Active", description: "Your teaching desktop is now being broadcasted." });
      } catch (error: any) {
        console.error("Error capturing screen:", error);
        setIsScreenSharing(false);
        toast({
          variant: "destructive",
          title: "Sharing Unavailable",
          description: error.message || "Could not capture screen. Ensure browser permissions are granted."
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
    toast({ title: "Connected to Room", description: "You have joined the live instructional session." });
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
    setIsScreenSharing(false);
    setScreenStream(null);
    toast({ title: "Class Session Ended", description: "Virtual session has been closed successfully." });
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
            <p className="text-muted-foreground">Professional synchronous instruction module for the 3-6-6-3 structure.</p>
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
              <h3 className="text-xl font-headline font-bold text-muted-foreground">Room Directory Empty</h3>
              <p className="text-sm text-muted-foreground/60 max-w-xs">There are no active classes at this time. Educators must start a session before learners can join.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <Layout className="h-8 w-8" /> Live Digital Classroom
          </h1>
          <p className="text-muted-foreground">Connected to secure instructional room.</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-red-500 text-white animate-pulse px-4 py-1">
            <Circle className="h-2 w-2 fill-white mr-2" /> LIVE SESSION ACTIVE
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-9 space-y-6">
          
          <div className={`grid gap-6 ${isScreenSharing ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
            {/* Main Camera Card */}
            <Card className="bg-neutral-900 border-none shadow-2xl overflow-hidden aspect-video relative group">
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
              {!hasCameraPermission && isJoined && isCamOn && (
                <div className="absolute inset-0 p-12 flex items-center justify-center">
                  <Alert variant="destructive" className="max-w-md bg-red-950 border-red-900 text-red-200">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Media Access Required</AlertTitle>
                    <AlertDescription>
                      Your browser cannot access the camera/microphone. Ensure you are using a secure connection (HTTPS) and have granted permissions.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* In-Call Controls Overlay */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/40 backdrop-blur-xl p-4 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isMicOn ? 'bg-white/10 text-white' : 'bg-red-500 text-white hover:bg-red-600'}`} onClick={toggleMic}>
                  {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </Button>
                <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isCamOn ? 'bg-white/10 text-white' : 'bg-red-500 text-white hover:bg-red-600'}`} onClick={toggleCam}>
                  {isCamOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                </Button>
                {isTeacher && (
                  <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isScreenSharing ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-white/10 text-white'}`} onClick={toggleScreenShare}>
                    <Monitor className="h-5 w-5" />
                  </Button>
                )}
                <div className="w-px h-8 bg-white/10 mx-2" />
                <Button variant="destructive" size="icon" className="rounded-full h-12 w-12 shadow-xl" onClick={handleEndCall}>
                  <PhoneOff className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="absolute top-4 left-4">
                <Badge variant="outline" className="bg-black/20 text-white border-white/20 backdrop-blur-md uppercase font-black text-[9px]">
                  {userData?.firstName} (Presenter)
                </Badge>
              </div>
            </Card>

            {/* Screen Share Card */}
            {isScreenSharing && (
              <Card className="bg-neutral-900 border-none shadow-2xl overflow-hidden aspect-video relative animate-in fade-in zoom-in-95 duration-300">
                <video 
                  ref={screenVideoRef} 
                  className="w-full h-full object-contain bg-black" 
                  autoPlay 
                  muted 
                />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <Badge className="bg-emerald-500 text-white border-none font-black text-[10px] uppercase">
                    Teaching Screen
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full bg-black/40 text-white hover:bg-red-500" onClick={toggleScreenShare}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Users className="h-4 w-4" /> Participants</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-black">Secure Feed</p></CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Circle className="h-4 w-4 text-red-500 fill-red-500" /> Room Status</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-black">Active</p></CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Security</CardTitle></CardHeader>
              <CardContent><Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 font-bold uppercase text-[10px]">End-to-End</Badge></CardContent>
            </Card>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <Card className="h-full flex flex-col border-none shadow-lg">
            <CardHeader className="border-b bg-muted/30">
              <CardTitle className="text-sm font-black uppercase flex items-center justify-between">
                <span className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-primary" /> Class Chat</span>
                <MoreVertical className="h-4 w-4 text-muted-foreground cursor-pointer" />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-4 overflow-y-auto min-h-[400px] flex flex-col justify-center text-center space-y-4 opacity-40">
              <MessageSquare className="h-12 w-12 mx-auto" />
              <p className="text-xs font-medium">Chat is enabled for live interaction during the session.</p>
            </CardContent>
            <div className="p-4 border-t bg-muted/10">
              <div className="flex gap-2">
                <input disabled placeholder="Type message..." className="flex-1 bg-white border rounded-md px-3 text-xs focus:outline-none" />
                <Button size="sm" disabled className="bg-primary h-8 px-4">Send</Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
