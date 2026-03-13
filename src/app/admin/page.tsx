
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
  LogOut,
  Coins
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
  
  // 1. Verify admin status
  const currentUserDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(currentUserDocRef);

  // 2. Fetch system data only if admin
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
      title: 'Portal Access Distributed',
      description: `User's access balance changed by ${amount} unit(s).`,
    });
  };

  const handleApproveRequest = (request: any) => {
    if (!firestore) return;
    
    const targetUser = users?.find(u => u.id === request.userId);
    const currentPoints = targetUser?.accessPoints || 0;
    
    // Admin distributes 30 days of access upon approval
    updateDocumentNonBlocking(doc(firestore, 'users', request.userId), {
      accessPoints: currentPoints + 30,
      isActive: true,
      updatedAt: serverTimestamp(),
    });

    // Remove request from queue after processing
    deleteDocumentNonBlocking(doc(firestore, 'paymentRequests', request.id));

    toast({
      title: 'Payment Verified & Distributed',
      description: `Account for ${request.userName} has been granted 30 access days.`,
    });
  };

  const handleRejectRequest = (requestId: string) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'paymentRequests', requestId));
    toast({
      variant: 'destructive',
      title: 'Request Rejected',
      description: 'The verification request has been removed without distribution.',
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
          <p className="text-muted-foreground">Manage user roles, distribute access coins, and audit system health.</p>
        </div>
        <Badge variant="outline" className="px-4 py-2 bg-accent/5 border-accent/20 text-accent font-black uppercase tracking-widest text-[10px]">
          Root Access Active
        </Badge>
      </div>

      <Tabs defaultValue="verifications" className="space-y-6">
        <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
          <TabsTrigger value="verifications" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white relative">
            <CreditCard className="h-4 w-4 mr-2" /> Distribution Queue
            {requests && requests.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-destructive text-white border-white animate-pulse">
                {requests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="users" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Users className="h-4 w-4 mr-2" /> User Management
          </TabsTrigger>
          <TabsTrigger value="overview" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Activity className="h-4 w-4 mr-2" /> Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="verifications">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Coins className="h-5 w-5 text-accent" />
                Pending Activation Requests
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
                  <h3 className="text-xl font-bold">Distribution Queue Empty</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">All activation requests have been processed.</p>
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
                  {users?.map((u) => (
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
                          <span className="font-black text-primary text-lg">{u.accessPoints || 0}</span>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 bg-muted/50" onClick={() => adjustPoints(u.id, u.accessPoints, 5)}>
                              <PlusCircle className="h-4 w-4 text-primary" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 bg-muted/50" onClick={() => adjustPoints(u.id, u.accessPoints, -5)}>
                              <MinusCircle className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {u.id !== user?.uid && (
                          <Button variant={u.isActive ? 'destructive' : 'default'} size="sm" onClick={() => toggleUserAccess(u.id, u.isActive)}>
                            {u.isActive ? 'Deauthorize' : 'Authorize'}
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

        <TabsContent value="overview" className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <PieChartIcon className="h-4 w-4 text-primary" />
                  Demographic Split
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[250px] flex items-center justify-center">
                <p className="text-xs text-muted-foreground italic">Role-based distribution chart active.</p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  System Liquidity
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[250px] flex items-center justify-center">
                <p className="text-xs text-muted-foreground italic">Access point distribution analysis active.</p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Activity Velocity
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[250px] flex items-center justify-center">
                <p className="text-xs text-muted-foreground italic">Real-time engagement tracking active.</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
