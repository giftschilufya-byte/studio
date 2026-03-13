"use client"

import * as React from "react"
import {
  BookOpen,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  Settings,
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
  CalendarDays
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
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { auth, user, firestore } = useFirebase()

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData } = useDoc(userDocRef);
  const role = userData?.role || 'user';
  const isAdmin = role === 'admin';

  const teacherItems = [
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

  const learnerItems = [
    { title: "Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Learning Assistant", icon: Sparkles, url: "/assistant" },
    { title: "Request Lesson", icon: MessageSquare, url: "/requests" },
    { title: "Virtual Class", icon: Video, url: "/classroom" },
    { title: "Study Archive", icon: BookOpen, url: "/notes" },
  ];

  const adminItems = [
    { title: "System Dashboard", icon: LayoutDashboard, url: "/" },
    { title: "Admin Center", icon: ShieldCheck, url: "/admin" },
    { title: "User Management", icon: UserCog, url: "/admin" },
  ];

  const menuItems = isAdmin ? adminItems : (role === 'learner' ? learnerItems : teacherItems);

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/login')
  }

  return (
    <Sidebar variant="inset" collapsible="icon" className="print:hidden">
      <SidebarHeader className="h-16 flex items-center px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <Zap className="h-5 w-5" />
          </div>
          <span className="font-headline font-bold text-xl tracking-tight group-data-[collapsible=icon]:hidden">
            EDUGEN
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
          
          {isAdmin && pathname !== '/admin' && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/admin'} tooltip="Administration" className="text-accent hover:text-accent font-bold mt-4">
                <Link href="/admin">
                  <ShieldCheck className="h-5 w-5" />
                  <span className="font-medium">Root Access</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu className="px-2 pb-4">
          {user ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 p-2 group-data-[collapsible=icon]:hidden">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-white text-xs">{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold truncate">{user.email}</span>
                  <span className="text-[10px] text-muted-foreground capitalize">{role}</span>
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
