
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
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
import { Loader2, CheckCircle, ShieldCheck, FileUp, CheckCircle2 } from 'lucide-react';

const onboardingSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  // Teacher specific
  schoolName: z.string().optional(),
  gradeLevels: z.string().optional(),
  subjects: z.string().optional(),
  qualificationImage: z.string().min(1, 'Professional qualification image is mandatory for teachers'),
  // Admin specific
  adminLevel: z.enum(['superAdmin', 'support', 'contentManager']).optional(),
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
      schoolName: 'KABWATA SECONDARY SCHOOL',
      gradeLevels: '',
      subjects: '',
      qualificationImage: '',
      adminLevel: 'support',
    },
  });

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
      // Update core user record
      await setDoc(doc(firestore, 'users', user.uid), {
        firstName: values.firstName,
        lastName: values.lastName,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      if (userData.role === 'admin') {
        // Initialize Admin Profile
        await setDoc(doc(firestore, 'adminProfiles', user.uid), {
          id: user.uid,
          userId: user.uid,
          adminLevel: values.adminLevel,
          onboardedAt: serverTimestamp(),
          lastActivityAt: serverTimestamp(),
        });
      } else {
        // Initialize Teacher Profile
        await setDoc(doc(firestore, 'teacherProfiles', user.uid), {
          id: user.uid,
          userId: user.uid,
          schoolName: values.schoolName,
          gradeLevelsTaught: values.gradeLevels?.split(',').map(s => s.trim()) || [],
          subjectsTaught: values.subjects?.split(',').map(s => s.trim()) || [],
          qualificationImageDataUri: values.qualificationImage,
          onboardedAt: serverTimestamp(),
        });
      }

      toast({
        title: 'Profile Completed',
        description: `Welcome to EDUGEN! Your ${userData.role} profile is now active.`,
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
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isTeacher = userData?.role === 'teacher';

  return (
    <div className="min-h-screen bg-background p-6 md:p-10 flex flex-col items-center justify-center gap-8">
      <OfficialHeader />
      
      <Card className="w-full max-w-2xl border-none shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            {isTeacher ? <CheckCircle className="h-6 w-6 text-primary" /> : <ShieldCheck className="h-6 w-6 text-accent" />}
            <CardTitle className="text-2xl font-headline font-bold">
              {isTeacher ? 'Teacher Setup' : 'Administrator Onboarding'}
            </CardTitle>
          </div>
          <CardDescription>
            {isTeacher 
              ? 'Configure your teaching context for the 3-6-6-3 competence-based curriculum.'
              : 'Set your administrative access level to manage system resources.'}
          </CardDescription>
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

              {isTeacher ? (
                <>
                  <FormField
                    control={form.control}
                    name="schoolName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>School Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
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
                          <FormLabel>Levels (e.g., Grade 6, Form 2)</FormLabel>
                          <FormControl>
                            <Input placeholder="Grade 6, Form 2" {...field} />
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
                            <Input placeholder="History, Geography" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="qualificationImage"
                    render={() => (
                      <FormItem>
                        <FormLabel>Professional Qualifications (Mandatory)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input 
                              type="file" 
                              accept="image/*" 
                              onChange={handleFileChange}
                              className="cursor-pointer opacity-0 absolute inset-0 z-10"
                            />
                            <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg bg-muted/30 text-muted-foreground transition-colors hover:bg-muted/50">
                              {qualificationBase64 ? (
                                <div className="flex flex-col items-center gap-2">
                                  <div className="p-2 rounded-full bg-green-100">
                                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                                  </div>
                                  <span className="text-sm font-bold text-primary">Qualification Loaded</span>
                                  <span className="text-[10px] opacity-50">Click to change image</span>
                                </div>
                              ) : (
                                <>
                                  <FileUp className="h-8 w-8 mb-2 opacity-50" />
                                  <span className="text-sm font-bold">Upload Certificate / Degree</span>
                                  <span className="text-[10px] opacity-50">JPG, PNG, GIF (Max 1MB suggested)</span>
                                </>
                              )}
                            </div>
                          </div>
                        </FormControl>
                        <FormDescription>
                          You must upload a clear picture of your teaching credentials.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              ) : (
                <FormField
                  control={form.control}
                  name="adminLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Administrative Level</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select Permission Level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="superAdmin">Super Administrator</SelectItem>
                          <SelectItem value="support">System Support</SelectItem>
                          <SelectItem value="contentManager">Content Manager</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <Button type="submit" className={`w-full ${isTeacher ? 'bg-primary' : 'bg-accent'}`} disabled={isLoading}>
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
