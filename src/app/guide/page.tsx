'use client';

import * as React from 'react';
import { OfficialHeader } from '@/components/official-header';
import { Button } from '@/components/ui/button';
import { 
  Printer, 
  ArrowLeft, 
  BookOpen, 
  Zap, 
  Video, 
  MessageSquare, 
  ShieldCheck, 
  GraduationCap, 
  Smartphone, 
  Coins, 
  Download,
  Library,
  FileText,
  Layers,
  ImageIcon
} from 'lucide-react';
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
          <p className="text-[10px] font-bold mt-4 uppercase tracking-widest opacity-60">Version 3.0 • Advanced AI-Integrated Workspace</p>
        </div>

        {/* Section 1: Introduction */}
        <section className="space-y-4 mb-10">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">1. System Overview</h3>
          <p className="text-sm leading-relaxed text-justify">
            ZAM-LEARN is a unified digital workspace designed to revolutionize instructional preparation and academic performance. The portal is strictly aligned with the Zambian 3-6-6-3 national curriculum and provides specialized AI-powered drafting tools for Higher Education (Universities and Colleges).
          </p>
        </section>

        {/* Section 2: Key Teacher Modules */}
        <section className="space-y-6 mb-10">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">2. Instructional Preparation (Teachers)</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h4 className="font-black text-primary uppercase text-sm flex items-center gap-2">
                <Zap className="h-4 w-4" /> Advanced Lesson Planner
              </h4>
              <p className="text-[11px] leading-relaxed">
                Generate official MOE-formatted lesson plans. You can now choose to <strong>split a topic into 2-5 logically sequenced plans</strong>, creating a full instructional cycle in one click.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-black text-primary uppercase text-sm flex items-center gap-2">
                <BookOpen className="h-4 w-4" /> Scheme Builder (PDF Reference)
              </h4>
              <p className="text-[11px] leading-relaxed">
                Design term-long schemes of work. You can <strong>upload or paste an existing scheme</strong> to use as a format reference, ensuring continuity with your school's specific curriculum history.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Visual Aids & Diagrams */}
        <section className="space-y-6 mb-10 print:break-inside-avoid">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">3. Technical Visuals & Diagrams</h3>
          <div className="p-4 border-2 border-black bg-muted/5">
            <div className="flex items-center gap-2 mb-2">
              <ImageIcon className="h-4 w-4 text-accent" />
              <h5 className="font-black text-xs uppercase">Professional Pedagogical Illustrations</h5>
            </div>
            <p className="text-xs leading-relaxed">
              When generating <strong>Study Notes</strong>, you can synthesize technical illustrations. These are generated as <strong>labeled diagrams, technical drawings, or academic illustrations</strong> specifically related to the subject matter (e.g., The Human Respiratory System or a Map of Zambian Plateaus).
            </p>
          </div>
        </section>

        {/* Section 4: Higher Ed & Learner Tools */}
        <section className="space-y-6 mb-10">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">4. Academic Tools (Students)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <h4 className="font-black text-accent uppercase text-sm flex items-center gap-2">
                <GraduationCap className="h-4 w-4" /> University Assistants
              </h4>
              <p className="text-[11px] leading-relaxed">
                <strong>Assignment Assistant:</strong> Generates full drafts with APA/Harvard citations.<br />
                <strong>Research Assistant:</strong> Assists with Literature Reviews and Methodology drafting.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-black text-accent uppercase text-sm flex items-center gap-2">
                <Library className="h-4 w-4" /> Professional Library
              </h4>
              <p className="text-[11px] leading-relaxed">
                Every document generated (Plans, Schemes, Notes, Assignments) can be <strong>saved to your personal Library</strong>. This ensures you never lose work and can retrieve your professional archive from any device.
              </p>
            </div>
          </div>
        </section>

        {/* Section 5: Mobile Installation (PWA) */}
        <section className="space-y-6 mb-10 print:break-inside-avoid">
          <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">5. Mobile Application Installation</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-4 border border-black rounded-xl">
              <h4 className="font-black text-xs uppercase flex items-center gap-2 mb-2">
                <Smartphone className="h-4 w-4 text-primary" /> Android / Chrome / Windows
              </h4>
              <ol className="text-[10px] space-y-1 list-decimal pl-4">
                <li>Open ZAM-LEARN in your browser.</li>
                <li>Click the <strong>"Download / Install"</strong> button in the sidebar.</li>
                <li>Tap "Install" when the system prompt appears.</li>
              </ol>
            </div>
            <div className="p-4 border border-black rounded-xl">
              <h4 className="font-black text-xs uppercase flex items-center gap-2 mb-2">
                <Layers className="h-4 w-4 text-primary" /> Apple iOS (iPhone/iPad)
              </h4>
              <ol className="text-[10px] space-y-1 list-decimal pl-4">
                <li>Open Safari and navigate to the portal.</li>
                <li>Tap the <strong>Share</strong> button (box with upward arrow).</li>
                <li>Scroll down and select <strong>"Add to Home Screen"</strong>.</li>
              </ol>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="mt-16 pt-8 border-t-2 border-dashed border-black">
          <div className="grid grid-cols-2 gap-12 text-center">
            <div className="space-y-1">
              <div className="h-10 border-b border-black w-full"></div>
              <p className="text-[9px] font-black uppercase">System Architect Approval</p>
            </div>
            <div className="space-y-1">
              <div className="h-10 border-b border-black w-full"></div>
              <p className="text-[9px] font-black uppercase">MOE Digital Coordinator</p>
            </div>
          </div>
          <p className="text-center text-[10px] font-black uppercase mt-8 tracking-[0.2em] opacity-40">
            © {new Date().getFullYear()} Republic of Zambia • Ministry of Education
          </p>
        </div>
      </div>
    </div>
  );
}
