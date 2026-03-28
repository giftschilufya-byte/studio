'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Zap, 
  ArrowRight, 
  Activity,
  Award,
  GraduationCap,
  Sparkles,
  Video,
  MessageSquare,
  Coins,
  Loader2,
  ShieldCheck,
  ClipboardList,
  StickyNote,
  Users,
  CreditCard,
  Search,
  School
} from "lucide-react";
import Link from "next/link";
import { OfficialHeader } from "@/components/official-header";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useFirebase, useDoc, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection, query, where } from "firebase/firestore";
import { BuyCoinsDialog } from "@/components/buy-coins-dialog";

export default function DashboardPage() {
  const { user, firestore, isUserLoading } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);

  // Real-time collections for progress tracking
  const plansQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'lessonPlans'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const schemesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const notesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'studyNotes'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const logsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'activityLogs'), where('userId', '==', user.uid));
  }, [firestore, user]);

  const { data: plans } = useCollection(plansQuery);
  const { data: schemes } = useCollection(schemesQuery);
  const { data: notes } = useCollection(notesQuery);
  const { data: logs } = useCollection(logsQuery);

  // Progress Calculation
  const progressStats = React.useMemo(() => {
    const plansCount = plans?.length || 0;
    const schemesCount = schemes?.length || 0;
    const notesCount = notes?.length || 0;
    const logsCount = logs?.length || 0;

    const targets = { plans: 12, schemes: 1, notes: 12, logs: 20 };
    
    const readiness = Math.min(100, Math.round(
      ((plansCount / targets.plans) * 40) + 
      ((schemesCount / targets.schemes) * 30) + 
      ((notesCount / targets.notes) * 20) +
      ((logsCount / targets.logs) * 10)
    ));

    return { plansCount, schemesCount, notesCount, logsCount, readiness };
  }, [plans, schemes, notes, logs]);
  
  if (isUserLoading || profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const role = userData?.role || 'user';
  const isAdmin = role === 'admin';
  const isLearner = role === 'learner';
  const isTeacher = role === 'teacher';
  const isUniversity = userData?.institutionType === 'university';
  const displayName = userData?.firstName || "User";

  const coins = isLearner ? (userData?.learningCoins || 0) : (userData?.teachingCoins || 0);
  const coinLabel = isLearner ? "Learning Coins" : "Teaching Coins";

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-10">
      <OfficialHeader />
      
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/10 text-primary border-primary/20 uppercase text-[10px] font-black">
              {isUniversity ? 'Higher Ed ' : ''}{role} Account
            </Badge>
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-accent" /> Professional Workspace
            </span>
          </div>
          <h1 className="text-5xl font-headline font-black text-foreground tracking-tighter">
            Hello {isUniversity ? 'Colleague' : 'Sir/Madam'}, {displayName}
          </h1>
          <p className="text-muted-foreground text-lg italic">
            {isAdmin ? "Overseeing digital academic integrity." : isLearner ? "Ready to expand your academic horizons?" : "Empowering the next generation through digital innovation."}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {!isAdmin && (
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-accent to-orange-600 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
              <div className="relative flex items-center gap-3 bg-white px-6 py-3 rounded-full border border-accent/20 shadow-xl">
                <Coins className="h-6 w-6 text-accent" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-tight">{coinLabel}</span>
                  <span className="font-black text-xl text-accent leading-none">{coins} Coins</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { label: "Account Scope", value: isUniversity ? "Higher Education" : "School System", icon: isUniversity ? GraduationCap : School, color: "text-primary", bg: "bg-primary/5" },
          { label: "System Health", value: "Optimal", icon: Activity, color: "text-accent", bg: "bg-accent/5" },
          { label: "Activity Level", value: isAdmin ? '100%' : `${progressStats.readiness}%`, icon: Award, color: "text-green-600", bg: "bg-green-50" }
        ].map((metric, i) => (
          <Card key={i} className="border-none shadow-xl bg-white edu-card-hover overflow-hidden">
            <CardContent className="p-8 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{metric.label}</p>
                <div className="text-xl font-headline font-black text-foreground capitalize">{metric.value}</div>
              </div>
              <div className={`p-4 rounded-2xl ${metric.bg}`}><metric.icon className={`h-8 w-8 ${metric.color}`} /></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <section className="space-y-6">
          <h2 className="text-3xl font-headline font-black flex items-center gap-3"><Zap className="h-8 w-8 text-primary" /> Active Modules</h2>
          <div className="grid gap-6">
            {isAdmin && [
              { title: "System Control", desc: "Manage users and distribute access coins.", icon: ShieldCheck, href: "/admin", color: "bg-accent/5 text-accent" },
              { title: "Global Analytics", desc: "Monitor system health and activity velocity.", icon: Activity, href: "/admin", color: "bg-primary/5 text-primary" },
              { title: "Distribution Queue", desc: "Review manual payment proofs.", icon: CreditCard, href: "/admin", color: "bg-emerald-50 text-emerald-600" }
            ].map((mod) => (
              <Link key={mod.title} href={mod.href}>
                <Card className="edu-card-hover border-none shadow-lg group">
                  <CardContent className="p-8 flex items-center gap-6">
                    <div className={`p-4 rounded-2xl ${mod.color}`}><mod.icon className="h-8 w-8" /></div>
                    <div className="flex-1"><h3 className="font-black text-2xl tracking-tight">{mod.title}</h3><p className="text-sm font-medium text-muted-foreground">{mod.desc}</p></div>
                    <div className="p-3 bg-muted rounded-full group-hover:bg-primary group-hover:text-white transition-all"><ArrowRight className="h-6 w-6" /></div>
                  </CardContent>
                </Card>
              </Link>
            ))}
            
            {isTeacher && !isUniversity && [
              { title: "Live Classroom", desc: "Broadcast live lessons with video and audio.", icon: Video, href: "/classroom", color: "bg-primary/5 text-primary" },
              { title: "Lesson Requests", desc: "Respond to student learning needs.", icon: MessageSquare, href: "/requests", color: "bg-emerald-50 text-emerald-600" },
              { title: "Scheme Builder", desc: "Plan your term-long curriculum.", icon: BookOpen, href: "/scheme", color: "bg-accent/5 text-accent" }
            ].map((mod) => (
              <Link key={mod.title} href={mod.href}>
                <Card className="edu-card-hover border-none shadow-lg group">
                  <CardContent className="p-8 flex items-center gap-6">
                    <div className={`p-4 rounded-2xl ${mod.color}`}><mod.icon className="h-8 w-8" /></div>
                    <div className="flex-1"><h3 className="font-black text-2xl tracking-tight">{mod.title}</h3><p className="text-sm font-medium text-muted-foreground">{mod.desc}</p></div>
                    <div className="p-3 bg-muted rounded-full group-hover:bg-primary group-hover:text-white transition-all"><ArrowRight className="h-6 w-6" /></div>
                  </CardContent>
                </Card>
              </Link>
            ))}

            {isTeacher && isUniversity && [
              { title: "Live Lectures", desc: "Host real-time synchronous sessions.", icon: Video, href: "/classroom", color: "bg-primary/5 text-primary" },
              { title: "Course Materials", desc: "Manage your academic resource library.", icon: BookOpen, href: "/notes", color: "bg-accent/5 text-accent" },
              { title: "Assessment Hub", desc: "Create and grade university examinations.", icon: FileText, href: "/tests", color: "bg-emerald-50 text-emerald-600" }
            ].map((mod) => (
              <Link key={mod.title} href={mod.href}>
                <Card className="edu-card-hover border-none shadow-lg group">
                  <CardContent className="p-8 flex items-center gap-6">
                    <div className={`p-4 rounded-2xl ${mod.color}`}><mod.icon className="h-8 w-8" /></div>
                    <div className="flex-1"><h3 className="font-black text-2xl tracking-tight">{mod.title}</h3><p className="text-sm font-medium text-muted-foreground">{mod.desc}</p></div>
                    <div className="p-3 bg-muted rounded-full group-hover:bg-primary group-hover:text-white transition-all"><ArrowRight className="h-6 w-6" /></div>
                  </CardContent>
                </Card>
              </Link>
            ))}

            {isLearner && isUniversity && [
              { title: "Assignment AI", desc: "Get outlines and research guidance.", icon: GraduationCap, href: "/assignment-assistant", color: "bg-accent/10 text-accent" },
              { title: "Research Work", desc: "Literature review and citation tools.", icon: Search, href: "/research-assistant", color: "bg-primary/5 text-primary" },
              { title: "Lecture Hall", desc: "Join active sessions with lecturers.", icon: Video, href: "/classroom", color: "bg-emerald-50 text-emerald-600" }
            ].map((mod) => (
              <Link key={mod.title} href={mod.href}>
                <Card className="edu-card-hover border-none shadow-lg group">
                  <CardContent className="p-8 flex items-center gap-6">
                    <div className={`p-4 rounded-2xl ${mod.color}`}><mod.icon className="h-8 w-8" /></div>
                    <div className="flex-1"><h3 className="font-black text-2xl tracking-tight">{mod.title}</h3><p className="text-sm font-medium text-muted-foreground">{mod.desc}</p></div>
                    <div className="p-3 bg-muted rounded-full group-hover:bg-primary group-hover:text-white transition-all"><ArrowRight className="h-6 w-6" /></div>
                  </CardContent>
                </Card>
              </Link>
            ))}

            {isLearner && !isUniversity && [
              { title: "AI Assistant", desc: "Your 24/7 personal academic tutor.", icon: Sparkles, href: "/assistant", color: "bg-accent/10 text-accent" },
              { title: "Request Lesson", desc: "Ask for help on a specific topic.", icon: MessageSquare, href: "/requests", color: "bg-primary/5 text-primary" },
              { title: "Virtual Class", desc: "Join your teacher's live session.", icon: Video, href: "/classroom", color: "bg-emerald-50 text-emerald-600" }
            ].map((mod) => (
              <Link key={mod.title} href={mod.href}>
                <Card className="edu-card-hover border-none shadow-lg group">
                  <CardContent className="p-8 flex items-center gap-6">
                    <div className={`p-4 rounded-2xl ${mod.color}`}><mod.icon className="h-8 w-8" /></div>
                    <div className="flex-1"><h3 className="font-black text-2xl tracking-tight">{mod.title}</h3><p className="text-sm font-medium text-muted-foreground">{mod.desc}</p></div>
                    <div className="p-3 bg-muted rounded-full group-hover:bg-primary group-hover:text-white transition-all"><ArrowRight className="h-6 w-6" /></div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-3xl font-headline font-black flex items-center gap-3"><Activity className="h-8 w-8 text-primary" /> {isAdmin ? "System Velocity" : "Academic Readiness"}</h2>
          <Card className="border-none shadow-2xl bg-white overflow-hidden p-8 space-y-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                  <span>{isAdmin ? "System Uptime" : "Current Progress"}</span>
                  <span>{isAdmin ? "100" : progressStats.readiness}%</span>
                </div>
                <Progress value={isAdmin ? 100 : progressStats.readiness} className="h-2" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-muted/30 border space-y-1">
                  <p className="text-[10px] font-black text-muted-foreground uppercase">{isUniversity ? 'Assessments' : 'Lesson Plans'}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black">{isUniversity ? 0 : progressStats.plansCount}</span>
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border space-y-1">
                  <p className="text-[10px] font-black text-muted-foreground uppercase">{isUniversity ? 'Course Notes' : 'Study Notes'}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black">{progressStats.notesCount}</span>
                    <StickyNote className="h-4 w-4 text-accent" />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 bg-gradient-to-br from-primary to-emerald-900 rounded-3xl text-white space-y-4 shadow-2xl shadow-primary/20">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/10 rounded-xl"><Sparkles className="h-8 w-8 text-accent" /></div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-accent/80">{isAdmin ? "Admin Root" : "Pro Advantage"}</p>
                  <p className="text-xl font-headline font-black">
                    {isAdmin ? "Accessing global control systems." : "Refill your Coins to maintain access to premium AI features."}
                  </p>
                </div>
              </div>
              {!isAdmin && (
                <BuyCoinsDialog 
                  trigger={
                    <Button variant="secondary" className="w-full h-12 font-black uppercase tracking-widest text-xs">
                      Buy {coinLabel}
                    </Button>
                  }
                />
              )}
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
