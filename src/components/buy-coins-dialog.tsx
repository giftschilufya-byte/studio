
'use client';

import * as React from 'react';
import { useFirebase, useDoc, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { doc, collection, serverTimestamp } from 'firebase/firestore';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { 
  Loader2, 
  Coins, 
  Send, 
  FileUp, 
  CheckCircle2, 
  CreditCard,
  ShieldCheck
} from 'lucide-react';

interface BuyCoinsDialogProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function BuyCoinsDialog({ trigger, open, onOpenChange }: BuyCoinsDialogProps) {
  const { user, firestore } = useFirebase();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [proofBase64, setProofBase64] = React.useState<string | null>(null);
  const [internalOpen, setInternalOpen] = React.useState(false);

  const isDialogOpen = open !== undefined ? open : internalOpen;
  const handleOpenChange = onOpenChange !== undefined ? onOpenChange : setInternalOpen;

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData } = useDoc(userDocRef);

  const isLearner = userData?.role === 'learner';
  const coinLabel = isLearner ? "Learning Coins" : "Teaching Coins";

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

  const handleSendProof = () => {
    if (!firestore || !user || !proofBase64 || !message) {
      toast({
        variant: 'destructive',
        title: 'Incomplete Submission',
        description: 'Please provide both a transaction narrative and proof attachment.',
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
      toast({
        title: 'Top-up Request Sent',
        description: `Evidence for ${coinLabel} has been submitted for admin verification.`,
      });
      handleOpenChange(false);
      setMessage('');
      setProofBase64(null);
    }).finally(() => {
      setIsSubmitting(false);
    });
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-accent" />
            Top-up {coinLabel}
          </DialogTitle>
          <DialogDescription>
            Submit proof of payment to the system administrator to distribute more coins to your portal account.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="p-4 bg-primary/5 rounded-xl border border-primary/10 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Portal Rate</p>
              <p className="text-sm font-bold">30 {coinLabel} per Distribution</p>
            </div>
            <CreditCard className="h-8 w-8 text-primary opacity-20" />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-primary tracking-widest">Payment Narrative</label>
              <Textarea 
                placeholder="Enter Transaction ID or your Full Name used for payment..."
                className="text-xs resize-none h-24"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-primary tracking-widest">Attachment</label>
              <div className="relative">
                <Input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange}
                  className="cursor-pointer opacity-0 absolute inset-0 z-10 h-full"
                />
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg bg-muted/30 text-muted-foreground transition-all hover:bg-muted/50">
                  {proofBase64 ? (
                    <div className="flex flex-col items-center gap-2 text-primary">
                      <CheckCircle2 className="h-8 w-8" />
                      <span className="text-xs font-bold uppercase">Evidence Loaded</span>
                    </div>
                  ) : (
                    <>
                      <FileUp className="h-8 w-8 mb-2 opacity-30" />
                      <span className="text-xs font-bold uppercase">Attach Payment Receipt</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button 
            className="bg-primary gap-2" 
            onClick={handleSendProof}
            disabled={isSubmitting || !proofBase64 || !message}
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Request Coins
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
