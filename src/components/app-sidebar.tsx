
"use client"

import * as React from "react"
import {
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  Zap,
  LogIn,
  LogOut,
  UserCog,
  FileText,
  User,
  StickyNote,
  Video,
  Sparkles,
  MessageSquare,
  CalendarDays,
  Download,
  Smartphone,
  GraduationCap,
  Search,
  Share,
  CheckCircle2
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useFirebase, useDoc, useMemoFirebase } from "@/firebase"
import { signOut } from "firebase/auth"
import { doc } from "firebase/firestore"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarGroup,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { toast } from "@/hooks/use-toast"

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { auth, user, firestore } = useFirebase()
  const [deferredPrompt, setDeferredPrompt] = React.useState<any>(null);
  const [isIOS, setIsIOS] = React.useState(false);
  const [isStandalone, setIsStandalone] = React.useState(false);

  // CRITICAL: Do not show the sidebar (Dashboard module etc) on Login, Onboarding or Guide screens
  const isExemptPath = pathname === '/login' || pathname === '/onboarding' || pathname === '/guide';

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData } = useDoc(userDocRef);
  const role = userData?.role || 'user';
  const isAdmin = role === 'admin';
  const isUniversity = userData?.institutionType === 'university';

  // PWA Installation Logic
  React.useEffect(() => {
    // Detect if already installed/standalone
    const checkStandalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true);
    setIsStandalone(checkStandalone);

    // Detect iOS
    const isIOSDevice = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (isStandalone) {
      toast({ title: "App Active", description: "ZAM-LEARN is already running as a standalone application." });
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        toast({ title: "Installation Started", description: "ZAM-LEARN is being added to your device." });
      }
    } else if (isIOS) {
      toast({
        title: "iOS Installation Guide",
        description: "Tap the 'Share' icon in Safari and select 'Add to Home Screen' to install ZAM-LEARN.",
      });
    } else {
      toast({
        title: "Installation Status",
        description: "To install, use the browser menu or check if ZAM-LEARN is already in your app list.",
      });
    }
  };

  if (isExemptPath) return null;

  const schoolTeacherItems = [
    { title: "Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Live Classroom", icon: Video, url: "/classroom" },
    { title: "Lesson Requests", icon: MessageSquare, url: "/requests" },
    { title: "Weekly Forecast", icon: CalendarDays, url: "/forecast" },
    { title: "Scheme Builder", icon: BookOpen, url: "/scheme" },
    { title: "Lesson Planner", icon: Zap, url: "/lessons" },
    { title: "Study Notes", icon: StickyNote, url: "/notes" },
    { title: "Test Module", icon: FileText, url: "/tests" },
    { title: "Records of Work", icon: ClipboardList, url: "/records" },
  ];

  const universityLecturerItems = [
    { title: "Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Live Sessions", icon: Video, url: "/classroom" },
    { title: "Course Requests", icon: MessageSquare, url: "/requests" },
    { title: "Assessment Hub", icon: FileText, url: "/tests" },
    { title: "Academic Notes", icon: StickyNote, url: "/notes" },
  ];

  const schoolLearnerItems = [
    { title: "Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Learning Assistant", icon: Sparkles, url: "/assistant" },
    { title: "Request Lesson", icon: MessageSquare, url: "/requests" },
    { title: "Virtual Class", icon: Video, url: "/classroom" },
    { title: "Study Archive", icon: BookOpen, url: "/notes" },
  ];

  const universityLearnerItems = [
    { title: "Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Assignment Assistant", icon: GraduationCap, url: "/assignment-assistant" },
    { title: "Research Assistant", icon: Search, url: "/research-assistant" },
    { title: "Request Class", icon: MessageSquare, url: "/requests" },
    { title: "Virtual Hall", icon: Video, url: "/classroom" },
    { title: "Course Materials", icon: BookOpen, url: "/notes" },
  ];

  const adminItems = [
    { title: "System Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Admin Center", icon: ShieldCheck, url: "/admin" },
    { title: "User Management", icon: UserCog, url: "/admin" },
  ];

  let menuItems = schoolTeacherItems;
  if (isAdmin) {
    menuItems = adminItems;
  } else if (role === 'learner') {
    menuItems = isUniversity ? universityLearnerItems : schoolLearnerItems;
  } else {
    menuItems = isUniversity ? universityLecturerItems : schoolTeacherItems;
  }

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/login')
  }

  return (
    <Sidebar variant="inset" collapsible="icon" className="print:hidden">
      <SidebarHeader className="h-16 flex items-center px-4">
        <div className="flex items-center gap-2">
          <span className="font-headline font-bold text-xl tracking-tight group-data-[collapsible=icon]:hidden text-primary">
            ZAM-LEARN
          </span>
        </div>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarMenu className="px-2 mt-4">
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild isActive={pathname === item.url} tooltip={item.title}>
                <Link href={item.url}>
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname === '/profile'} tooltip="My Profile" className="mt-2">
              <Link href="/profile">
                <User className="h-5 w-5" />
                <span className="font-medium">My Profile</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarGroup className="mt-auto group-data-[collapsible=icon]:hidden">
          <div className="px-2 py-4">
            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                {isStandalone ? <CheckCircle2 className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
                <span className="text-[10px] font-black uppercase tracking-widest">
                  {isStandalone ? 'App Installed' : 'Mobile Portal'}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                {isStandalone 
                  ? 'You are using the official standalone version of ZAM-LEARN.' 
                  : 'Install ZAM-LEARN on your device for a full native experience.'}
              </p>
              {!isStandalone && (
                <Button 
                  size="sm" 
                  className="w-full h-8 text-[9px] font-black uppercase tracking-widest bg-primary" 
                  variant="default"
                  onClick={handleInstallApp}
                >
                  {isIOS ? <Share className="h-3 w-3 mr-1" /> : <Download className="h-3 w-3 mr-1" />}
                  {isIOS ? 'How to Install' : 'Download / Install'}
                </Button>
              )}
            </div>
          </div>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter>
        <SidebarMenu className="px-2 pb-4">
          {user ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 p-2 group-data-[collapsible=icon]:hidden">
                <Avatar className="h-8 w-8 border border-primary/20">
                  <AvatarFallback className="bg-primary text-white text-xs">{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold truncate">{user.email}</span>
                  <span className="text-[10px] text-muted-foreground capitalize font-medium">
                    {isUniversity ? 'Uni ' : ''}{role}
                  </span>
                </div>
              </div>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={handleLogout} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                  <LogOut className="h-5 w-5" />
                  <span>Log Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </div>
          ) : (
            <SidebarMenuItem>
              <SidebarMenuButton asChild><Link href="/login"><LogIn className="h-5 w-5" /><span>Sign In</span></Link></SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
