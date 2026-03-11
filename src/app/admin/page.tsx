'use client';

import * as React from 'react';
import { useFirebase, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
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
  TrendingUp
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
  const { firestore, user, isUserLoading } = useFirebase();
  
  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading: usersLoading } = useCollection(usersQuery);

  const currentUserData = React.useMemo(() => {
    if (!users || !user) return null;
    return users.find(u => u.id === user.uid);
  }, [users, user]);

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

  // Mock Trend Data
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

  if (isUserLoading || usersLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (currentUserData?.role !== 'admin') {
    return (
      <div className="p-10 max-w-4xl mx-auto flex flex-col items-center justify-center h-[70vh] text-center space-y-4">
        <AlertTriangle className="h-16 w-16 text-destructive opacity-20" />
        <h1 className="text-3xl font-headline font-bold">Access Denied</h1>
        <p className="text-muted-foreground">This area is strictly restricted to administrative personnel.</p>
        <Button onClick={() => window.location.href = '/'}>Return to Home</Button>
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

      {/* Tableau-like Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-none shadow-lg bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-primary" />
              Role Distribution
            </CardTitle>
            <CardDescription>Composition of system personnel</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            <ChartContainer config={roleChartConfig} className="h-full w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {roleData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
            <div className="flex justify-center gap-4 mt-2 text-[10px] font-bold uppercase">
              <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-primary" /> Teachers</div>
              <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-accent" /> Admins</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Subscription Health
            </CardTitle>
            <CardDescription>User counts by access day brackets</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            <ChartContainer config={accessChartConfig} className="h-full w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={accessHealthData}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.1} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 'bold' }} 
                  />
                  <YAxis hide />
                  <Tooltip content={<ChartTooltipContent />} />
                  <Bar 
                    dataKey="count" 
                    fill="hsl(var(--primary))" 
                    radius={[4, 4, 0, 0]} 
                    barSize={40} 
                  />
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
            <CardDescription>Active user trend (Last 6 Months)</CardDescription>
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
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold' }} 
                />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="active" 
                  stroke="hsl(var(--primary))" 
                  fillOpacity={1} 
                  fill="url(#colorActive)" 
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium uppercase tracking-wider">Total Users</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users?.length || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Registered in system</p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium uppercase tracking-wider">Active Subscriptions</CardTitle>
            <Calendar className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users?.filter(u => (u.accessPoints || 0) > 0).length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Users with active portal access</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium uppercase tracking-wider">System Health</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Optimal</div>
            <p className="text-xs text-muted-foreground mt-1">Security policies active</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-lg bg-white overflow-hidden">
        <CardHeader className="bg-muted/10 border-b">
          <CardTitle className="text-lg">Subscription & Access Management</CardTitle>
          <CardDescription>Grant access points (1 pt = 1 day) to enable teacher platform access.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User Information</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Account Status</TableHead>
                <TableHead>Access Days (Points)</TableHead>
                <TableHead className="text-right">Administration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((u) => (
                <TableRow key={u.id} className="group">
                  <TableCell>
                    <div className="font-bold">{u.firstName || 'New'} {u.lastName || 'User'}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                      {u.isActive ? 'Active' : 'Terminated'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.role === 'admin' ? (
                      <Badge variant="outline" className="text-primary font-bold">Unlimited Access</Badge>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="font-black text-lg text-primary">{u.accessPoints || 0}</div>
                        <div className="flex gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-red-500"
                            onClick={() => adjustPoints(u.id, u.accessPoints, -1)}
                          >
                            <MinusCircle className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-green-500"
                            onClick={() => adjustPoints(u.id, u.accessPoints, 1)}
                          >
                            <PlusCircle className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {u.id !== user?.uid && (
                      <Button 
                        variant={u.isActive ? 'destructive' : 'outline'} 
                        size="sm"
                        onClick={() => toggleUserAccess(u.id, u.isActive)}
                        className="h-8"
                      >
                        {u.isActive ? (
                          <><UserMinus className="h-4 w-4 mr-2" /> Terminate</>
                        ) : (
                          <><UserCheck className="h-4 w-4 mr-2" /> Activate</>
                        )}
                      </Button>
                    )}
                    {u.id === user?.uid && (
                      <span className="text-xs text-muted-foreground italic">Current Session</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
