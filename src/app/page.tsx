'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Calendar, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  FileText,
  BarChart3,
  ClipboardList,
  Loader2,
  Coins,
  ShieldCheck,
  Users,
  Activity,
  Award,
  GraduationCap,
  Sparkles,
  StickyNote
} from "lucide-react";
import Link from "next/link";
import { OfficialHeader } from "@/components/official-header";
import { Progress } from "@/components/ui/progress";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useFirebase, useDoc, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection, query, where } from "firebase/firestore";

export default function DashboardPage() {
  const { user, firestore, isUserLoading } = useFirebase();

  // Fetch core user document
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);
  const isAdmin = userData?.role === 'admin';

  // Admin specific queries
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return collection(firestore, 'users');
  }, [firestore, isAdmin]);

  const { data: allUsers, isLoading: usersLoading } = useCollection(usersQuery);

  // Teacher specific queries for real-time progress
  const lessonPlansQuery = useMemoFirebase(() => {
    if (!firestore || !user || isAdmin) return null;
    return query(collection(firestore, 'lessonPlans'), where('userId', '==', user.uid));
  }, [firestore, user, isAdmin]);

  const assessmentBanksQuery = useMemoFirebase(() => {
    if (!firestore || !user || isAdmin) return null;
    return query(collection(firestore, 'assessmentBanks'), where('userId', '==', user.uid));
  }, [firestore, user, isAdmin]);

  const activityLogsQuery = useMemoFirebase(() => {
    if (!firestore || !user || isAdmin) return null;
    return query(collection(firestore, 'activityLogs'), where('userId', '==', user.uid));
  }, [firestore, user, isAdmin]);

  const schemesQuery = useMemoFirebase(() => {
    if (!firestore || !user || isAdmin) return null;
    return query(collection(firestore, 'schemes'), where('userId', '==', user.uid));
  }, [firestore, user, isAdmin]);

  const notesQuery = useMemoFirebase(() => {
    if (!firestore || !user || isAdmin) return null;
    return query(collection(firestore, 'studyNotes'), where('userId', '==', user.uid));
  }, [firestore, user, isAdmin]);

  const { data: lessons } = useCollection(lessonPlansQuery);
  const { data: assessments } = useCollection(assessmentBanksQuery);
  const { data: logs } = useCollection(activityLogsQuery);
  const { data: schemes } = useCollection(schemesQuery);
  const { data: notes } = useCollection(notesQuery);

  // Real-time Progress Calculations
  const progressMetrics = React.useMemo(() => {
    if (isAdmin) return [];

    const lessonCount = lessons?.length || 0;
    const latestScheme = schemes?.[0]; // Use most recent scheme as baseline
    const assessmentCount = assessments?.length || 0;
    const logCount = logs?.length || 0;
    const noteCount = notes?.length || 0;

    const lessonProgress = Math.min(100, (lessonCount / 20) * 100);
    const syllabusProgress = latestScheme ? Math.min(100, ((latestScheme.schemeOfWork?.length || 0) / (latestScheme.termDuration || 12)) * 100) : 0;
    const assessmentProgress = Math.min(100, (assessmentCount / 10) * 100);
    const noteProgress = Math.min(100, (noteCount / 10) * 100);

    return [
      { area: "Lesson Generation", progress: Math.round(lessonProgress), detail: `${lessonCount}/20 Sessions Ready`, color: "bg-primary" },
      { area: "Syllabus Alignment", progress: Math.round(syllabusProgress), detail: latestScheme ? `${latestScheme.subject} Planned` : "No Active Scheme", color: "bg-emerald-500" },
      { area: "Study Material", progress: Math.round(noteProgress), detail: `${noteCount} Note Sets Created`, color: "bg-blue-500" },
      { area: "Assessment Prep", progress: Math.round(assessmentProgress), detail: `${assessmentCount} Items Generated`, color: "bg-accent" },
    ];
  }, [lessons, assessments, logs, schemes, notes, isAdmin]);

  const readinessScore = React.useMemo(() => {
    if (progressMetrics.length === 0) return 0;
    const sum = progressMetrics.reduce((acc, m) => acc + m.progress, 0);
    return Math.round(sum / progressMetrics.length);
  }, [progressMetrics]);

  if (isUserLoading || profileLoading || (isAdmin && usersLoading)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const displayName = userData?.firstName ? userData.firstName : "User";

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-10">
      <OfficialHeader />
      
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 transition-colors">
              {isAdmin ? "ADMINISTRATIVE ACCESS" : "CERTIFIED EDUCATOR"}
            </Badge>
            <span className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-accent" /> Professional Workspace
            </span>
          </div>
          <h1 className="text-5xl font-headline font-black text-foreground tracking-tighter">
            Hello Sir/Madam, {displayName}
          </h1>
          <p className="text-muted-foreground text-lg">
            {isAdmin 
              ? "Overseeing the republic's digital education infrastructure." 
              : "Manage your teaching load and AI-powered curriculum aids."}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {!isAdmin && (
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-accent to-orange-600 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative flex items-center gap-3 bg-white px-6 py-3 rounded-full border border-accent/20 shadow-lg">
                <Coins className="h-6 w-6 text-accent" />
                <div className="flex flex-col">
                  <span className="text-xs font-black text-muted-foreground uppercase tracking-tight">Access Balance</span>
                  <span className="font-black text-xl text-accent leading-none">{userData?.accessPoints || 0} Days</span>
                </div>
              </div>
            </div>
          )}
          <Button className="h-14 px-8 bg-primary shadow-xl shadow-primary/20 font-black uppercase tracking-widest text-xs gap-3">
            <Activity className="h-5 w-5" /> Analytics
          </Button>
        </div>
      </header>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { 
            label: isAdmin ? "Active Users" : "Professional Role", 
            value: isAdmin ? (allUsers?.length || 0) : (userData?.role || 'Basic'),
            sub: isAdmin ? "Registered Staff" : "Ministry Certification",
            icon: isAdmin ? Users : GraduationCap,
            color: "text-primary",
            bg: "bg-primary/5"
          },
          { 
            label: isAdmin ? "System Health" : "Account Status", 
            value: isAdmin ? "Optimal" : (userData?.isActive ? "Active" : "Restricted"),
            sub: isAdmin ? "All nodes operational" : "Full privilege access",
            icon: isAdmin ? Activity : ShieldCheck,
            color: "text-accent",
            bg: "bg-accent/5"
          },
          { 
            label: isAdmin ? "Avg Usage" : "Completion Score", 
            value: isAdmin ? "84%" : `${readinessScore}%`,
            sub: isAdmin ? "Daily active teachers" : "Term material readiness",
            icon: isAdmin ? BarChart3 : Award,
            color: "text-green-600",
            bg: "bg-green-50"
          }
        ].map((metric, i) => (
          <Card key={i} className="border-none shadow-xl bg-white edu-card-hover overflow-hidden">
            <CardContent className="p-8">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em]">{metric.label}</p>
                  <div className="text-4xl font-headline font-black text-foreground capitalize">{metric.value}</div>
                  <p className="text-sm font-medium text-muted-foreground/70">{metric.sub}</p>
                </div>
                <div className={`p-4 rounded-2xl ${metric.bg}`}>
                  <metric.icon className={`h-8 w-8 ${metric.color}`} />
                </div>
              </div>
              <div className="mt-8">
                <Progress value={isAdmin ? 100 : readinessScore} className="h-2 bg-muted" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {isAdmin ? (
        /* Administrator Dashboard View */
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-headline font-black flex items-center gap-3">
              <ShieldCheck className="h-8 w-8 text-primary" />
              Infrastructure Control
            </h2>
            <Button variant="outline" className="font-bold">View System Logs</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-none shadow-2xl bg-white overflow-hidden group">
              <CardHeader className="bg-primary text-white p-8">
                <CardTitle className="text-2xl">Administrative Modules</CardTitle>
                <CardDescription className="text-white/70">Secure access to platform governance and resource oversight.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-4">
                <Button className="w-full justify-start gap-4 h-20 text-lg edu-card-hover group" asChild>
                  <Link href="/admin">
                    <div className="p-3 bg-white/10 rounded-xl">
                      <Users className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <div className="font-black uppercase tracking-tight">Access & Subscriptions</div>
                      <div className="text-xs opacity-70 font-medium">Manage teacher accounts and credits</div>
                    </div>
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-4 h-20 text-lg edu-card-hover border-2" asChild>
                  <Link href="/admin">
                    <div className="p-3 bg-muted rounded-xl">
                      <Activity className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <div className="font-black uppercase tracking-tight">System Forensics</div>
                      <div className="text-xs opacity-70 font-medium">Audit logs and performance monitoring</div>
                    </div>
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-none shadow-2xl bg-white overflow-hidden">
              <CardHeader className="bg-muted/30 border-b p-8">
                <CardTitle className="text-xs uppercase font-black tracking-widest text-muted-foreground">Global Census Summary</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {[
                      { label: "Ministry Administrators", count: allUsers?.filter(u => u.role === 'admin').length || 0, icon: ShieldCheck },
                      { label: "Active Educators", count: allUsers?.filter(u => u.role === 'teacher').length || 0, icon: GraduationCap },
                      { label: "Valid Subscriptions", count: allUsers?.filter(u => (u.accessPoints || 0) > 0).length || 0, icon: Coins },
                      { label: "Pending Verifications", count: 0, icon: ClipboardList },
                    ].map((row, i) => (
                      <TableRow key={i} className="hover:bg-muted/10 transition-colors h-16">
                        <TableCell className="pl-8">
                          <div className="flex items-center gap-3">
                            <row.icon className="h-5 w-5 text-primary/50" />
                            <span className="font-bold text-base">{row.label}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-8">
                          <Badge className="bg-primary/5 text-primary text-base px-4 py-1 border-none font-black">{row.count}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </section>
      ) : (
        /* Teacher Dashboard View */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-headline font-black flex items-center gap-3">
                <Zap className="h-8 w-8 text-primary" />
                Teaching Modules
              </h2>
            </div>
            <div className="grid gap-6">
              {[
                { 
                  title: "Scheme Builder", 
                  desc: "Comprehensive term-long pacing and objectives.", 
                  icon: BookOpen,
                  href: "/scheme",
                  color: "bg-emerald-50 text-emerald-600",
                  accent: "border-emerald-200"
                },
                { 
                  title: "Lesson Planner", 
                  desc: "Generate professional lesson sequences in seconds.", 
                  icon: Zap,
                  href: "/lessons",
                  color: "bg-primary/5 text-primary",
                  accent: "border-primary/20"
                },
                { 
                  title: "Study Notes", 
                  desc: "Synthesize content into high-quality classroom handouts.", 
                  icon: StickyNote,
                  href: "/notes",
                  color: "bg-blue-50 text-blue-600",
                  accent: "border-blue-200"
                },
                { 
                  title: "Exam Assistant", 
                  desc: "Build assessments mapped to Bloom's Taxonomy.", 
                  icon: FileText,
                  href: "/assessments",
                  color: "bg-accent/5 text-accent",
                  accent: "border-accent/20"
                }
              ].map((mod) => (
                <Link key={mod.title} href={mod.href}>
                  <Card className={`edu-card-hover border-none shadow-lg group relative overflow-hidden`}>
                    <div className={`absolute top-0 left-0 w-1 h-full ${mod.color.split(' ')[1]}`} />
                    <CardContent className="p-8 flex items-center gap-6">
                      <div className={`p-4 rounded-2xl ${mod.color} group-hover:scale-110 transition-transform`}>
                        <mod.icon className="h-8 w-8" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <h3 className="font-black text-2xl tracking-tight">{mod.title}</h3>
                        <p className="text-sm font-medium text-muted-foreground">{mod.desc}</p>
                      </div>
                      <div className="p-3 bg-muted rounded-full group-hover:bg-primary group-hover:text-white transition-all">
                        <ArrowRight className="h-6 w-6" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <h2 className="text-3xl font-headline font-black flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-primary" />
              Term Progress
            </h2>
            <Card className="border-none shadow-2xl bg-white overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow className="h-16">
                      <TableHead className="font-black uppercase text-xs tracking-widest pl-8">Indicator</TableHead>
                      <TableHead className="font-black uppercase text-xs tracking-widest">Efficiency</TableHead>
                      <TableHead className="font-black uppercase text-xs tracking-widest text-right pr-8">Audit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {progressMetrics.map((item, i) => (
                      <TableRow key={i} className="h-20 hover:bg-muted/5 transition-colors">
                        <TableCell className="pl-8">
                          <div className="font-black text-base">{item.area}</div>
                          <div className="text-xs text-muted-foreground font-bold">{item.detail}</div>
                        </TableCell>
                        <TableCell className="w-[200px]">
                          <div className="space-y-2">
                            <Progress value={item.progress} className={`h-2 ${item.color}`} />
                            <span className="text-[10px] font-black text-primary tracking-widest uppercase">{item.progress}% Complete</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-8">
                          <Badge variant={item.progress >= 100 ? "default" : "outline"} className="text-[10px] font-black uppercase tracking-widest border-2">
                            {item.progress >= 100 ? "Certified" : "Pending"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <div className="p-8 bg-gradient-to-br from-primary to-emerald-900 rounded-2xl shadow-xl text-white space-y-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/10 rounded-xl">
                  {readinessScore >= 80 ? <CheckCircle2 className="h-8 w-8 text-accent" /> : <Activity className="h-8 w-8 text-accent" />}
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-accent/80">Readiness Score</p>
                  <p className="text-xl font-headline font-black">
                    {readinessScore === 0 ? "Begin your term planning to unlock analytics." : `You are ${readinessScore}% ready for the current term.`}
                  </p>
                </div>
              </div>
              <Button variant="secondary" className="w-full h-12 font-black uppercase tracking-widest text-xs" asChild>
                <Link href={schemes && schemes.length > 0 ? "/lessons" : "/scheme"}>
                  {schemes && schemes.length > 0 ? "Continue Generation" : "Initialize New Term Scheme"}
                </Link>
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
