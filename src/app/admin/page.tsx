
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
  UserMinus, 
  UserCheck, 
  Activity,
  Loader2,
  AlertTriangle,
  PlusCircle,
  MinusCircle,
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  CreditCard,
  MessageSquare,
  Eye,
  CheckCircle,
  XCircle,
  Image as ImageIcon,
  LogOut
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent,
  type ChartConfig
} from "@/components/ui/chart";
import { 
  Bar, 
  BarChart, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Tooltip
} from "recharts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";

const roleChartConfig = {
  teacher: {
    label: "Teachers",
    color: "hsl(var(--primary))",
  },
  admin: {
    label: "Admins",
    color: "hsl(var(--accent))",
  },
} satisfies ChartConfig;

const accessChartConfig = {
  points: {
    label: "User Count",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export default function AdminDashboardPage() {
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const [selectedProof, setSelectedProof] = React.useState<string | null>(null);
  
  // First, fetch the current user doc to verify admin status before listing collections
  const currentUserDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(currentUserDocRef);

  // Gate queries based on confirmed admin role to prevent permission errors
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, userData?.role]);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || userData?.role !== 'admin') return null;
    return query(collection(firestore, 'paymentRequests'), orderBy('createdAt', 'desc'));
  }, [firestore, userData?.role]);

  const { data: users, isLoading: usersLoading } = useCollection(usersQuery);
  const { data: requests, isLoading: requestsLoading } = useCollection(requestsQuery);

  // Analytics Calculations
  const roleData = React.useMemo(() => {
    if (!users) return [];
    const counts = users.reduce((acc, u) => {
      acc[u.role] = (acc[u.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return [
      { name: 'Teachers', value: counts.teacher || 0, fill: "hsl(var(--primary))" },
      { name: 'Admins', value: counts.admin || 0, fill: "hsl(var(--accent))" },
    ];
  }, [users]);

  const accessHealthData = React.useMemo(() => {
    if (!users) return [];
    const brackets = {
      '0 Days': 0,
      '1-10 Days': 0,
      '11-50 Days': 0,
      '50+ Days': 0,
    };

    users.forEach(u => {
      if (u.role === 'admin') return;
      const pts = u.accessPoints || 0;
      if (pts === 0) brackets['0 Days']++;
      else if (pts <= 10) brackets['1-10 Days']++;
      else if (pts <= 50) brackets['11-50 Days']++;
      else brackets['50+ Days']++;
    });

    return Object.entries(brackets).map(([name, count]) => ({ name, count }));
  }, [users]);

  const trendData = [
    { month: 'Jan', active: 10 },
    { month: 'Feb', active: 25 },
    { month: 'Mar', active: 45 },
    { month: 'Apr', active: 60 },
    { month: 'May', active: 85 },
    { month: 'Jun', active: 110 },
  ];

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

  const adjustPoints = (targetUserId: string, currentPoints: number, amount: number) => {
    if (!firestore) return;
    const newPoints = Math.max(0, (currentPoints || 0) + amount);
    updateDocumentNonBlocking(doc(firestore, 'users', targetUserId), {
      accessPoints: newPoints,
      updatedAt: serverTimestamp(),
    });
    toast({
      title: 'Access Updated',
      description: `User's access changed by ${amount} day(s). New balance: ${newPoints} days.`,
    });
  };

  const handleApproveRequest = (request: any) => {
    if (!firestore) return;
    
    // Grant points to user (default 30 points for a verification)
    const targetUser = users?.find(u => u.id === request.userId);
    const currentPoints = targetUser?.accessPoints || 0;
    
    updateDocumentNonBlocking(doc(firestore, 'users', request.userId), {
      accessPoints: currentPoints + 30, // Default 30 days on approval
      updatedAt: serverTimestamp(),
    });

    // Delete request after approval
    deleteDocumentNonBlocking(doc(firestore, 'paymentRequests', request.id));

    toast({
      title: 'Payment Approved',
      description: `Account for ${request.userName} has been activated for 30 days.`,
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

  if (isUserLoading || profileLoading || (userData?.role === 'admin' && usersLoading)) {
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
          <p className="text-muted-foreground">This area is strictly restricted to administrative personnel.</p>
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
          <h1 className="text-3xl font-headline font-bold text-primary">System Intelligence & Administration</h1>
          <p className="text-muted-foreground">Real-time demographic analysis, resource allocation, and security enforcement.</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="px-3 py-1 bg-white border-green-200 text-green-700">
            <ShieldCheck className="h-4 w-4 mr-2" />
            Admin Intelligence Active
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
          <TabsTrigger value="overview" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Activity className="h-4 w-4 mr-2" /> Analytics Overview
          </TabsTrigger>
          <TabsTrigger value="users" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Users className="h-4 w-4 mr-2" /> User Management
          </TabsTrigger>
          <TabsTrigger value="verifications" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white relative">
            <CreditCard className="h-4 w-4 mr-2" /> Verification Queue
            {requests && requests.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-destructive text-white border-white">
                {requests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <PieChartIcon className="h-4 w-4 text-primary" />
                  Role Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ChartContainer config={roleChartConfig} className="h-full w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={roleData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                        {roleData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Subscription Health
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ChartContainer config={accessChartConfig} className="h-full w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={accessHealthData}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.1} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                      <YAxis hide />
                      <Tooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Portal Growth
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.1} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="active" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorActive)" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User Information</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Access Days</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-bold">{u.firstName} {u.lastName}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </TableCell>
                      <TableCell><Badge variant="outline">{u.role}</Badge></TableCell>
                      <TableCell>
                        <Badge className={u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                          {u.isActive ? 'Active' : 'Terminated'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-primary">{u.accessPoints || 0}</span>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => adjustPoints(u.id, u.accessPoints, 1)}><PlusCircle className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => adjustPoints(u.id, u.accessPoints, -1)}><MinusCircle className="h-3 w-3" /></Button>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {u.id !== user?.uid && (
                          <Button variant={u.isActive ? 'destructive' : 'outline'} size="sm" onClick={() => toggleUserAccess(u.id, u.isActive)}>
                            {u.isActive ? <UserMinus className="h-3 w-3 mr-1" /> : <UserCheck className="h-3 w-3 mr-1" />}
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="verifications">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardHeader className="bg-primary/5">
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Pending Activation Requests
              </CardTitle>
              <CardDescription>Review messages and proof images to activate accounts.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {requests && requests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Teacher</TableHead>
                      <TableHead>Message / Narrative</TableHead>
                      <TableHead>Evidence</TableHead>
                      <TableHead className="text-right">Administration</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((req) => (
                      <TableRow key={req.id} className="group">
                        <TableCell>
                          <div className="font-bold">{req.userName}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-black">
                            {req.createdAt?.toDate().toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start gap-2">
                            <MessageSquare className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                            <p className="text-sm italic text-muted-foreground max-w-xs">{req.message}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="h-8 gap-2">
                                <ImageIcon className="h-3.5 w-3.5" /> View Proof
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Proof of Payment - {req.userName}</DialogTitle>
                                <DialogDescription>Verify this image against bank or mobile money records.</DialogDescription>
                              </DialogHeader>
                              <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed">
                                <img src={req.proofImageDataUri} alt="Payment Proof" className="max-h-full max-w-full object-contain" />
                              </div>
                              <DialogFooter>
                                <Button variant="destructive" onClick={() => handleRejectRequest(req.id)}><XCircle className="h-4 w-4 mr-2" /> Reject</Button>
                                <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleApproveRequest(req)}><CheckCircle className="h-4 w-4 mr-2" /> Approve & Grant 30 Days</Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" className="h-8 bg-green-500 hover:bg-green-600" onClick={() => handleApproveRequest(req)}>
                              Approve
                            </Button>
                            <Button variant="outline" size="sm" className="h-8 text-destructive border-destructive" onClick={() => handleRejectRequest(req.id)}>
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-12 text-center flex flex-col items-center gap-4">
                  <div className="p-4 rounded-full bg-muted/30">
                    <CheckCircle className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-bold">Queue Empty</h3>
                  <p className="text-xs text-muted-foreground max-w-xs">There are no pending payment verification requests at this time.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
