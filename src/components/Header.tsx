'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  GraduationCap, 
  Search, 
  Scale, 
  Bookmark, 
  Menu, 
  X, 
  ClipboardList,
  Sparkles,
  FileText,
  Target,
  FileCheck
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAppStore, useHasCoreStory, useEssays, useEvidenceItems } from '@/store'

const navItems = [
  { href: '/', label: 'Search', icon: Search },
  { href: '/story-builder', label: 'Story', icon: Target, highlight: true },
  { href: '/essay-editor', label: 'Essays', icon: FileText },
  { href: '/resume-builder', label: 'Resume', icon: FileCheck },
  { href: '/tracker', label: 'Tracker', icon: ClipboardList },
  { href: '/compare', label: 'Compare', icon: Scale },
  { href: '/saved', label: 'Saved', icon: Bookmark },
]

export function Header() {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { compareList, savedUniversities, applications } = useAppStore()
  const hasCoreStory = useHasCoreStory()
  const essays = useEssays()
  const evidenceItems = useEvidenceItems()

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="hidden sm:inline-block">UniFinder</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon
            const count = item.href === '/compare' 
              ? compareList.length 
              : item.href === '/saved' 
              ? savedUniversities.length 
              : item.href === '/tracker'
              ? applications.length
              : item.href === '/essay-editor'
              ? essays.length
              : item.href === '/story-builder'
              ? (hasCoreStory ? evidenceItems.length : 0)
              : 0
            
            // Highlight Story tab if no core story yet
            const shouldHighlight = item.href === '/story-builder' && !hasCoreStory

            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? 'secondary' : 'ghost'}
                  size="sm"
                  className={`gap-2 ${shouldHighlight ? 'bg-gradient-to-r from-violet-100 to-purple-100 border border-violet-300' : ''}`}
                >
                  <Icon className={`h-4 w-4 ${shouldHighlight ? 'text-violet-600' : ''}`} />
                  <span className={shouldHighlight ? 'text-violet-600 font-medium' : ''}>
                    {item.label}
                  </span>
                  {count > 0 && (
                    <Badge variant="default" className="h-5 w-5 p-0 flex items-center justify-center text-xs">
                      {count}
                    </Badge>
                  )}
                  {shouldHighlight && (
                    <span className="text-xs text-violet-600">Start!</span>
                  )}
                </Button>
              </Link>
            )
          })}
        </nav>

        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </Button>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t bg-background">
          <nav className="container py-4 flex flex-col gap-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon
              const count = item.href === '/compare' 
                ? compareList.length 
                : item.href === '/saved' 
                ? savedUniversities.length 
                : item.href === '/tracker'
                ? applications.length
                : item.href === '/essay-editor'
                ? essays.length
                : 0
              
              const shouldHighlight = item.href === '/story-builder' && !hasCoreStory

              return (
                <Link 
                  key={item.href} 
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Button
                    variant={isActive ? 'secondary' : 'ghost'}
                    className={`w-full justify-start gap-2 ${shouldHighlight ? 'bg-violet-50 border border-violet-200' : ''}`}
                  >
                    <Icon className={`h-4 w-4 ${shouldHighlight ? 'text-violet-600' : ''}`} />
                    <span className={shouldHighlight ? 'text-violet-600' : ''}>
                      {item.label}
                    </span>
                    {count > 0 && (
                      <Badge variant="default" className="ml-auto">
                        {count}
                      </Badge>
                    )}
                    {shouldHighlight && (
                      <span className="ml-auto text-xs text-violet-600">Start here!</span>
                    )}
                  </Button>
                </Link>
              )
            })}
          </nav>
        </div>
      )}
    </header>
  )
}
