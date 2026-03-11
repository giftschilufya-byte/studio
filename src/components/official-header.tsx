
"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useFirebase, useDoc, useMemoFirebase } from "@/firebase"
import { signOut } from "firebase/auth"
import { doc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { LogIn, LogOut, Loader2 } from "lucide-react"

export function OfficialHeader() {
  const { auth, user, firestore } = useFirebase()
  const router = useRouter()

  // Fetch Teacher Profile for school name persistence
  const teacherProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'teacherProfiles', user.uid);
  }, [firestore, user]);

  const { data: teacherData, isLoading: isProfileLoading } = useDoc(teacherProfileRef);

  // Fetch User Role for header variations
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userData } = useDoc(userDocRef);

  const [schoolName, setSchoolName] = React.useState("TYPE SCHOOL NAME")
  const [schoolAddress, setSchoolAddress] = React.useState("TYPE SCHOOL ADDRESS")

  // Sync state with Firestore data once loaded
  React.useEffect(() => {
    if (teacherData?.schoolName) {
      setSchoolName(teacherData.schoolName);
    } else if (userData?.role === 'admin') {
      setSchoolName("EDUGEN SYSTEM ADMINISTRATION");
      setSchoolAddress("MINISTRY OF EDUCATION HQ, LUSAKA");
    }
  }, [teacherData, userData]);

  const handleAuthAction = async () => {
    if (user) {
      await signOut(auth)
      router.push('/login')
    } else {
      router.push('/login')
    }
  }

  return (
    <div className="relative flex flex-col items-center justify-center text-center space-y-4 mb-10 border-b pb-10 w-full animate-in fade-in slide-in-from-top-4 duration-700">
      {/* Top Left Auth Section */}
      <div className="absolute top-0 left-0">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleAuthAction}
          className="text-muted-foreground hover:text-primary transition-colors h-7 text-[10px] uppercase font-bold"
        >
          {user ? (
            <>
              <LogOut className="h-3 w-3 mr-1.5" />
              Sign Out
            </>
          ) : (
            <>
              <LogIn className="h-3 w-3 mr-1.5" />
              Sign In
            </>
          )}
        </Button>
      </div>

      {/* Top Right Credits Section */}
      <div className="absolute top-0 right-0 text-right">
        <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">Developer Gift Suzyo Chilufya</p>
        <p className="text-[10px] font-black text-accent uppercase tracking-[0.2em]">Teachers Assistant</p>
      </div>

      {/* MINISTRY OF EDUCATION */}
      <div className="space-y-1 pt-12 md:pt-6">
        <h2 className="text-xs font-bold text-primary uppercase tracking-[0.4em] mb-1">Republic of Zambia</h2>
        <h1 className="text-3xl font-headline font-black uppercase tracking-tight text-foreground border-y-2 border-primary/10 py-2 px-6">
          Ministry of Education
        </h1>
      </div>

      {/* SCHOOL NAME & ADDRESS */}
      <div className="space-y-2 w-full max-w-4xl">
        <div className="relative group">
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            disabled={!!teacherData?.schoolName || userData?.role === 'admin'}
            placeholder="TYPE SCHOOL NAME"
            className="w-full text-center text-4xl font-headline font-black text-primary bg-transparent border-none focus:outline-none focus:ring-0 uppercase placeholder:opacity-20 transition-all hover:bg-primary/5 rounded-lg py-2 disabled:cursor-default"
          />
          {!teacherData?.schoolName && userData?.role !== 'admin' && (
            <div className="absolute inset-0 border-2 border-dashed border-transparent group-hover:border-primary/20 pointer-events-none rounded-lg" />
          )}
        </div>
        
        <div className="relative group">
          <input
            type="text"
            value={schoolAddress}
            onChange={(e) => setSchoolAddress(e.target.value)}
            disabled={userData?.role === 'admin'}
            placeholder="TYPE SCHOOL ADDRESS"
            className="w-full text-center text-base font-semibold text-muted-foreground bg-transparent border-none focus:outline-none focus:ring-0 placeholder:opacity-20 transition-all hover:bg-muted/50 rounded-lg py-1 disabled:cursor-default"
          />
          {userData?.role !== 'admin' && (
            <div className="absolute inset-0 border border-dashed border-transparent group-hover:border-muted-foreground/20 pointer-events-none rounded-lg" />
          )}
        </div>
      </div>
    </div>
  )
}
