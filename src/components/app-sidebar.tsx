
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
  UserCog
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useFirebase } from "@/firebase"
import { signOut } from "firebase/auth"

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
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const baseMenuItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    url: "/",
  },
  {
    title: "Scheme Builder",
    icon: BookOpen,
    url: "/scheme",
  },
  {
    title: "Lesson Planner",
    icon: Zap,
    url: "/lessons",
  },
  {
    title: "Weekly Forecast",
    icon: Calendar,
    url: "/forecast",
  },
  {
    title: "Records of Work",
    icon: ClipboardList,
    url: "/records",
  },
  {
    title: "Exam Assistant",
    icon: ShieldCheck,
    url: "/assessments",
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { auth, user, isUserLoading, firestore } = useFirebase()
  const [userRole, setUserRole] = React.useState<string | null>(null)

  React.useEffect(() => {
    // Basic role check if user exists
    if (user) {
      // In a real app, we'd fetch the doc, but for the sidebar we'll rely on local state or simpler check
      // For this prototype, we'll just check if they can access admin to show the button
    }
  }, [user]);

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/login')
  }

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="h-16 flex items-center px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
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
          {baseMenuItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.url}
                tooltip={item.title}
                className="transition-all duration-200"
              >
                <Link href={item.url}>
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          
          {/* Admin Section - Only shown if logged in */}
          {user && (
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === '/admin'}
                tooltip="Administration"
                className="text-accent hover:text-accent"
              >
                <Link href="/admin">
                  <UserCog className="h-5 w-5" />
                  <span className="font-medium">Admin Center</span>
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
                  <AvatarFallback className="bg-primary text-white text-xs">
                    {user.email?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold truncate">{user.email}</span>
                  <span className="text-[10px] text-muted-foreground">Active Session</span>
                </div>
              </div>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={handleLogout} tooltip="Logout" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                  <LogOut className="h-5 w-5" />
                  <span>Log Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </div>
          ) : (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Login">
                <Link href="/login">
                  <LogIn className="h-5 w-5" />
                  <span>Login / Register</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Settings">
              <Link href="/settings">
                <Settings className="h-5 w-5" />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
