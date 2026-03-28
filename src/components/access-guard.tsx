'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, AlertCircle, LogOut, Coins } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BuyCoinsDialog } from '@/components/buy-coins-dialog';

export function AccessGuard({ children }: { children: React.PreactNode | React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, user, firestore, isUserLoading } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);

  // Allow access to login, onboarding, and the official guide without authentication
  const isExemptPath = pathname === '/login' || pathname === '/onboarding' || pathname === '/guide';

  // Redirect to login if not authenticated and not on an exempt path
  React.useEffect(() => {
    if (!isUserLoading && !user && !isExemptPath) {
      router.push('/login');
    }
  }, [user, isUserLoading, isExemptPath, router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  if (isUserLoading || (profileLoading && !isExemptPath)) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Exempt paths pass through
  if (isExemptPath) {
    return <>{children}</>;
  }

  if (!user) {
    return null;
  }

  // CRITICAL: SYSTEM ADMINS ARE EXEMPT FROM COIN RESTRICTIONS
  if (userData?.role === 'admin') {
    return <>{children}</>;
  }

  const isLearner = userData?.role === 'learner';
  const coins = isLearner ? (userData?.learningCoins || 0) : (userData?.teachingCoins || 0);
  const coinLabel = isLearner ? "Learning Coins" : "Teaching Coins";
  
  // Only check points for non-admin users
  if (coins <= 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background p-6">
        <Card className="max-w-md w-full border-none shadow-2xl text-center overflow-hidden">
          <CardHeader className="bg-destructive/5 border-b">
            <div className="flex justify-center mb-4">
              <div className="p-4 rounded-full bg-destructive/10">
                <AlertCircle className="h-12 w-12 text-destructive" />
              </div>
            </div>
            <CardTitle className="text-2xl font-headline font-black uppercase text-destructive tracking-tight">
              Access Restricted
            </CardTitle>
            <CardDescription className="text-sm font-bold text-foreground mt-4 uppercase">
              Distribution Required to Continue
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="p-4 bg-muted/50 rounded-xl border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground uppercase font-black tracking-wider">{coinLabel} Balance</span>
                <Badge variant="destructive" className="font-black px-3">0 COINS</Badge>
              </div>
            </div>

            <div className="space-y-4 text-left">
              <p className="text-xs text-muted-foreground text-center px-4">
                To access the 3-6-6-3 professional portal, please submit your payment evidence for admin verification.
              </p>
              
              <BuyCoinsDialog 
                trigger={
                  <Button className="w-full bg-primary font-black uppercase tracking-widest text-xs h-14 gap-2">
                    <Coins className="h-4 w-4" /> Distribute Portal Access
                  </Button>
                }
              />
            </div>
            
            <div className="pt-4 border-t flex flex-col gap-2">
              <Button variant="ghost" size="sm" className="w-full text-muted-foreground gap-2" onClick={handleLogout}>
                <LogOut className="h-3 w-3" /> Return to Sign In
              </Button>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black">
                Ministry of Education Digital Services
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
