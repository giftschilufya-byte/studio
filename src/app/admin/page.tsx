
'use client';

import * as React from 'react';
import { useFirebase, useCollection } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { collection, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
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
  AlertTriangle
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function AdminDashboardPage() {
  const { firestore, user, isUserLoading } = useFirebase();
  
  // Memoized query to list all users
  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading: usersLoading } = useCollection(usersQuery);

  // Check if current user is admin
  const currentUserData = React.useMemo(() => {
    if (!users || !user) return null;
    return users.find(u => u.id === user.uid);
  }, [users, user]);

  const toggleUserAccess = async (targetUserId: string, currentStatus: boolean) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'users', targetUserId), {
        isActive: !currentStatus,
        updatedAt: serverTimestamp(),
      });
      toast({
        title: currentStatus ? 'Access Terminated' : 'Access Restored',
        description: `User access has been ${currentStatus ? 'disabled' : 'enabled'}.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Action Failed',
        description: error.message,
      });
    }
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
          <p className="text-muted-foreground">Manage user accounts, monitor activity, and enforce security policies.</p>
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
            <CardTitle className="text-sm font-medium uppercase tracking-wider">Active Teachers</CardTitle>
            <UserCheck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users?.filter(u => u.role === 'teacher' && u.isActive).length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Teachers with active access</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium uppercase tracking-wider">System Health</CardTitle>
            <Activity className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Optimal</div>
            <p className="text-xs text-muted-foreground mt-1">All services functional</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-lg bg-white overflow-hidden">
        <CardHeader className="bg-muted/10 border-b">
          <CardTitle className="text-lg">User Directory</CardTitle>
          <CardDescription>Comprehensive list of all registered users and their current status.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Access Controls</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((u) => (
                <TableRow key={u.id} className="group">
                  <TableCell>
                    <div className="font-bold">{u.firstName} {u.lastName}</div>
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
                  <TableCell className="text-xs text-muted-foreground">
                    {u.createdAt?.toDate ? u.createdAt.toDate().toLocaleDateString() : 'Pending'}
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
