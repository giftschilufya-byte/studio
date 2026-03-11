'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, AlertCircle, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

/**
 * AccessGuard monitors user access points and blocks access if points are zero.
 * 1 point = 1 day of access.
 * Administrators are exempt from this check.
 */
export function AccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, firestore, isUserLoading } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);

  // Exempt paths from the access check
  const isExemptPath = pathname === '/login' || pathname === '/onboarding';

  if (isUserLoading || profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Allow access to exempt paths or if the user is an administrator
  if (isExemptPath || userData?.role === 'admin') {
    return <>{children}</>;
  }

  // Block access if points are zero or missing for teachers
  const points = userData?.accessPoints || 0;
  if (points <= 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background p-6">
        <Card className="max-w-md w-full border-none shadow-2xl text-center">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <div className="p-4 rounded-full bg-destructive/10">
                <AlertCircle className="h-12 w-12 text-destructive" />
              </div>
            </div>
            <CardTitle className="text-2xl font-headline font-black uppercase text-destructive tracking-tight">
              Access Restricted
            </CardTitle>
            <CardDescription className="text-lg font-bold text-foreground mt-4">
              MAKE PAYEMENTS TO ACCESS THE EDUGEN PORTAL
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 bg-muted/50 rounded-xl border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground uppercase font-bold tracking-wider">Current Balance</span>
                <Badge variant="destructive" className="font-black px-3">0 DAYS</Badge>
              </div>
              <p className="text-xs text-muted-foreground text-left italic">
                Your subscription has expired. 1 Point = 1 Day of full platform access.
              </p>
            </div>
            <Button className="w-full bg-primary py-6 text-lg" disabled>
              <CreditCard className="mr-2 h-5 w-5" />
              Upgrade Subscription
            </Button>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
              Ministry of Education Digital Services
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
