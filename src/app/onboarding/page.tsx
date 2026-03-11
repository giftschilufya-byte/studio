
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { OfficialHeader } from '@/components/official-header';
import { toast } from '@/hooks/use-toast';
import { Loader2, CheckCircle } from 'lucide-react';

const onboardingSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  schoolName: z.string().min(2, 'School name is required'),
  gradeLevels: z.string().describe('e.g., Grade 8, Grade 9'),
  subjects: z.string().describe('e.g., Mathematics, Physics'),
});

export default function OnboardingPage() {
  const router = useRouter();
  const { firestore, user, isUserLoading } = useFirebase();
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const form = useForm<z.infer<typeof onboardingSchema>>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      schoolName: 'KABWATA SECONDARY SCHOOL',
      gradeLevels: '',
      subjects: '',
    },
  });

  async function onSubmit(values: z.infer<typeof onboardingSchema>) {
    if (!user) return;
    setIsLoading(true);

    try {
      // Update the base User profile with names
      await setDoc(doc(firestore, 'users', user.uid), {
        firstName: values.firstName,
        lastName: values.lastName,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      // Create the Teacher Profile
      await setDoc(doc(firestore, 'teacherProfiles', user.uid), {
        userId: user.uid,
        schoolName: values.schoolName,
        gradeLevelsTaught: values.gradeLevels.split(',').map(s => s.trim()),
        subjectsTaught: values.subjects.split(',').map(s => s.trim()),
        onboardedAt: serverTimestamp(),
      });

      toast({
        title: 'Profile Completed',
        description: 'Welcome to EDUGEN! Your teacher profile is ready.',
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

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 md:p-10 flex flex-col items-center justify-center gap-8">
      <OfficialHeader />
      
      <Card className="w-full max-w-2xl border-none shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline font-bold">Complete Your Profile</CardTitle>
          <CardDescription>Tell us more about your teaching context to personalize your experience.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Phiri" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="schoolName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>School Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormDescription>The official name of your educational institution.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="gradeLevels"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Grade Levels</FormLabel>
                      <FormControl>
                        <Input placeholder="Grade 8, Grade 9" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subjects"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subjects</FormLabel>
                      <FormControl>
                        <Input placeholder="Mathematics, Physics" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button type="submit" className="w-full bg-primary" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                Complete Onboarding
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
