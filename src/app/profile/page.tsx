
'use client';

import * as React from 'react';
import { useFirebase, useDoc, useMemoFirebase, useCollection, setDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp, query, collection, where } from 'firebase/firestore';
import { OfficialHeader } from '@/components/official-header';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  User, 
  ShieldCheck, 
  BookOpen, 
  Calendar, 
  School, 
  Mail, 
  Clock,
  Loader2,
  Tag,
  Edit2,
  Save,
  X,
  Image as ImageIcon,
  Eye,
  CheckCircle2,
  FileUp,
  Video,
  MessageSquare,
  Zap,
  StickyNote,
  FileText,
  ClipboardList,
  LayoutGrid,
  ChevronRight,
  CalendarDays,
  GraduationCap,
  Users,
  Search,
  Check
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ZAMBIAN_UNIVERSITIES, ALL_ACADEMIC_OPTIONS } from '@/app/lib/zambian-curriculum';
import { cn } from '@/lib/utils';

const editProfileSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  institutionType: z.enum(['school', 'university']),
  schoolName: z.string().optional(),
  academicLevel: z.string().optional(), // Unified field for learner grade or course
  gradeLevels: z.string().optional(),
  subjects: z.string().optional(),
  qualificationImage: z.string().optional(),
});

export default function ProfilePage() {
  const { user, firestore, isUserLoading } = useFirebase();
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [newImageBase64, setNewImageBase64] = React.useState<string | null>(null);
  const [academicSearch, setAcademicSearch] = React.useState('');
  const [isAcademicOpen, setIsAcademicOpen] = React.useState(false);

  // 1. Memoize References
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const teacherProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'teacherProfiles', user.uid);
  }, [firestore, user]);

  const learnerProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'learnerProfiles', user.uid);
  }, [firestore, user]);

  const adminProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'adminProfiles', user.uid);
  }, [firestore, user]);

  // 2. Fetch Core Data
  const { data: userData, isLoading: profileLoading } = useDoc(userDocRef);
  const { data: teacherData } = useDoc(teacherProfileRef);
  const { data: learnerData } = useDoc(learnerProfileRef);
  const { data: adminData } = useDoc(adminProfileRef);

  // 3. Dependent Hooks
  const assignmentsQuery = useMemoFirebase(() => {
    if (!firestore || !user || !userData) return null;
    const role = userData.role;
    if (role === 'teacher') {
      return query(collection(firestore, 'lessonRequests'), where('teacherId', '==', user.uid));
    } else if (role === 'learner') {
      return query(collection(firestore, 'lessonRequests'), where('learnerId', '==', user.uid));
    }
    return null;
  }, [firestore, user, userData?.role]);

  const { data: assignments, isLoading: assignmentsLoading } = useCollection(assignmentsQuery);

  const form = useForm<z.infer<typeof editProfileSchema>>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      institutionType: 'school',
      schoolName: '',
      academicLevel: '',
      gradeLevels: '',
      subjects: '',
      qualificationImage: '',
    },
  });

  const institutionType = form.watch('institutionType');

  React.useEffect(() => {
    if (isEditing && userData) {
      form.reset({
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        institutionType: userData.institutionType || 'school',
        schoolName: teacherData?.schoolName || learnerData?.schoolName || '',
        academicLevel: learnerData?.gradeLevel || '',
        gradeLevels: teacherData?.gradeLevelsTaught?.join(', ') || '',
        subjects: teacherData?.subjectsTaught?.join(', ') || '',
        qualificationImage: teacherData?.qualificationImageDataUri || '',
      });
      setNewImageBase64(null);
    }
  }, [isEditing, userData, teacherData, learnerData, form]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setNewImageBase64(base64);
        form.setValue('qualificationImage', base64);
      };
      reader.readAsDataURL(file);
    }
  };

  if (isUserLoading || profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const role = userData?.role || 'user';
  const isTeacher = role === 'teacher';
  const isLearner = role === 'learner';
  const isAdmin = role === 'admin';

  async function onSaveProfile(values: z.infer<typeof editProfileSchema>) {
    if (!firestore || !user) return;
    setIsSaving(true);

    try {
      setDocumentNonBlocking(doc(firestore, 'users', user.uid), {
        firstName: values.firstName,
        lastName: values.lastName,
        institutionType: values.institutionType,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      if (isTeacher) {
        setDocumentNonBlocking(doc(firestore, 'teacherProfiles', user.uid), {
          id: user.uid,
          userId: user.uid,
          schoolName: values.schoolName || '',
          institutionType: values.institutionType,
          gradeLevelsTaught: values.gradeLevels?.split(',').map(s => s.trim()).filter(Boolean) || [],
          subjectsTaught: values.subjects?.split(',').map(s => s.trim()).filter(Boolean) || [],
          qualificationImageDataUri: values.qualificationImage || teacherData?.qualificationImageDataUri || '',
          updatedAt: serverTimestamp(),
        }, { merge: true });
      } else if (isLearner) {
        setDocumentNonBlocking(doc(firestore, 'learnerProfiles', user.uid), {
          schoolName: values.schoolName || '',
          institutionType: values.institutionType,
          gradeLevel: values.academicLevel || '',
          updatedAt: serverTimestamp(),
        }, { merge: true });
      }

      toast({
        title: 'Profile Updated',
        description: 'Your professional profile changes have been saved.',
      });
      setIsEditing(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: error.message,
      });
    } finally {
      setIsSaving(false);
    }
  }

  const teacherModules = [
    { title: "Live Classroom", icon: Video, url: "/classroom", color: "text-primary", bg: "bg-primary/5" },
    { title: "Lesson Requests", icon: MessageSquare, url: "/requests", color: "text-emerald-600", bg: "bg-emerald-50" },
    { title: "Weekly Forecast", icon: CalendarDays, url: "/forecast", color: "text-orange-600", bg: "bg-orange-50" },
    { title: "Scheme Builder", icon: BookOpen, url: "/scheme", color: "text-accent", bg: "bg-accent/5" },
    { title: "Lesson Planner", icon: Zap, url: "/lessons", color: "text-primary", bg: "bg-primary/5" },
    { title: "Study Notes", icon: StickyNote, url: "/notes", color: "text-accent", bg: "bg-accent/5" },
    { title: "Test Module", icon: FileText, url: "/tests", color: "text-primary", bg: "bg-primary/5" },
    { title: "Records of Work", icon: ClipboardList, url: "/records", color: "text-orange-600", bg: "bg-orange-50" },
  ];

  const filteredAcademicOptions = ALL_ACADEMIC_OPTIONS.filter(opt => 
    opt.toLowerCase().includes(academicSearch.toLowerCase())
  );

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      <OfficialHeader />

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-1/3 space-y-6">
          <Card className="border-none shadow-lg bg-white overflow-hidden">
            <div className={`h-24 ${isTeacher ? 'bg-primary' : isLearner ? 'bg-emerald-600' : 'bg-accent'}`} />
            <div className="px-6 pb-6 -mt-12 text-center">
              <div className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-white border-4 border-white shadow-xl mb-4">
                {isTeacher ? <GraduationCap className="h-12 w-12 text-primary" /> : isLearner ? <User className="h-12 w-12 text-emerald-600" /> : <ShieldCheck className="h-12 w-12 text-accent" />}
              </div>
              
              {!isEditing ? (
                <>
                  <h2 className="text-2xl font-headline font-bold">
                    {userData?.firstName} {userData?.lastName}
                  </h2>
                  <p className="text-muted-foreground text-sm flex items-center justify-center gap-1 mt-1">
                    <Mail className="h-3 w-3" /> {userData?.email}
                  </p>
                </>
              ) : (
                <div className="space-y-2 mt-4">
                  <Input placeholder="First Name" {...form.register('firstName')} className="text-center h-8" />
                  <Input placeholder="Last Name" {...form.register('lastName')} className="text-center h-8" />
                </div>
              )}

              <div className="mt-4 flex flex-col gap-2">
                <Badge variant={isTeacher ? 'secondary' : 'default'} className="capitalize px-4 py-1 mx-auto">
                  {userData?.institutionType === 'university' ? 'Higher Ed ' : ''}{role === 'teacher' ? 'Certified Teacher' : role === 'learner' ? 'Learner / Student' : 'System Administrator'}
                </Badge>
                
                {(isTeacher || isLearner) && !isEditing && (
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => setIsEditing(true)}>
                    <Edit2 className="h-3 w-3 mr-2" /> Edit Profile
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {(isTeacher || isLearner) && (
            <Card className="border-none shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  {isTeacher ? <Users className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
                  {isTeacher ? 'Assigned Students' : 'Assigned Teachers'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {assignmentsLoading ? (
                  <div className="p-4 text-center"><Loader2 className="h-4 w-4 animate-spin mx-auto opacity-20" /></div>
                ) : assignments && assignments.length > 0 ? (
                  <div className="divide-y">
                    {assignments.map((req) => (
                      <div key={req.id} className="p-4 space-y-1">
                        <p className="text-xs font-black uppercase text-primary">{req.topic}</p>
                        <p className="text-sm font-bold">
                          {isTeacher ? `Student: ${req.learnerName}` : `Teacher: ${req.teacherName || 'Awaiting Selection'}`}
                        </p>
                        <Badge variant="outline" className="text-[9px] uppercase font-black px-2 h-4">
                          {req.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center opacity-30">
                    <p className="text-[10px] font-black uppercase">No Active Missions</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex-1 space-y-6">
          <Card className="border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {isTeacher ? <BookOpen className="h-6 w-6 text-primary" /> : isLearner ? <User className="h-6 w-6 text-emerald-600" /> : <ShieldCheck className="h-6 w-6 text-accent" />}
                  {isTeacher ? 'Teaching Portfolio' : isLearner ? 'Academic Profile' : 'Administrative Profile'}
                </CardTitle>
                <CardDescription>
                  Detailed {isTeacher ? 'professional' : isLearner ? 'academic' : 'administrative'} context.
                </CardDescription>
              </div>
              {isEditing && (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                    <X className="h-4 w-4 mr-1" /> Cancel
                  </Button>
                  <Button size="sm" onClick={form.handleSubmit(onSaveProfile)} disabled={isSaving}>
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
                    Save Changes
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-8">
              {(isTeacher || isLearner) ? (
                <Form {...form}>
                  <form className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                            <Tag className="h-3 w-3" /> Education Level
                          </p>
                          {isEditing ? (
                            <FormField control={form.control} name="institutionType" render={({ field }) => (
                              <FormItem>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl><SelectTrigger className="h-9"><SelectValue /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="school">Primary / Secondary (3-6-6-3)</SelectItem>
                                    <SelectItem value="university">University / College</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )} />
                          ) : (
                            <p className="text-lg font-bold capitalize">
                              {userData?.institutionType === 'university' ? 'University / College' : 'Primary / Secondary (3-6-6-3)'}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                            <School className="h-3 w-3" /> {institutionType === 'school' ? 'Station' : 'University'}
                          </p>
                          {isEditing ? (
                            institutionType === 'university' ? (
                              <FormField control={form.control} name="schoolName" render={({ field }) => (
                                <FormItem>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger className="h-9"><SelectValue placeholder="Select Institution" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                      {ZAMBIAN_UNIVERSITIES.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </FormItem>
                              )} />
                            ) : (
                              <Input {...form.register('schoolName')} placeholder="School Name" className="h-9" />
                            )
                          ) : (
                            <p className="text-lg font-bold">{(isTeacher ? teacherData?.schoolName : learnerData?.schoolName) || 'Not Specified'}</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                          <Calendar className="h-3 w-3" /> Joined Portal
                        </p>
                        <p className="text-lg font-bold">
                          {userData?.createdAt?.toDate ? userData.createdAt.toDate().toLocaleDateString() : 'Pending'}
                        </p>
                      </div>
                    </div>

                    {isTeacher && (
                      <>
                        <div className="space-y-3">
                          <p className="text-xs font-bold text-muted-foreground uppercase">Assigned Grade Levels</p>
                          {isEditing ? (
                            <Input {...form.register('gradeLevels')} placeholder="e.g. Grade 6, Form 2" />
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {teacherData?.gradeLevelsTaught?.map((level: string) => (
                                <Badge key={level} variant="outline" className="border-primary/20 text-primary font-bold">
                                  {level}
                                </Badge>
                              )) || <span className="text-sm italic">No levels assigned</span>}
                            </div>
                          )}
                        </div>

                        <div className="space-y-3">
                          <p className="text-xs font-bold text-muted-foreground uppercase">Subject Qualifications</p>
                          {isEditing ? (
                            <Input {...form.register('subjects')} placeholder="e.g. History, Geography" />
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {teacherData?.subjectsTaught?.map((subject: string) => (
                                <Badge key={subject} className="bg-primary/10 text-primary border-none">
                                  {subject}
                                </Badge>
                              )) || <span className="text-sm italic">No subjects listed</span>}
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {isLearner && (
                      <div className="space-y-3">
                        <p className="text-xs font-bold text-muted-foreground uppercase">Current Grade / Course</p>
                        {isEditing ? (
                          <FormField
                            control={form.control}
                            name="academicLevel"
                            render={({ field }) => (
                              <FormItem className="flex flex-col">
                                <Popover open={isAcademicOpen} onOpenChange={setIsAcademicOpen}>
                                  <PopoverTrigger asChild>
                                    <FormControl>
                                      <Button
                                        variant="outline"
                                        role="combobox"
                                        className={cn(
                                          "w-full justify-between font-bold",
                                          !field.value && "text-muted-foreground"
                                        )}
                                      >
                                        {field.value
                                          ? ALL_ACADEMIC_OPTIONS.find(
                                              (opt) => opt === field.value
                                            )
                                          : "Select academic level or course..."}
                                        <ChevronRight className="ml-2 h-4 w-4 shrink-0 rotate-90 opacity-50" />
                                      </Button>
                                    </FormControl>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                                    <div className="flex items-center border-b px-3">
                                      <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                                      <input
                                        className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                        placeholder="Search grades or courses..."
                                        value={academicSearch}
                                        onChange={(e) => setAcademicSearch(e.target.value)}
                                      />
                                    </div>
                                    <ScrollArea className="h-[300px]">
                                      <div className="p-1">
                                        {filteredAcademicOptions.length === 0 ? (
                                          <p className="py-6 text-center text-sm text-muted-foreground">No matches found.</p>
                                        ) : (
                                          filteredAcademicOptions.map((opt) => (
                                            <div
                                              key={opt}
                                              className={cn(
                                                "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-medium",
                                                field.value === opt && "bg-accent text-accent-foreground"
                                              )}
                                              onClick={() => {
                                                form.setValue("academicLevel", opt);
                                                setIsAcademicOpen(false);
                                              }}
                                            >
                                              <Check
                                                className={cn(
                                                  "mr-2 h-4 w-4",
                                                  field.value === opt ? "opacity-100" : "opacity-0"
                                                )}
                                              />
                                              {opt}
                                            </div>
                                          ))
                                        )}
                                      </div>
                                    </ScrollArea>
                                  </PopoverContent>
                                </Popover>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none px-4 py-1 text-lg font-black">
                            {learnerData?.gradeLevel || 'Form 1'}
                          </Badge>
                        )}
                      </div>
                    )}

                    {isTeacher && (
                      <div className="pt-6 border-t">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4" /> Professional Credentials
                          </h4>
                          {!isEditing && teacherData?.qualificationImageDataUri && (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="h-8 gap-2">
                                  <Eye className="h-3.5 w-3.5" /> View Certificate
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl">
                                <DialogHeader>
                                  <DialogTitle>Verified Teaching Qualification</DialogTitle>
                                </DialogHeader>
                                <div className="aspect-auto max-h-[70vh] overflow-auto bg-muted rounded-lg flex items-center justify-center p-4">
                                  <img src={teacherData.qualificationImageDataUri} alt="Qualification" className="max-w-full rounded shadow-lg" />
                                </div>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                        
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="relative group">
                              <Input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleFileChange}
                                className="cursor-pointer opacity-0 absolute inset-0 z-10 h-full"
                              />
                              <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg bg-muted/30 text-muted-foreground transition-all hover:bg-muted/50 hover:border-primary/50">
                                {newImageBase64 || teacherData?.qualificationImageDataUri ? (
                                  <div className="flex flex-col items-center gap-2">
                                    <div className="p-2 rounded-full bg-green-100">
                                      <CheckCircle2 className="h-6 w-6 text-green-600" />
                                    </div>
                                    <span className="text-sm font-bold text-primary">
                                      {newImageBase64 ? 'New Credential Ready' : 'Existing Credential Kept'}
                                    </span>
                                    <span className="text-[10px] opacity-50 uppercase font-black">Click area to change image</span>
                                  </div>
                                ) : (
                                  <>
                                    <FileUp className="h-8 w-8 mb-2 opacity-50" />
                                    <span className="text-sm font-bold">Update Certificate / Degree</span>
                                    <span className="text-[10px] opacity-50 uppercase font-black">JPG, PNG allowed</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          !teacherData?.qualificationImageDataUri ? (
                            <div className="p-8 border-2 border-dashed rounded-xl bg-destructive/5 text-center space-y-2">
                              <ImageIcon className="h-8 w-8 mx-auto text-destructive opacity-30" />
                              <p className="text-sm font-bold text-destructive">Missing Professional Qualification</p>
                              <p className="text-xs text-muted-foreground">Please update your profile to include a mandatory image of your degree or certification.</p>
                            </div>
                          ) : (
                            <div className="flex items-center gap-4 p-4 rounded-xl bg-green-50 border border-green-100">
                              <div className="h-16 w-16 rounded border bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                                <img src={teacherData.qualificationImageDataUri} alt="Thumbnail" className="object-cover h-full w-full" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-bold text-green-700">Credential Verified</p>
                                <p className="text-[10px] text-green-600 uppercase font-black">Secure System Record</p>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {!isEditing && isTeacher && (
                      <div className="pt-8 border-t space-y-6">
                        <div className="flex items-center gap-2">
                          <LayoutGrid className="h-5 w-5 text-primary" />
                          <h4 className="text-sm font-black uppercase tracking-widest text-foreground">Professional Toolkit</h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {teacherModules.map((mod) => (
                            <Link key={mod.title} href={mod.url}>
                              <div className="flex items-center justify-between p-4 rounded-xl border bg-white hover:bg-muted/50 transition-all group">
                                <div className="flex items-center gap-3">
                                  <div className={`p-2 rounded-lg ${mod.bg}`}><mod.icon className={`h-4 w-4 ${mod.color}`} /></div>
                                  <span className="text-xs font-bold">{mod.title}</span>
                                </div>
                                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </form>
                </Form>
              ) : isAdmin ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                        <ShieldCheck className="h-3 w-3" /> Admin Level
                      </p>
                      <p className="text-lg font-bold capitalize">{adminData?.adminLevel || 'Support'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                        <Clock className="h-3 w-3" /> Last Active
                      </p>
                      <p className="text-lg font-bold">
                        {adminData?.lastActivityAt?.toDate ? adminData.lastActivityAt.toDate().toLocaleDateString() : 'Unknown'}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-accent/5 rounded-xl border border-accent/10 space-y-2">
                    <h4 className="text-sm font-bold text-accent uppercase tracking-wider">Access Scope</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      As a <span className="font-bold text-accent">{adminData?.adminLevel}</span>, you have permissions to manage system-wide settings, audit user activities, and oversee content quality across all 3-6-6-3 modules.
                    </p>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
