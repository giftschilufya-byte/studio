"use client"

import * as React from "react"
import Image from "next/image"
import { PlaceHolderImages } from "@/lib/placeholder-images"

export function OfficialHeader() {
  const [schoolName, setSchoolName] = React.useState("KABWATA SECONDARY SCHOOL")
  const [schoolAddress, setSchoolAddress] = React.useState("P.O. Box 31234, Lusaka, Zambia")
  const moeLogo = PlaceHolderImages.find(img => img.id === 'zambia-moe-logo');

  return (
    <div className="flex flex-col items-center justify-center text-center space-y-4 mb-10 border-b pb-8 w-full animate-in fade-in slide-in-from-top-4 duration-700">
      <div className="relative h-28 w-28 drop-shadow-sm">
        <Image 
          src={moeLogo?.imageUrl || "https://picsum.photos/seed/zambia-moe/200/200"} 
          alt={moeLogo?.description || "Ministry of Education Logo"}
          fill
          className="object-contain"
          data-ai-hint="zambia logo"
        />
      </div>
      <div className="space-y-1">
        <h2 className="text-[10px] font-bold text-primary uppercase tracking-[0.3em]">Republic of Zambia</h2>
        <h1 className="text-2xl font-headline font-black uppercase tracking-tight text-foreground">Ministry of Education</h1>
      </div>
      <div className="space-y-1 w-full max-w-3xl">
        <input
          type="text"
          value={schoolName}
          onChange={(e) => setSchoolName(e.target.value)}
          placeholder="CLICK TO ENTER SCHOOL NAME"
          className="w-full text-center text-3xl font-headline font-black text-primary bg-transparent border-none focus:outline-none focus:ring-0 uppercase placeholder:opacity-20 transition-all hover:bg-primary/5 rounded-lg py-1"
        />
        <input
          type="text"
          value={schoolAddress}
          onChange={(e) => setSchoolAddress(e.target.value)}
          placeholder="Click to enter School Address and Contact"
          className="w-full text-center text-sm font-medium text-muted-foreground bg-transparent border-none focus:outline-none focus:ring-0 placeholder:opacity-20 transition-all hover:bg-muted/50 rounded-lg py-1"
        />
      </div>
    </div>
  )
}
