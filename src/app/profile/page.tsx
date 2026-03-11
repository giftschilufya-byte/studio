'use client';

import * as React from 'react';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { OfficialHeader } from '@/components/official-header';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  User, 
  ShieldCheck, 
  BookOpen, 
  Calendar, 
  School, 
  Mail, 
  Clock,
  Loader2,
  Tag
} from 'lucide-react';

export default function ProfilePage() {
  const { user, firestore, isUserLoading } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const teacherProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'teacherProfiles', user.uid);
  }, [firestore, user]);

  const adminProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'adminProfiles', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);
  const { data: teacherData } = useDoc(teacherProfileRef);
  const { data: adminData } = useDoc(adminProfileRef);

  if (isUserLoading || profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isTeacher = userData?.role === 'teacher';

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row gap-8">
        {/* Left Column: Basic Info */}
        <div className="w-full md:w-1/3 space-y-6">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <div className={`h-24 ${isTeacher ? 'bg-primary' : 'bg-accent'}`} />
            <div className="px-6 pb-6 -mt-12 text-center">
              <div className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-white border-4 border-white shadow-xl mb-4">
                <User className={`h-12 w-12 ${isTeacher ? 'text-primary' : 'text-accent'}`} />
              </div>
              <h2 className="text-2xl font-headline font-bold">
                {userData?.firstName} {userData?.lastName}
              </h2>
              <p className="text-muted-foreground text-sm flex items-center justify-center gap-1 mt-1">
                <Mail className="h-3 w-3" /> {userData?.email}
              </p>
              <div className="mt-4">
                <Badge variant={isTeacher ? 'secondary' : 'default'} className="capitalize px-4 py-1">
                  {isTeacher ? 'Certified Teacher' : 'System Administrator'}
                </Badge>
              </div>
            </div>
          </Card>

          <Card className="border-none shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Account Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4" /> Joined</span>
                <span className="font-bold">
                  {userData?.createdAt?.toDate ? userData.createdAt.toDate().toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2"><Tag className="h-4 w-4" /> Role</span>
                <Badge className={userData?.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                  {userData?.isActive ? 'Active Access' : 'Restricted'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Profile Specifics */}
        <div className="flex-1 space-y-6">
          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {isTeacher ? <BookOpen className="h-6 w-6 text-primary" /> : <ShieldCheck className="h-6 w-6 text-accent" />}
                {isTeacher ? 'Teaching Portfolio' : 'Administrative Profile'}
              </CardTitle>
              <CardDescription>
                Detailed professional context for the Zambian 3-6-6-3 system.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              {isTeacher ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                        <School className="h-3 w-3" /> Station
                      </p>
                      <p className="text-lg font-bold">{teacherData?.schoolName || 'Not Specified'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                        <Calendar className="h-3 w-3" /> Onboarded
                      </p>
                      <p className="text-lg font-bold">
                        {teacherData?.onboardedAt?.toDate ? teacherData.onboardedAt.toDate().toLocaleDateString() : 'Pending'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-bold text-muted-foreground uppercase">Assigned Grade Levels</p>
                    <div className="flex flex-wrap gap-2">
                      {teacherData?.gradeLevelsTaught?.map((level: string) => (
                        <Badge key={level} variant="outline" className="border-primary/20 text-primary font-bold">
                          {level}
                        </Badge>
                      )) || <span className="text-sm italic">No levels assigned</span>}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-bold text-muted-foreground uppercase">Subject Qualifications</p>
                    <div className="flex flex-wrap gap-2">
                      {teacherData?.subjectsTaught?.map((subject: string) => (
                        <Badge key={subject} className="bg-primary/10 text-primary border-none">
                          {subject}
                        </Badge>
                      )) || <span className="text-sm italic">No subjects listed</span>}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                        <ShieldCheck className="h-3 w-3" /> Admin Level
                      </p>
                      <p className="text-lg font-bold capitalize">{adminData?.adminLevel || 'Support'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                        <Clock className="h-3 w-3" /> Last Active
                      </p>
                      <p className="text-lg font-bold">
                        {adminData?.lastActivityAt?.toDate ? adminData.lastActivityAt.toDate().toLocaleDateString() : 'Unknown'}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-accent/5 rounded-xl border border-accent/10 space-y-2">
                    <h4 className="text-sm font-bold text-accent uppercase tracking-wider">Access Scope</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      As a <span className="font-bold text-accent">{adminData?.adminLevel}</span>, you have permissions to manage system-wide settings, audit user activities, and oversee content quality across all 3-6-6-3 modules.
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
