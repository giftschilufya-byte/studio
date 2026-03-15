
"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useFirebase, useDoc, useMemoFirebase } from "@/firebase"
import { signOut } from "firebase/auth"
import { doc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { LogOut, LogIn, ShieldCheck, Share2 } from "lucide-react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "@/hooks/use-toast"
import Image from "next/image"
import placeholderImages from "@/app/lib/placeholder-images.json"

export function OfficialHeader() {
  const { auth, user, firestore } = useFirebase()
  const router = useRouter()

  // 1. First fetch the core user document to determine role and status
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  
  const { data: userData } = useDoc(userDocRef);

  // 2. Only fetch the teacher profile if we know the user is a teacher
  const teacherProfileRef = useMemoFirebase(() => {
    if (!firestore || !user || userData?.role !== 'teacher') return null;
    return doc(firestore, 'teacherProfiles', user.uid);
  }, [firestore, user, userData?.role]);

  const { data: teacherData } = useDoc(teacherProfileRef);

  const [schoolName, setSchoolName] = React.useState("TYPE SCHOOL NAME")
  const [schoolAddress, setSchoolAddress] = React.useState("TYPE SCHOOL ADDRESS")
  const [academicYear, setAcademicYear] = React.useState<number | null>(null)

  const moeLogo = placeholderImages.placeholderImages.find(img => img.id === 'zambia-moe-logo');

  React.useEffect(() => {
    setAcademicYear(new Date().getFullYear())
  }, [])

  React.useEffect(() => {
    if (userData?.role === 'admin') {
      setSchoolName("ZAM-LEARN SYSTEM ADMINISTRATION");
      setSchoolAddress("MINISTRY OF EDUCATION HQ, LUSAKA");
    } else if (teacherData?.schoolName) {
      setSchoolName(teacherData.schoolName);
    }
  }, [teacherData, userData]);

  const handleAuthAction = async () => {
    if (user) {
      await signOut(auth)
      router.push('/login')
    } else {
      router.push('/login')
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: 'ZAM-LEARN - AI Workspace for Educators',
      text: 'Join the ZAM-LEARN professional portal for the Zambian 3-6-6-3 education system.',
      url: window.location.origin,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.origin);
        toast({
          title: "Link Copied",
          description: "Portal URL has been copied to your clipboard.",
        });
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center text-center space-y-6 mb-12 border-b-4 border-double border-primary/20 pb-12 w-full animate-in fade-in slide-in-from-top-4 duration-700">
      {/* Top Utility Bar - Hidden on print */}
      <div className="w-full flex justify-between items-center px-2 py-1 mb-4 border-b border-muted print:hidden">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="h-8 w-8 text-muted-foreground hover:text-primary transition-colors" />
          <div className="h-4 w-px bg-muted mx-1" />
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleShare}
            className="text-muted-foreground hover:text-primary transition-colors h-8 text-[10px] uppercase font-black tracking-widest gap-2"
          >
            <Share2 className="h-3 w-3" /> Share Portal
          </Button>
          <div className="h-4 w-px bg-muted mx-1" />
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleAuthAction}
            className="text-muted-foreground hover:text-primary transition-colors h-8 text-[10px] uppercase font-black tracking-widest"
          >
            {user ? (
              <><LogOut className="h-3 w-3 mr-2" /> Sign Out</>
            ) : (
              <><LogIn className="h-3 w-3 mr-2" /> Sign In</>
            )}
          </Button>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] hidden md:block">Developer Gift Suzyo Chilufya</p>
          <div className="h-4 w-px bg-muted hidden md:block" />
          <p className="text-[10px] font-black text-accent uppercase tracking-[0.2em]">Academic Workspace</p>
        </div>
      </div>

      {/* Main Official Content */}
      <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 w-full justify-center">
        <div className="flex flex-col items-center md:items-start space-y-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
              {moeLogo && (
                <Image 
                  src={moeLogo.imageUrl} 
                  alt={moeLogo.description} 
                  width={80} 
                  height={80} 
                  className="grayscale brightness-50 contrast-125"
                  data-ai-hint={moeLogo.imageHint}
                />
              )}
              <div className="space-y-1 md:text-left">
                <h2 className="text-sm font-black text-primary uppercase tracking-[0.5em] opacity-90">Republic of Zambia</h2>
                <h1 className="text-4xl md:text-5xl font-headline font-black uppercase tracking-tighter text-foreground">
                  Ministry of Education
                </h1>
              </div>
          </div>
          
          <div className="space-y-1 w-full flex flex-col items-center md:items-start">
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              disabled={!!teacherData?.schoolName || userData?.role === 'admin'}
              className="w-full md:text-left text-center text-3xl font-headline font-black text-primary bg-transparent border-none focus:outline-none focus:ring-0 uppercase placeholder:opacity-10 transition-all hover:bg-primary/5 rounded-lg py-1 disabled:cursor-default"
              placeholder="SCHOOL NAME"
            />
            <input
              type="text"
              value={schoolAddress}
              onChange={(e) => setSchoolAddress(e.target.value)}
              disabled={userData?.role === 'admin'}
              className="w-full md:text-left text-center text-sm font-bold text-muted-foreground bg-transparent border-none focus:outline-none focus:ring-0 placeholder:opacity-10 transition-all hover:bg-muted/50 rounded-lg py-1 disabled:cursor-default"
              placeholder="STATION ADDRESS"
            />
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end gap-2 pl-12 border-l border-muted print:flex">
          <div className="flex items-center gap-2 bg-primary/5 px-4 py-2 rounded-full border border-primary/10 print:bg-transparent print:border-none">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <span className="text-xs font-black uppercase tracking-widest text-primary">Certified Portal</span>
          </div>
          <div className="text-[10px] font-black text-muted-foreground uppercase tracking-tighter">
            System Identity Verified
          </div>
          <div className="mt-2 text-[9px] font-bold text-accent uppercase tracking-widest bg-accent/10 px-3 py-1 rounded-md print:bg-transparent">
            Academic Year {academicYear || '...'}
          </div>
        </div>
      </div>
    </div>
  )
}
