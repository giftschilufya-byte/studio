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
  AlertCircle,
  FileText,
  BarChart3,
  ClipboardList,
  Loader2,
  Coins,
  ShieldCheck,
  Users,
  Activity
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
import { doc, collection } from "firebase/firestore";

export default function DashboardPage() {
  const { user, firestore, isUserLoading } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);

  // Gate the users collection query so only admins attempt to list all users
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, userData?.role]);

  const { data: allUsers, isLoading: usersLoading } = useCollection(usersQuery);

  if (isUserLoading || profileLoading || (userData?.role === 'admin' && usersLoading)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isAdmin = userData?.role === 'admin';
  const displayName = userData?.firstName ? `${isAdmin ? 'Admin' : 'Teacher'} ${userData.firstName}` : "User";

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />
      
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-headline font-bold text-primary">Welcome back, {displayName}</h1>
          <p className="text-muted-foreground mt-2">
            {isAdmin 
              ? "Overseeing the EDUGEN ecosystem and resource allocation." 
              : "Initialize your teaching workspace for the new term."}
          </p>
        </div>
        <div className="flex gap-3">
          {!isAdmin && (
            <div className="flex items-center gap-2 bg-accent/10 px-4 py-2 rounded-full border border-accent/20">
              <Coins className="h-5 w-5 text-accent" />
              <span className="font-black text-accent">{userData?.accessPoints || 0} Days Left</span>
            </div>
          )}
          <Button variant="outline" size="sm">Export Status Report</Button>
        </div>
      </header>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {isAdmin ? "Total System Users" : "Access Level"}
            </CardTitle>
            {isAdmin ? <Users className="h-4 w-4 text-primary" /> : <ShieldCheck className="h-4 w-4 text-primary" />}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">
              {isAdmin ? (allUsers?.length || 0) : (userData?.role || 'Basic')}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isAdmin ? "Registered accounts" : "Current system privileges"}
            </p>
            <div className="mt-4">
              <Progress value={100} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {isAdmin ? "Active Subscriptions" : "Access Remaining"}
            </CardTitle>
            <Coins className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isAdmin 
                ? (allUsers?.filter(u => (u.accessPoints || 0) > 0).length || 0) 
                : `${userData?.accessPoints || 0} Days`}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isAdmin ? "Users with remaining time" : "Time remaining until lock"}
            </p>
            <div className="mt-4">
              <Progress value={isAdmin ? 100 : Math.min(100, ((userData?.accessPoints || 0) / 30) * 100)} className="h-2 bg-accent/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">System Status</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Optimal</div>
            <p className="text-xs text-muted-foreground mt-1">All services functional</p>
            <div className="mt-4">
              <Progress value={100} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      {isAdmin ? (
        /* Administrator Dashboard View */
        <section className="space-y-4">
          <h2 className="text-2xl font-headline font-semibold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            System Monitoring & Administration
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>Administration Quick Actions</CardTitle>
                <CardDescription>Direct access to critical system management modules.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button className="w-full justify-start gap-3 h-14" asChild>
                  <Link href="/admin">
                    <Users className="h-5 w-5" />
                    <div className="text-left">
                      <div className="font-bold">Subscription & Access Management</div>
                      <div className="text-xs opacity-70">Manage user days and points</div>
                    </div>
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-3 h-14" asChild>
                  <Link href="/admin">
                    <Activity className="h-5 w-5" />
                    <div className="text-left">
                      <div className="font-bold">Audit Logs & Security</div>
                      <div className="text-xs opacity-70">Monitor system-wide activity</div>
                    </div>
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md overflow-hidden">
              <CardHeader className="bg-muted/10 border-b">
                <CardTitle className="text-sm uppercase font-black">Global Access Summary</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User Category</TableHead>
                      <TableHead className="text-right">Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">Total Administrators</TableCell>
                      <TableCell className="text-right">{allUsers?.filter(u => u.role === 'admin').length || 0}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Total Teachers</TableCell>
                      <TableCell className="text-right">{allUsers?.filter(u => u.role === 'teacher').length || 0}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Active Subscriptions</TableCell>
                      <TableCell className="text-right">{allUsers?.filter(u => (u.accessPoints || 0) > 0).length || 0}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </section>
      ) : (
        /* Teacher Dashboard View */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="space-y-4">
            <h2 className="text-2xl font-headline font-semibold flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Teachers Dashboard
            </h2>
            <div className="grid gap-4">
              {[
                { 
                  title: "Curriculum Scheme", 
                  desc: "Plan your entire term syllabus with AI alignment to standards.", 
                  icon: BookOpen,
                  href: "/scheme",
                  color: "bg-blue-50 text-blue-600"
                },
                { 
                  title: "Lesson Planning", 
                  desc: "Auto-generate interactive 40-60 min lesson plans instantly.", 
                  icon: Zap,
                  href: "/lessons",
                  color: "bg-purple-50 text-purple-600"
                },
                { 
                  title: "Test Module", 
                  desc: "Generate formal test papers with structured sections and marking keys.", 
                  icon: FileText,
                  href: "/tests",
                  color: "bg-red-50 text-red-600"
                },
                { 
                  title: "Records of Work", 
                  desc: "Track lesson delivery and accountability for Ministry reporting.", 
                  icon: ClipboardList,
                  href: "/records",
                  color: "bg-teal-50 text-teal-600"
                },
                { 
                  title: "Weekly Forecast", 
                  desc: "See your upcoming prep checklist and resource conflicts.", 
                  icon: Calendar,
                  href: "/forecast",
                  color: "bg-orange-50 text-orange-600"
                }
              ].map((mod) => (
                <Link key={mod.title} href={mod.href}>
                  <Card className="hover:shadow-lg transition-all border-none group">
                    <CardContent className="p-6 flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${mod.color}`}>
                        <mod.icon className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-lg">{mod.title}</h3>
                        <p className="text-sm text-muted-foreground">{mod.desc}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-headline font-semibold flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Term Preparation Summary
            </h2>
            <Card className="border-none shadow-md overflow-hidden bg-white">
              <CardContent className="p-0">
                <Table className="border-collapse border">
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="font-bold uppercase text-xs border">Preparation Area</TableHead>
                      <TableHead className="font-bold uppercase text-xs border">Completion</TableHead>
                      <TableHead className="font-bold uppercase text-xs border text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { area: "Lesson Planning", progress: 0, detail: "0/20 Plans generated" },
                      { area: "Syllabus Coverage", progress: 0, detail: "Week 1 of 12" },
                      { area: "Assessment Bank", progress: 0, detail: "0 Questions generated" },
                      { area: "Weekly Records", progress: 0, detail: "Awaiting first log" },
                      { area: "Lab Preparations", progress: 0, detail: "No labs setup" },
                    ].map((item, i) => (
                      <TableRow key={i} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="border">
                          <div className="font-bold text-sm">{item.area}</div>
                          <div className="text-[10px] text-muted-foreground">{item.detail}</div>
                        </TableCell>
                        <TableCell className="border w-[180px]">
                          <div className="space-y-1">
                            <Progress value={item.progress} className="h-1.5" />
                            <span className="text-[10px] font-bold text-primary">{item.progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right border">
                          <Badge variant="outline" className="text-[9px] uppercase font-bold px-2 py-0">
                            Pending
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-xs font-bold text-primary uppercase">Overall Readiness</p>
                  <p className="text-sm font-medium">Start generating your term materials to see your readiness score.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
