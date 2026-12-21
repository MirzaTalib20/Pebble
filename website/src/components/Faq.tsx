'use client'

import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { FAQ_DATA } from '@/data/faq'
import { Reveal } from './Reveal'

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section id="faq" aria-labelledby="faq-heading" className="py-20 sm:py-28">
      <div className="mx-auto max-w-[1250px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[0.75fr_1.25fr] md:gap-20">
          {/* Sticky Left Header */}
          <Reveal className="md:sticky md:top-28 md:self-start">
            <h2
              id="faq-heading"
              className="font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-text"
            >
              FAQ
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Common questions about offline privacy, Windows support, and how Pebble works.
            </p>
            <p className="mt-6 text-sm text-subtle">
              Still have a question? Email{' '}
              <a
                href="mailto:hello@pebbleclip.app"
                className="text-text underline decoration-accent/60 underline-offset-4 transition-colors hover:text-accent"
              >
                hello@pebbleclip.app
              </a>
            </p>
          </Reveal>

          {/* Right Single Container Accordion Card with 01-07 Numbers */}
          <Reveal delay={0.08}>
            <div className="overflow-hidden rounded-[28px] border border-border bg-surface">
              {FAQ_DATA.map((item, idx) => {
                const isOpen = openIndex === idx
                const panelId = `faq-panel-${idx}`
                const buttonId = `faq-button-${idx}`
                const num = String(idx + 1).padStart(2, '0')

                return (
                  <div
                    key={item.question}
                    className={idx > 0 ? 'border-t border-border' : undefined}
                  >
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenIndex(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-surface-2/40"
                      >
                        <span className="flex items-baseline gap-4">
                          <span className="font-mono text-[11px] tabular-nums text-subtle">
                            {num}
                          </span>
                          <span className="font-display text-base font-bold tracking-tight text-text sm:text-lg">
                            {item.question}
                          </span>
                        </span>

                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                            isOpen
                              ? 'rotate-45 border-accent text-accent'
                              : 'border-border-strong text-subtle'
                          }`}
                          aria-hidden="true"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    </h3>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          aria-labelledby={buttonId}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="px-6 pb-6 pl-14 text-sm leading-relaxed text-muted">
                            {item.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
