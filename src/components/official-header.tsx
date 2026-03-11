
"use client"

import * as React from "react"
import Image from "next/image"
import { PlaceHolderImages } from "@/lib/placeholder-images"

export function OfficialHeader() {
  const [schoolName, setSchoolName] = React.useState("KABWATA SECONDARY SCHOOL")
  const [schoolAddress, setSchoolAddress] = React.useState("P.O. Box 31234, Lusaka, Zambia")
  const moeLogo = PlaceHolderImages.find(img => img.id === 'zambia-moe-logo');

  return (
    <div className="flex flex-col items-center justify-center text-center space-y-6 mb-10 border-b pb-10 w-full animate-in fade-in slide-in-from-top-4 duration-700">
      {/* 1. LOGO */}
      <div className="relative h-32 w-32 drop-shadow-md">
        <Image 
          src={moeLogo?.imageUrl || "https://picsum.photos/seed/zambia-moe/200/200"} 
          alt={moeLogo?.description || "Ministry of Education Logo"}
          fill
          className="object-contain"
          data-ai-hint="zambia coat of arms"
        />
      </div>

      {/* 2. MINISTRY OF EDUCATION */}
      <div className="space-y-1">
        <h2 className="text-xs font-bold text-primary uppercase tracking-[0.4em] mb-1">Republic of Zambia</h2>
        <h1 className="text-3xl font-headline font-black uppercase tracking-tight text-foreground border-y-2 border-primary/10 py-2 px-6">
          Ministry of Education
        </h1>
      </div>

      {/* 3. SCHOOL NAME & ADDRESS */}
      <div className="space-y-2 w-full max-w-4xl">
        <div className="relative group">
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="ENTER SCHOOL NAME"
            className="w-full text-center text-4xl font-headline font-black text-primary bg-transparent border-none focus:outline-none focus:ring-0 uppercase placeholder:opacity-20 transition-all hover:bg-primary/5 rounded-lg py-2"
          />
          <div className="absolute inset-0 border-2 border-dashed border-transparent group-hover:border-primary/20 pointer-events-none rounded-lg" />
        </div>
        
        <div className="relative group">
          <input
            type="text"
            value={schoolAddress}
            onChange={(e) => setSchoolAddress(e.target.value)}
            placeholder="Enter School Address and Contact Details"
            className="w-full text-center text-base font-semibold text-muted-foreground bg-transparent border-none focus:outline-none focus:ring-0 placeholder:opacity-20 transition-all hover:bg-muted/50 rounded-lg py-1"
          />
          <div className="absolute inset-0 border border-dashed border-transparent group-hover:border-muted-foreground/20 pointer-events-none rounded-lg" />
        </div>
      </div>
    </div>
  )
}
