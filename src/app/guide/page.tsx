'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft, BookOpen, Zap, Video, MessageSquare, ShieldCheck, GraduationCap, Smartphone, Coins, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function UserGuidePage() {
  const router = useRouter();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8 print:p-0 print:m-0">
      <div className="flex justify-between items-center print:hidden">
        <Button variant="ghost" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Portal
        </Button>
        <Button onClick={handlePrint} className="bg-primary gap-2 shadow-lg shadow-primary/20">
          <Download className="h-4 w-4" /> Save as PDF / Print
        </Button>
      </div>

      <div className="bg-white p-10 border shadow-2xl print:shadow-none print:border-none print:p-0 w-full animate-in zoom-in-95 duration-500">
        {/* Official Header */}
        <div className="text-center space-y-1 mb-12 border-b-4 border-double border-black pb-6">
          <h3 className="text-sm font-black uppercase tracking-[0.3em]">Republic of Zambia</h3>
          <h2 className="text-xl font-black uppercase tracking-widest">Ministry of Education</h2>
          <h1 className="text-3xl font-black uppercase mt-4 underline decoration-2 underline-offset-8">
            ZAM-LEARN PORTAL USER MANUAL
          </h1>
          <p className="text-[10px] font-bold mt-4 uppercase tracking-widest opacity-60">Version 2.0 • 3-6-6-3 & Higher Ed Compatible</p>
        </div>

        {/* Introduction */}
        <section className="space-y-4 mb-10">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">1. System Overview</h3>
          <p className="text-sm leading-relaxed text-justify">
            ZAM-LEARN is a unified digital academic workspace designed to streamline instructional preparation for teachers and enhance academic performance for learners. The portal is strictly aligned with the Zambian 3-6-6-3 national curriculum and provides tailored support for Higher Education institutions (Universities and Colleges).
          </p>
        </section>

        {/* Role-Based Navigation */}
        <section className="space-y-6 mb-10">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">2. Access Roles & Modules</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h4 className="font-black text-primary uppercase text-sm flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" /> For Certified Teachers
              </h4>
              <ul className="text-xs space-y-2 list-disc pl-4">
                <li><strong>Lesson Planner:</strong> Generate official MOE-formatted plans in seconds.</li>
                <li><strong>Scheme Builder:</strong> Design term-long competence-based schemes of work.</li>
                <li><strong>Weekly Forecast:</strong> Map out instructional pacing and identify conflicts.</li>
                <li><strong>Live Classroom:</strong> Host virtual sessions via certified external platforms.</li>
                <li><strong>Marketplace:</strong> Respond to "Teaching Missions" requested by students.</li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-black text-accent uppercase text-sm flex items-center gap-2">
                <GraduationCap className="h-4 w-4" /> For Learners & Students
              </h4>
              <ul className="text-xs space-y-2 list-disc pl-4">
                <li><strong>AI Assistant:</strong> 24/7 academic tutor trained on the national syllabus.</li>
                <li><strong>Assignment Assistant:</strong> Full academic drafting with citations (Uni Level).</li>
                <li><strong>Research Work:</strong> Literature review and methodology tools (Uni Level).</li>
                <li><strong>Lesson Requests:</strong> Ask for specific help from qualified educators.</li>
                <li><strong>Study Archive:</strong> Access professional notes and generated materials.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Key Workflows */}
        <section className="space-y-6 mb-10 print:break-inside-avoid">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">3. Core Workflows</h3>
          
          <div className="space-y-6">
            <div className="p-4 border-2 border-black bg-muted/5">
              <h5 className="font-black text-xs uppercase mb-2">3.1 Generating Instructional Content</h5>
              <p className="text-xs leading-relaxed">
                Navigate to any "Creator" module (e.g., Lesson Planner). Fill in the required parameters (Subject, Topic, Grade). Click "Generate." Once generated, use "Edit Mode" to refine details. All documents can be saved to your "Professional Library" for future retrieval and printed to PDF for official submission.
              </p>
            </div>

            <div className="p-4 border-2 border-black bg-muted/5">
              <h5 className="font-black text-xs uppercase mb-2">3.2 The Marketplace & Missions</h5>
              <p className="text-xs leading-relaxed">
                Learners post "Lesson Requests" specifying a topic they struggle with. Teachers browse the Marketplace and "Accept" missions. Once accepted, teachers provide a Live Link in the Hub. Upon completion, teachers mark the mission as "Finished" to receive a Payout (Coins).
              </p>
            </div>
          </div>
        </section>

        {/* Distribution & PWA */}
        <section className="space-y-6 mb-10 print:break-inside-avoid">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">4. Portal Infrastructure</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <h4 className="font-black text-xs uppercase flex items-center gap-2">
                <Coins className="h-4 w-4 text-primary" /> Access Distribution (Coins)
              </h4>
              <p className="text-[11px] leading-relaxed">
                The portal uses a "Coin" system to manage AI resource distribution. If your balance reaches zero, use the "Buy Coins" dialog to submit payment proof to the Administrator. Once verified, your account will be top-up.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-black text-xs uppercase flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-primary" /> Mobile Installation (PWA)
              </h4>
              <p className="text-[11px] leading-relaxed">
                ZAM-LEARN is a Progressive Web App. Use the "Download / Install" button in the sidebar. On Android, click "Install." On iOS, tap "Share" and select "Add to Home Screen." This allows offline-ready access.
              </p>
            </div>
          </div>
        </section>

        {/* Footer/Sign-off */}
        <div className="mt-16 pt-8 border-t-2 border-dashed border-black">
          <div className="grid grid-cols-2 gap-12 text-center">
            <div className="space-y-1">
              <div className="h-10 border-b border-black w-full"></div>
              <p className="text-[9px] font-black uppercase">System Architect Approval</p>
            </div>
            <div className="space-y-1">
              <div className="h-10 border-b border-black w-full"></div>
              <p className="text-[9px] font-black uppercase">Ministry Content Coordinator</p>
            </div>
          </div>
          <p className="text-center text-[10px] font-black uppercase mt-8 tracking-[0.2em] opacity-40">
            © {new Date().getFullYear()} Republic of Zambia • Ministry of Education Digital Portal
          </p>
        </div>
      </div>
    </div>
  );
}
