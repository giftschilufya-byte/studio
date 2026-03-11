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
  Calendar
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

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
          <h1 className="text-3xl font-headline font-bold text-primary">System Administration</h1>
          <p className="text-muted-foreground">Manage user accounts, allocate access days, and enforce security policies.</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="px-3 py-1 bg-white">
            <ShieldCheck className="h-4 w-4 mr-2 text-green-600" />
            Admin Mode Active
          </Badge>
        </div>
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
