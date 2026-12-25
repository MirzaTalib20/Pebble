import React from 'react'
import { ClipboardComparisonVideo } from '@/components/ClipboardComparisonVideo'
import { ColumnsStrip } from '@/components/ColumnsStrip'
import { EditorialStatement } from '@/components/EditorialStatement'
import { Faq } from '@/components/Faq'
import { Features } from '@/components/Features'
import { FinalCta } from '@/components/FinalCta'
import { Footer } from '@/components/Footer'
import { Hero } from '@/components/Hero'
import { Navbar } from '@/components/Navbar'
import { Privacy } from '@/components/Privacy'
import { WhyPebbleMatters } from '@/components/WhyPebbleMatters'
import { WorthyMentions } from '@/components/WorthyMentions'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-primary-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0a0a09]"
      >
        Skip to content
      </a>

      <Navbar />

      <main id="main-content">
        <Hero />
        <ClipboardComparisonVideo />
        <ColumnsStrip />
        <EditorialStatement />
        <Features />
        <WorthyMentions />
        <Privacy />
        <WhyPebbleMatters />
        <Faq />
        <FinalCta />
      </main>

      <Footer />
    </div>
  )
}
