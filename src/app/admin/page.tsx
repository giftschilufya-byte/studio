'use client';

import * as React from 'react';
import { useFirebase, useCollection, useMemoFirebase, useDoc, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OfficialHeader } from '@/components/official-header';
import { 
  Users, 
  ShieldCheck, 
  Activity,
  Loader2,
  AlertTriangle,
  PlusCircle,
  MinusCircle,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  CreditCard,
  CheckCircle,
  XCircle,
  Image as ImageIcon,
  LogOut,
  Coins,
  Banknote,
  BookOpen,
  UserCheck,
  Trash2,
  History,
  Zap,
  StickyNote,
  CalendarDays,
  FileText,
  Search
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Pie, PieChart, Cell, ResponsiveContainer, Bar, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts"
import { Input } from '@/components/ui/input';

export default function AdminDashboardPage() {
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState('');
  
  const currentUserDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(currentUserDocRef);

  // Core Data Queries
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, userData?.role]);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'paymentRequests'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  const missionPayoutsQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'missionPayouts'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  // Content Audit Queries
  const plansQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'lessonPlans'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  const schemesQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'schemes'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  const notesQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'studyNotes'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  const forecastsQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'weeklyForecasts'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  const { data: users, isLoading: usersLoading } = useCollection(usersQuery);
  const { data: requests, isLoading: requestsLoading } = useCollection(requestsQuery);
  const { data: missionPayouts, isLoading: payoutsLoading } = useCollection(missionPayoutsQuery);
  
  const { data: plans } = useCollection(plansQuery);
  const { data: schemes } = useCollection(schemesQuery);
  const { data: notes } = useCollection(notesQuery);
  const { data: forecasts } = useCollection(forecastsQuery);

  // Unified Activity Feed
  const allActivities = React.useMemo(() => {
    const list: any[] = [];
    if (plans) plans.forEach(p => list.push({ ...p, activityType: 'Lesson Plan', icon: Zap, color: 'text-primary' }));
    if (schemes) schemes.forEach(s => list.push({ ...s, activityType: 'Curriculum Scheme', icon: BookOpen, color: 'text-accent' }));
    if (notes) notes.forEach(n => list.push({ ...n, activityType: 'Study Note', icon: StickyNote, color: 'text-emerald-600' }));
    if (forecasts) forecasts.forEach(f => list.push({ ...f, activityType: 'Weekly Forecast', icon: CalendarDays, color: 'text-orange-600' }));
    
    return list.sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    });
  }, [plans, schemes, notes, forecasts]);

  const filteredActivities = React.useMemo(() => {
    if (!searchTerm) return allActivities;
    return allActivities.filter(a => 
      a.topic?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      a.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.activityType?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allActivities, searchTerm]);

  // Analytics Calculations
  const analyticsData = React.useMemo(() => {
    if (!users) return null;

    const teacherCount = users.filter(u => u.role === 'teacher').length;
    const learnerCount = users.filter(u => u.role === 'learner').length;
    const adminCount = users.filter(u => u.role === 'admin').length;
    
    const activeUsers = users.filter(u => u.isActive).length;
    const restrictedUsers = users.length - activeUsers;

    const totalTeachingCoins = users.reduce((acc, u) => acc + (u.teachingCoins || 0), 0);
    const totalLearningCoins = users.reduce((acc, u) => acc + (u.learningCoins || 0), 0);

    const roleData = [
      { name: 'Teachers', value: teacherCount, fill: "hsl(var(--primary))" },
      { name: 'Learners', value: learnerCount, fill: "hsl(var(--accent))" },
      { name: 'Admins', value: adminCount, fill: "hsl(var(--muted-foreground))" },
    ];

    const coinData = [
      { role: 'Teachers', coins: totalTeachingCoins },
      { role: 'Learners', coins: totalLearningCoins },
    ];

    const statusData = [
      { name: 'Authorized', value: activeUsers, fill: "#10b981" },
      { name: 'Restricted', value: restrictedUsers, fill: "#ef4444" },
    ];

    return { roleData, coinData, statusData, totalUsers: users.length, activeUsers };
  }, [users]);

  const chartConfig = {
    Teachers: { label: "Teachers", color: "hsl(var(--primary))" },
    Learners: { label: "Learners", color: "hsl(var(--accent))" },
    Admins: { label: "Admins", color: "hsl(var(--muted-foreground))" },
    Authorized: { label: "Authorized", color: "#10b981" },
    Restricted: { label: "Restricted", color: "#ef4444" },
    coins: { label: "Coins", color: "hsl(var(--primary))" }
  } satisfies ChartConfig;

  const toggleUserAccess = (targetUserId: string, currentStatus: boolean) => {
    if (!firestore) return;
    updateDocumentNonBlocking(doc(firestore, 'users', targetUserId), {
      isActive: !currentStatus,
      updatedAt: serverTimestamp(),
    });
    toast({
      title: currentStatus ? 'Access Terminated' : 'Access Restored',
      description: `User access has been ${currentStatus ? 'disabled' : 'enabled'}.`,
    });
  };

  const handleDeleteUser = (targetUserId: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'users', targetUserId));
    deleteDocumentNonBlocking(doc(firestore, 'teacherProfiles', targetUserId));
    deleteDocumentNonBlocking(doc(firestore, 'learnerProfiles', targetUserId));
    deleteDocumentNonBlocking(doc(firestore, 'adminProfiles', targetUserId));
    
    toast({
      variant: 'destructive',
      title: 'Member Deleted',
      description: 'The user record has been permanently removed from the system.',
    });
  };

  const adjustPoints = (targetUserId: string, userRole: string, currentPoints: number, amount: number) => {
    if (!firestore) return;
    const field = userRole === 'learner' ? 'learningCoins' : 'teachingCoins';
    const newPoints = Math.max(0, (currentPoints || 0) + amount);
    
    updateDocumentNonBlocking(doc(firestore, 'users', targetUserId), {
      [field]: newPoints,
      updatedAt: serverTimestamp(),
    });
    toast({
      title: 'Balance Adjusted',
      description: `User's ${field} balance changed by ${amount}.`,
    });
  };

  const handleApproveRequest = (request: any) => {
    if (!firestore) return;
    
    const targetUser = users?.find(u => u.id === request.userId);
    const role = targetUser?.role || 'teacher';
    const field = role === 'learner' ? 'learningCoins' : 'teachingCoins';
    const currentPoints = targetUser?.[field] || 0;
    
    updateDocumentNonBlocking(doc(firestore, 'users', request.userId), {
      [field]: currentPoints + 30,
      isActive: true,
      updatedAt: serverTimestamp(),
    });

    deleteDocumentNonBlocking(doc(firestore, 'paymentRequests', request.id));

    toast({
      title: 'Payment Verified',
      description: `Distributed 30 ${field} to ${request.userName}.`,
    });
  };

  const handleApprovePayout = (payout: any) => {
    if (!firestore) return;
    updateDocumentNonBlocking(doc(firestore, 'missionPayouts', payout.id), {
      status: 'paid',
      paidAt: serverTimestamp(),
    });
    toast({
      title: 'Payout Approved',
      description: `Mission payment finalized for ${payout.teacherName}.`,
    });
  };

  const handleRejectRequest = (requestId: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'paymentRequests', requestId));
    toast({
      variant: 'destructive',
      title: 'Request Rejected',
      description: 'The verification request has been removed.',
    });
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  if (isUserLoading || profileLoading || (userData?.role === 'admin' && (usersLoading || requestsLoading || payoutsLoading))) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (userData?.role !== 'admin') {
    return (
      <div className="p-10 max-w-4xl mx-auto flex flex-col items-center justify-center h-[70vh] text-center space-y-6">
        <AlertTriangle className="h-16 w-16 text-destructive opacity-20" />
        <div className="space-y-2">
          <h1 className="text-3xl font-headline font-bold">Access Denied</h1>
          <p className="text-muted-foreground">This area is strictly restricted to system administrators.</p>
        </div>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <Button className="w-full" onClick={() => router.push('/')}>Return to Dashboard</Button>
          <Button variant="outline" className="w-full gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Sign Out & Return to Login
          </Button>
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
            <ShieldCheck className="h-8 w-8" /> System Distribution & Control
          </h1>
          <p className="text-muted-foreground">Manage user roles, distribute coins, and audit system activity.</p>
        </div>
        <Badge variant="outline" className="px-4 py-2 bg-accent/5 border-accent/20 text-accent font-black uppercase tracking-widest text-[10px]">
          Root Access Active
        </Badge>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl overflow-x-auto flex-nowrap whitespace-nowrap">
          <TabsTrigger value="overview" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Activity className="h-4 w-4 mr-2" /> Overview
          </TabsTrigger>
          <TabsTrigger value="audit" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <History className="h-4 w-4 mr-2" /> Activity Audit
          </TabsTrigger>
          <TabsTrigger value="verifications" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white relative">
            <CreditCard className="h-4 w-4 mr-2" /> Top-ups
            {requests && requests.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-destructive text-white border-white">
                {requests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="missions" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white relative">
            <Banknote className="h-4 w-4 mr-2" /> Payouts
            {missionPayouts && missionPayouts.filter(p => p.status === 'pending').length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-orange-500 text-white border-white">
                {missionPayouts.filter(p => p.status === 'pending').length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="users" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Users className="h-4 w-4 mr-2" /> Users
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-none shadow-md bg-white">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10 text-primary">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">Total Users</p>
                  <p className="text-2xl font-black">{analyticsData?.totalUsers || 0}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md bg-white">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-green-100 text-green-600">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">Active Accounts</p>
                  <p className="text-2xl font-black">{analyticsData?.activeUsers || 0}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md bg-white">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/10 text-accent">
                  <Coins className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">System Liquidity</p>
                  <p className="text-2xl font-black">
                    {(analyticsData?.coinData.reduce((acc, c) => acc + c.coins, 0) || 0).toLocaleString()}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md bg-white">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-blue-100 text-blue-600">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">Global Activity</p>
                  <p className="text-2xl font-black">{allActivities.length}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <PieChartIcon className="h-4 w-4 text-primary" />
                  Demographic Split
                </CardTitle>
                <CardDescription>User distribution by assigned role.</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ChartContainer config={chartConfig}>
                  <PieChart>
                    <Pie
                      data={analyticsData?.roleData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {analyticsData?.roleData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend />
                  </PieChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Asset Distribution
                </CardTitle>
                <CardDescription>Total coin distribution across roles.</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ChartContainer config={chartConfig}>
                  <BarChart data={analyticsData?.coinData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="role" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="coins" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Authorization Status
                </CardTitle>
                <CardDescription>Ratio of active vs restricted accounts.</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ChartContainer config={chartConfig}>
                  <PieChart>
                    <Pie
                      data={analyticsData?.statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {analyticsData?.statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend />
                  </PieChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="audit" className="space-y-6 animate-in fade-in duration-500">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" />
                  Activity Audit Log
                </CardTitle>
                <CardDescription>Comprehensive tracking of all teacher-generated pedagogical content.</CardDescription>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Filter log..." 
                  className="pl-9 h-9 text-xs" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Timestamp</TableHead>
                    <TableHead>Instructor</TableHead>
                    <TableHead>Activity Type</TableHead>
                    <TableHead>Topic Focus</TableHead>
                    <TableHead>Subject / Grade</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredActivities.length > 0 ? (
                    filteredActivities.map((act, idx) => {
                      const creator = users?.find(u => u.id === act.userId);
                      return (
                        <TableRow key={idx}>
                          <TableCell className="text-xs text-muted-foreground">
                            {act.createdAt?.toDate?.()?.toLocaleString() || 'System Recorded'}
                          </TableCell>
                          <TableCell>
                            <div className="font-bold text-xs">{creator ? `${creator.firstName} ${creator.lastName}` : 'Unidentified Teacher'}</div>
                            <div className="text-[10px] text-muted-foreground uppercase">{creator?.email || act.userId}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`gap-1.5 ${act.color} border-none bg-muted/50 text-[10px] font-black uppercase px-2`}>
                              <act.icon className="h-3 w-3" /> {act.activityType}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium text-sm">
                            {act.topic || 'General Overview'}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-bold">{act.subject}</div>
                            <div className="text-[10px] text-muted-foreground uppercase">{act.gradeLevel}</div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                        No activity records found matching criteria.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="verifications">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Coins className="h-5 w-5 text-accent" />
                Pending Top-up Requests
              </CardTitle>
              <CardDescription>Review manual payment proof to distribute portal access coins.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {requests && requests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User Identification</TableHead>
                      <TableHead>Narrative / Transaction ID</TableHead>
                      <TableHead>Proof Attachment</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell>
                          <div className="font-bold">{req.userName}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest">{req.userEmail}</div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm italic text-muted-foreground max-w-xs truncate">{req.message}</p>
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="h-8 gap-2">
                                <ImageIcon className="h-3.5 w-3.5" /> Inspect Proof
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Distribution Evidence - {req.userName}</DialogTitle>
                                <DialogDescription>Verify this transaction before distributing portal coins.</DialogDescription>
                              </DialogHeader>
                              <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed">
                                <img src={req.proofImageDataUri} alt="Payment Proof" className="max-h-full max-w-full object-contain" />
                              </div>
                              <DialogFooter className="gap-2">
                                <Button variant="destructive" onClick={() => handleRejectRequest(req.id)}><XCircle className="h-4 w-4 mr-2" /> Deny</Button>
                                <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleApproveRequest(req)}>
                                  <CheckCircle className="h-4 w-4 mr-2" /> Approve & Distribute 30 Coins
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" className="h-8 bg-green-500 hover:bg-green-600" onClick={() => handleApproveRequest(req)}>
                            Distribute Access
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-20 text-center flex flex-col items-center gap-4">
                  <div className="p-6 rounded-full bg-muted/30">
                    <CheckCircle className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-bold">Top-up Queue Empty</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">All activation requests have been processed.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="missions">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardHeader className="bg-orange-50 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Banknote className="h-5 w-5 text-orange-600" />
                Teacher Mission Payouts
              </CardTitle>
              <CardDescription>Finalize payments for teachers who have completed their assigned missions.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {missionPayouts && missionPayouts.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Teacher Info</TableHead>
                      <TableHead>Mission Details</TableHead>
                      <TableHead>Earned Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {missionPayouts.map((payout) => (
                      <TableRow key={payout.id}>
                        <TableCell>
                          <div className="font-bold">{payout.teacherName}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest">{payout.teacherEmail}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">{payout.topic}</div>
                          <div className="text-[10px] font-black uppercase text-muted-foreground">{payout.subject}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 font-black text-orange-600">
                            <Coins className="h-3 w-3" /> {payout.amount}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={payout.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}>
                            {payout.status.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {payout.status === 'pending' && (
                            <Button size="sm" className="h-8 bg-orange-500 hover:bg-orange-600" onClick={() => handleApprovePayout(payout)}>
                              Approve Payout
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-20 text-center flex flex-col items-center gap-4">
                  <div className="p-6 rounded-full bg-muted/30">
                    <BookOpen className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-bold">No Missions Pending Payout</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">Payout requests will appear here after missions are marked completed.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member Info</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Access Status</TableHead>
                    <TableHead>Access Balance (Coins)</TableHead>
                    <TableHead className="text-right">Root Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.map((u) => {
                    const coinBalance = u.role === 'learner' ? (u.learningCoins || 0) : (u.teachingCoins || 0);
                    const coinLabel = u.role === 'learner' ? 'Learning' : 'Teaching';
                    
                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="font-bold">{u.firstName} {u.lastName}</div>
                          <div className="text-xs text-muted-foreground">{u.email}</div>
                        </TableCell>
                        <TableCell><Badge variant="outline" className="capitalize">{u.role}</Badge></TableCell>
                        <TableCell>
                          <Badge className={u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                            {u.isActive ? 'Authorized' : 'Restricted'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col">
                              <span className="font-black text-primary text-lg">{coinBalance}</span>
                              <span className="text-[8px] font-black uppercase text-muted-foreground tracking-widest">{coinLabel}</span>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7 bg-muted/50" onClick={() => adjustPoints(u.id, u.role, coinBalance, 5)}>
                                <PlusCircle className="h-4 w-4 text-primary" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 bg-muted/50" onClick={() => adjustPoints(u.id, u.role, coinBalance, -5)}>
                                <MinusCircle className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {u.id !== user?.uid && (
                            <div className="flex justify-end gap-2">
                              <Button variant={u.isActive ? 'outline' : 'default'} size="sm" onClick={() => toggleUserAccess(u.id, u.isActive)}>
                                {u.isActive ? 'Restrict' : 'Authorize'}
                              </Button>
                              
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="destructive" size="sm">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Permanent Deletion</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete <strong>{u.firstName} {u.lastName}</strong>? This will remove their portal profile and balance records. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteUser(u.id)} className="bg-destructive text-white hover:bg-destructive/90">
                                      Confirm Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
