import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Calendar, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ShieldCheck,
  FileText
} from "lucide-react";
import Link from "next/link";
import { OfficialHeader } from "@/components/official-header";

export default function DashboardPage() {
  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <OfficialHeader />
      
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-headline font-bold text-primary">Welcome back, Teacher</h1>
          <p className="text-muted-foreground mt-2">Here's your teaching workspace overview for the current term.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="sm">Term Summary</Button>
          <Button size="sm" className="bg-accent hover:bg-accent/90">Quick Action</Button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Current Forecast</CardTitle>
            <Calendar className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Week 7</div>
            <p className="text-xs text-muted-foreground mt-1">2/5 Lessons completed today</p>
            <div className="mt-4 h-2 w-full bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary w-[40%]" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Preparation Status</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Ready</div>
            <p className="text-xs text-muted-foreground mt-1">All lesson plans for tomorrow generated</p>
            <div className="mt-4 flex gap-2">
              <div className="h-2 flex-1 bg-green-500 rounded-full" />
              <div className="h-2 flex-1 bg-green-500 rounded-full" />
              <div className="h-2 flex-1 bg-secondary rounded-full" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Upcoming Deadlines</CardTitle>
            <AlertCircle className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3 Tasks</div>
            <p className="text-xs text-muted-foreground mt-1">Mid-term assessments bank due in 2 days</p>
            <Button variant="link" size="sm" className="p-0 h-auto mt-2 text-accent">Review Bank</Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="space-y-4">
          <h2 className="text-2xl font-headline font-semibold">Core Modules</h2>
          <div className="grid gap-4">
            {[
              { 
                title: "Curriculum Scheme", 
                desc: "Plan your entire term syllabus with AI alignment to standards.", 
                icon: BookOpen,
                href: "/scheme",
                color: "bg-blue-50 text-blue-600"
              },
              { 
                title: "Lesson Planning", 
                desc: "Auto-generate interactive 40-60 min lesson plans instantly.", 
                icon: Zap,
                href: "/lessons",
                color: "bg-purple-50 text-purple-600"
              },
              { 
                title: "Test Module", 
                desc: "Generate formal test papers with structured sections and marking keys.", 
                icon: FileText,
                href: "/tests",
                color: "bg-red-50 text-red-600"
              },
              { 
                title: "Weekly Forecast", 
                desc: "See your upcoming prep checklist and resource conflicts.", 
                icon: Calendar,
                href: "/forecast",
                color: "bg-orange-50 text-orange-600"
              }
            ].map((mod) => (
              <Link key={mod.title} href={mod.href}>
                <Card className="hover:shadow-lg transition-all border-none group">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${mod.color}`}>
                      <mod.icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg">{mod.title}</h3>
                      <p className="text-sm text-muted-foreground">{mod.desc}</p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-headline font-semibold">Recent Logs</h2>
          <Card className="border-none shadow-md overflow-hidden">
            <CardContent className="p-0">
              <div className="divide-y">
                {[
                  { title: "Algebra Basics", time: "2 hours ago", status: "Completed", icon: CheckCircle2 },
                  { title: "Photosynthesis Lab", time: "Yesterday", status: "Adjusted", icon: Clock },
                  { title: "Early Civ Quiz", time: "2 days ago", status: "Completed", icon: CheckCircle2 },
                  { title: "Grammar Unit", time: "3 days ago", status: "Missed", icon: AlertCircle },
                ].map((log, i) => (
                  <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <log.icon className={`h-4 w-4 ${log.status === 'Missed' ? 'text-destructive' : 'text-primary'}`} />
                      <div>
                        <div className="font-medium text-sm">{log.title}</div>
                        <div className="text-xs text-muted-foreground">{log.time}</div>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      log.status === 'Missed' ? 'bg-red-50 text-red-600' : 
                      log.status === 'Adjusted' ? 'bg-amber-50 text-amber-600' : 
                      'bg-green-50 text-green-600'
                    }`}>
                      {log.status}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Button variant="ghost" className="w-full text-muted-foreground">View all activity records</Button>
        </section>
      </div>
    </div>
  );
}
