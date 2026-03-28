
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useFirebase, setDocumentNonBlocking } from '@/firebase';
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
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { OfficialHeader } from '@/components/official-header';
import { toast } from '@/hooks/use-toast';
import { 
  Loader2, 
  LogIn, 
  UserPlus, 
  GraduationCap, 
  User,
  Zap,
  Video,
  BookOpen,
  Sparkles,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  FileText
} from 'lucide-react';
import Link from 'next/link';

const authSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['teacher', 'learner']).optional(),
});

type AuthValues = z.infer<typeof authSchema>;

const features = [
  {
    title: "AI Lesson Planning",
    desc: "Generate detailed competence-based lesson plans in seconds, fully aligned with the 3-6-6-3 structure.",
    icon: Zap,
    color: "text-primary",
    bg: "bg-primary/5"
  },
  {
    title: "Live Virtual Classroom",
    desc: "Broadcast high-quality live lessons with integrated screen sharing and student interaction tools.",
    icon: Video,
    color: "text-blue-600",
    bg: "bg-blue-50"
  },
  {
    title: "Curriculum Intelligence",
    desc: "Automated scheme of work designer for term-long strategic pacing and alignment.",
    icon: BookOpen,
    color: "text-accent",
    bg: "bg-accent/5"
  },
  {
    title: "24/7 Learning Assistant",
    desc: "Students gain access to an AI academic tutor trained on the Zambian national curriculum.",
    icon: Sparkles,
    color: "text-emerald-600",
    bg: "bg-emerald-50"
  },
  {
    title: "Lesson Marketplace",
    desc: "Connect students needing specific help with certified teachers ready to deliver targeted missions.",
    icon: MessageSquare,
    color: "text-orange-600",
    bg: "bg-orange-50"
  },
  {
    title: "Official Exam Generator",
    desc: "Build professional assessment item banks and test papers using Bloom's Taxonomy.",
    icon: ShieldCheck,
    color: "text-primary",
    bg: "bg-primary/5"
  }
];

export default function LoginPage() {
  const router = useRouter();
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const form = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: '', password: '', role: 'teacher' },
  });

  async function handleSignIn(values: AuthValues) {
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);
      router.push('/');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Sign In Failed',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignUp(values: AuthValues) {
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const newUser = userCredential.user;

      setDocumentNonBlocking(doc(firestore, 'users', newUser.uid), {
        id: newUser.uid,
        email: values.email,
        role: values.role || 'teacher',
        isActive: true,
        teachingCoins: values.role === 'teacher' ? 50 : 0,
        learningCoins: values.role === 'learner' ? 50 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });

      router.push('/onboarding');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Account Creation Failed',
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
    <div className="min-h-screen bg-background p-6 md:p-10 flex flex-col items-center justify-start gap-12 overflow-y-auto">
      <OfficialHeader />
      
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Capabilities Showcase */}
        <div className="lg:col-span-7 space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
          <div className="flex items-center gap-4">
            <div className="space-y-1">
              <h2 className="text-4xl font-headline font-black text-primary tracking-tight">
                ZAM-LEARN
              </h2>
              <p className="text-muted-foreground text-lg italic">
                One Portal. Total Academic Control.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, i) => (
              <Card key={i} className="border-none shadow-md bg-white edu-card-hover group">
                <CardContent className="p-6 flex gap-4">
                  <div className={`p-3 rounded-xl ${feature.bg} shrink-0 h-fit transition-transform group-hover:scale-110`}>
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-black text-sm uppercase tracking-widest">{feature.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex-1 p-6 bg-primary/5 rounded-3xl border border-primary/10 flex items-center gap-6">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 w-10 rounded-full border-2 border-white bg-muted overflow-hidden">
                    <img src={`https://picsum.photos/seed/${i+50}/100/100`} alt="User" />
                  </div>
                ))}
              </div>
              <div className="text-sm font-bold text-primary flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> 
                Join 500+ educators today.
              </div>
            </div>
            
            <Link href="/guide" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full h-auto py-6 px-8 border-2 border-primary/20 hover:bg-primary/5 gap-3">
                <FileText className="h-6 w-6 text-primary" />
                <div className="text-left">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">New User?</p>
                  <p className="text-sm font-black uppercase text-primary">Portal User Manual (PDF)</p>
                </div>
              </Button>
            </Link>
          </div>
        </div>

        {/* Auth Section */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end animate-in fade-in slide-in-from-right-4 duration-700">
          <Card className="w-full max-w-md border-none shadow-2xl bg-white relative">
            <div className="absolute -top-4 -right-4 h-12 w-12 bg-accent rounded-full flex items-center justify-center text-white shadow-xl z-10 animate-bounce">
              <Zap className="h-6 w-6" />
            </div>
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-3xl font-headline font-black uppercase tracking-tighter">Secure Access</CardTitle>
              <CardDescription>Enter your credentials to enter the workspace.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-8 bg-muted/50 p-1 h-12 rounded-xl">
                  <TabsTrigger value="login" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold">LOGIN</TabsTrigger>
                  <TabsTrigger value="signup" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold">SIGN UP</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="space-y-4">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSignIn)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Email Address</FormLabel>
                            <FormControl>
                              <Input placeholder="email@example.zm" {...field} className="bg-muted/30 border-none h-12" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Password</FormLabel>
                            <FormControl>
                              <Input type="password" {...field} className="bg-muted/30 border-none h-12" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full h-14 bg-primary text-lg font-black shadow-xl shadow-primary/20" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <LogIn className="mr-2 h-5 w-5" />}
                        ENTER PORTAL
                      </Button>
                    </form>
                  </Form>
                </TabsContent>

                <TabsContent value="signup" className="space-y-4">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSignUp)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Email Address</FormLabel>
                            <FormControl>
                              <Input placeholder="email@example.zm" {...field} className="bg-muted/30 border-none h-12" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">New Password</FormLabel>
                            <FormControl>
                              <Input type="password" {...field} className="bg-muted/30 border-none h-12" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="role"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">I am joining as a...</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-muted/30 border-none h-12">
                                  <SelectValue placeholder="Select access role" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="teacher">
                                  <div className="flex items-center gap-2 font-bold py-1">
                                    <GraduationCap className="h-4 w-4 text-primary" />
                                    <span>Certified Teacher</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="learner">
                                  <div className="flex items-center gap-2 font-bold py-1">
                                    <User className="h-4 w-4 text-emerald-600" />
                                    <span>Learner / Student</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button type="submit" className="w-full h-14 bg-accent hover:bg-accent/90 text-lg font-black shadow-xl shadow-accent/20" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <UserPlus className="mr-2 h-5 w-5" />}
                        CREATE ACCOUNT
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 border-t pt-6">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest text-center">
                Official ZAM-LEARN Portal - Ministry of Education
              </p>
              <div className="flex justify-center gap-4 opacity-30">
                <div className="h-6 w-px bg-muted-foreground" />
                <span className="text-[8px] font-bold">SECURE SSL</span>
                <div className="h-6 w-px bg-muted-foreground" />
                <span className="text-[8px] font-bold">3-6-6-3 READY</span>
                <div className="h-6 w-px bg-muted-foreground" />
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
