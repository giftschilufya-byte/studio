
'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  AlertCircle
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function LiveClassroomPage() {
  const [isJoined, setIsJoined] = React.useState(false);
  const [isMicOn, setIsMicOn] = React.useState(true);
  const [isCamOn, setIsCamOn] = React.useState(true);
  const [isScreenSharing, setIsScreenSharing] = React.useState(false);
  const [hasCameraPermission, setHasCameraPermission] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (isJoined && isCamOn) {
      const getCameraPermission = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable permissions to use the live classroom.',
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

  const toggleMic = () => setIsMicOn(!isMicOn);
  const toggleCam = () => setIsCamOn(!isCamOn);
  const toggleScreenShare = () => {
    setIsScreenSharing(!isScreenSharing);
    if (!isScreenSharing) {
      toast({ title: "Screen Sharing Requested", description: "System is preparing to share your teaching desktop." });
    }
  };

  const handleEndCall = () => {
    setIsJoined(false);
    toast({ title: "Class Session Ended", description: "Virtual session has been closed successfully." });
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <Layout className="h-8 w-8" /> Live Digital Classroom
          </h1>
          <p className="text-muted-foreground">Professional synchronous instruction module.</p>
        </div>
        {!isJoined ? (
          <Button onClick={() => setIsJoined(true)} className="bg-primary hover:bg-primary/90 h-12 px-8 text-lg font-bold">
            <Video className="h-5 w-5 mr-2" /> Start Live Class
          </Button>
        ) : (
          <Badge className="bg-red-500 text-white animate-pulse px-4 py-1">
            <Circle className="h-2 w-2 fill-white mr-2" /> LIVE SESSION ACTIVE
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-9 space-y-6">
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
                <p className="font-bold opacity-50">Camera is turned off</p>
              </div>
            )}
            {!hasCameraPermission && isJoined && isCamOn && (
              <div className="absolute inset-0 p-12 flex items-center justify-center">
                <Alert variant="destructive" className="max-w-md bg-red-950 border-red-900 text-red-200">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Camera Access Required</AlertTitle>
                  <AlertDescription>
                    Please allow browser camera permissions to enable video broadcasting.
                  </AlertDescription>
                </Alert>
              </div>
            )}
            {!isJoined && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white space-y-4">
                <Video className="h-16 w-16 opacity-20" />
                <p className="text-sm opacity-40 font-black uppercase tracking-widest">Awaiting Session Start</p>
              </div>
            )}

            {/* In-Call Controls Overlay */}
            {isJoined && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/40 backdrop-blur-xl p-4 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isMicOn ? 'bg-white/10 text-white' : 'bg-red-500 text-white hover:bg-red-600'}`} onClick={toggleMic}>
                  {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </Button>
                <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isCamOn ? 'bg-white/10 text-white' : 'bg-red-500 text-white hover:bg-red-600'}`} onClick={toggleCam}>
                  {isCamOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                </Button>
                <Button variant="ghost" size="icon" className={`rounded-full h-12 w-12 ${isScreenSharing ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white'}`} onClick={toggleScreenShare}>
                  <Monitor className="h-5 w-5" />
                </Button>
                <div className="w-px h-8 bg-white/10 mx-2" />
                <Button variant="destructive" size="icon" className="rounded-full h-12 w-12 shadow-xl" onClick={handleEndCall}>
                  <PhoneOff className="h-5 w-5" />
                </Button>
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Users className="h-4 w-4" /> Participants</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-black">{isJoined ? '1 Active' : '0 Active'}</p></CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Circle className="h-4 w-4 text-red-500 fill-red-500" /> Session Time</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-black">{isJoined ? '00:12:45' : '00:00:00'}</p></CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2"><Settings className="h-4 w-4" /> Signal Strength</CardTitle></CardHeader>
              <CardContent><Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 font-bold uppercase text-[10px]">Optimal</Badge></CardContent>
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
              <p className="text-xs font-medium">Messages from your learners will appear here in real-time during the session.</p>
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
