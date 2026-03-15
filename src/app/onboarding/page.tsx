
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useFirebase, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { OfficialHeader } from '@/components/official-header';
import { toast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, ShieldCheck, FileUp, CheckCircle2, User, GraduationCap } from 'lucide-react';
import { ZAMBIAN_GRADES } from '@/app/lib/zambian-curriculum';

const onboardingSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  schoolName: z.string().optional(),
  gradeLevels: z.string().optional(),
  subjects: z.string().optional(),
  qualificationImage: z.string().optional(),
  adminLevel: z.enum(['superAdmin', 'support', 'contentManager']).optional(),
  learnerGrade: z.string().optional(),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export default function OnboardingPage() {
  const router = useRouter();
  const { firestore, user, isUserLoading } = useFirebase();
  const [isLoading, setIsLoading] = React.useState(false);
  const [qualificationBase64, setQualificationBase64] = React.useState<string | null>(null);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);

  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      schoolName: '',
      gradeLevels: '',
      subjects: '',
      qualificationImage: '',
      adminLevel: 'support',
      learnerGrade: 'Form 1',
    },
  });

  const role = userData?.role;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setQualificationBase64(base64);
        form.setValue('qualificationImage', base64);
      };
      reader.readAsDataURL(file);
    }
  };

  async function onSubmit(values: OnboardingValues) {
    if (!user || !userData) return;

    setIsLoading(true);

    try {
      setDocumentNonBlocking(doc(firestore, 'users', user.uid), {
        firstName: values.firstName,
        lastName: values.lastName,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      if (role === 'admin') {
        setDocumentNonBlocking(doc(firestore, 'adminProfiles', user.uid), {
          id: user.uid,
          userId: user.uid,
          adminLevel: values.adminLevel || 'support',
          onboardedAt: serverTimestamp(),
        }, { merge: true });
      } else if (role === 'teacher') {
        setDocumentNonBlocking(doc(firestore, 'teacherProfiles', user.uid), {
          id: user.uid,
          userId: user.uid,
          schoolName: values.schoolName || 'NOT SPECIFIED',
          qualificationImageDataUri: values.qualificationImage || '',
          onboardedAt: serverTimestamp(),
        }, { merge: true });
      } else if (role === 'learner') {
        setDocumentNonBlocking(doc(firestore, 'learnerProfiles', user.uid), {
          id: user.uid,
          userId: user.uid,
          schoolName: values.schoolName || 'NOT SPECIFIED',
          gradeLevel: values.learnerGrade || 'Form 1',
          onboardedAt: serverTimestamp(),
        }, { merge: true });
      }

      toast({
        title: 'Profile Completed',
        description: `Welcome to ZAM-LEARN! Your ${role} profile is now active.`,
      });

      router.push('/');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Onboarding Failed',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  }

  if (isUserLoading || profileLoading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-screen bg-background p-6 md:p-10 flex flex-col items-center justify-center gap-8">
      <OfficialHeader />
      <Card className="w-full max-w-2xl border-none shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            {role === 'teacher' && <GraduationCap className="h-6 w-6 text-primary" />}
            {role === 'learner' && <User className="h-6 w-6 text-emerald-600" />}
            {role === 'admin' && <ShieldCheck className="h-6 w-6 text-accent" />}
            <CardTitle className="text-2xl font-headline font-bold">Setup Profile</CardTitle>
          </div>
          <CardDescription>Complete your professional or academic details to access the portal.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="firstName" render={({ field }) => (
                  <FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="lastName" render={({ field }) => (
                  <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Phiri" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              {role === 'teacher' && (
                <>
                  <FormField control={form.control} name="schoolName" render={({ field }) => (
                    <FormItem><FormLabel>Current Station (School)</FormLabel><FormControl><Input placeholder="Kabwata Secondary" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="space-y-3">
                    <FormLabel>Teaching Credentials (Certificate/Degree Image)</FormLabel>
                    <div className="relative group">
                      <input type="file" accept="image/*" onChange={handleFileChange} className="cursor-pointer opacity-0 absolute inset-0 z-10 h-full w-full" />
                      <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg bg-muted/30 hover:bg-muted/50 transition-all">
                        {qualificationBase64 ? <CheckCircle2 className="h-8 w-8 text-green-600" /> : <FileUp className="h-8 w-8 opacity-50" />}
                        <span className="text-sm font-bold mt-2">{qualificationBase64 ? 'Document Ready' : 'Upload Qualification'}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {role === 'learner' && (
                <>
                  <FormField control={form.control} name="learnerGrade" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Current Grade/Form</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select Grade" /></SelectTrigger></FormControl>
                        <SelectContent>{ZAMBIAN_GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="schoolName" render={({ field }) => (
                    <FormItem><FormLabel>Your School (Optional)</FormLabel><FormControl><Input placeholder="e.g. Hillcrest National" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </>
              )}

              {role === 'admin' && (
                <FormField control={form.control} name="adminLevel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Administrative Scope</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select Scope" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="superAdmin">Super Admin</SelectItem>
                        <SelectItem value="support">Technical Support</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              )}

              <Button type="submit" className="w-full h-12 text-lg font-bold bg-primary" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" /> : <CheckCircle className="mr-2 h-5 w-5" />}
                Access Portal
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
