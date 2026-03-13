
'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useFirebase, useDoc, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { doc, collection, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, AlertCircle, CreditCard, Send, CheckCircle2, FileUp, LogOut } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';

export function AccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, user, firestore, isUserLoading } = useFirebase();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [hasSubmitted, setHasSubmitted] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [proofBase64, setProofBase64] = React.useState<string | null>(null);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);

  const isExemptPath = pathname === '/login' || pathname === '/onboarding';

  // Redirect to login if not authenticated and not on an exempt path
  React.useEffect(() => {
    if (!isUserLoading && !user && !isExemptPath) {
      router.push('/login');
    }
  }, [user, isUserLoading, isExemptPath, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  const handleSendProof = () => {
    if (!firestore || !user || !proofBase64 || !message) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please provide both a message and proof of payment.',
      });
      return;
    }

    setIsSubmitting(true);
    const colRef = collection(firestore, 'paymentRequests');
    
    addDocumentNonBlocking(colRef, {
      userId: user.uid,
      userEmail: user.email,
      userName: userData ? `${userData.firstName} ${userData.lastName}` : 'System User',
      message,
      proofImageDataUri: proofBase64,
      status: 'pending',
      createdAt: serverTimestamp(),
    }).then(() => {
      setHasSubmitted(true);
      toast({
        title: 'Activation Request Submitted',
        description: 'The administrator will review your evidence and distribute access coins.',
      });
    }).finally(() => {
      setIsSubmitting(false);
    });
  };

  if (isUserLoading || profileLoading) {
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

  const points = userData?.accessPoints || 0;
  
  // Only check points for non-admin users
  if (points <= 0) {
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
              Provide Payment Evidence to Distribute Coins
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {!hasSubmitted ? (
              <>
                <div className="p-4 bg-muted/50 rounded-xl border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground uppercase font-black tracking-wider">Coin Balance</span>
                    <Badge variant="destructive" className="font-black px-3">0 COINS</Badge>
                  </div>
                </div>

                <div className="space-y-4 text-left">
                  <h4 className="text-xs font-black uppercase tracking-widest text-primary flex items-center gap-2">
                    <Send className="h-3 w-3" /> Distribution Request
                  </h4>
                  <Textarea 
                    placeholder="Enter Payment Narrative (Transaction ID / Name)..."
                    className="text-xs resize-none h-20"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <div className="relative">
                    <Input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleFileChange}
                      className="cursor-pointer opacity-0 absolute inset-0 z-10"
                    />
                    <div className="flex items-center justify-center p-3 border-2 border-dashed rounded-md bg-muted/30 text-muted-foreground text-[10px] font-bold uppercase">
                      {proofBase64 ? (
                        <span className="text-primary flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Proof Loaded</span>
                      ) : (
                        <><FileUp className="h-3 w-3 mr-2" /> Attach Payment Receipt</>
                      )}
                    </div>
                  </div>
                  <Button 
                    className="w-full bg-primary font-black uppercase tracking-widest text-xs h-12" 
                    onClick={handleSendProof}
                    disabled={isSubmitting || !proofBase64 || !message}
                  >
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                    Send to Administrator
                  </Button>
                </div>
              </>
            ) : (
              <div className="p-8 space-y-4 text-center">
                <div className="flex justify-center">
                  <div className="p-4 rounded-full bg-green-100 animate-bounce">
                    <CheckCircle2 className="h-10 w-10 text-green-600" />
                  </div>
                </div>
                <h3 className="text-lg font-bold">Waiting for Admin Distribution</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your evidence has been sent to the System Administrator. Once verified, coins will be distributed to your account.
                </p>
                <Button variant="outline" className="w-full" onClick={() => window.location.reload()}>
                  Refresh Authorization Status
                </Button>
              </div>
            )}
            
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
