'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useAppStore, useCoreStory, useEvidenceItems, useResume } from '@/store'
import { Header } from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

// Types for the new resume format
interface Education {
  id: string
  university: string
  school?: string
  degree: string
  location: string
  graduationDate: string
  gpa?: string
  coursework?: string
}

interface Experience {
  id: string
  company: string
  role: string
  location: string
  startDate: string
  endDate: string
  bullets: string[]
}

interface UserInfo {
  name: string
  email: string
  phone: string
  linkedin: string
}

interface ResumeData {
  userInfo: UserInfo
  education: Education[]
  experience: Experience[]
  skills?: string[]
  honors?: { title: string; date: string }[]
}

export default function ResumeBuilderPage() {
  const coreStory = useCoreStory()
  const evidenceItems = useEvidenceItems()
  
  const [userInfo, setUserInfo] = useState<UserInfo>({
    name: '',
    email: '',
    phone: '',
    linkedin: '',
  })
  
  const [education, setEducation] = useState<Education[]>([])
  const [experience, setExperience] = useState<Experience[]>([])
  const [skills, setSkills] = useState<string[]>([])
  const [editingEducation, setEditingEducation] = useState<Education | null>(null)
  const [editingExperience, setEditingExperience] = useState<Experience | null>(null)
  const [showEducationDialog, setShowEducationDialog] = useState(false)
  const [showExperienceDialog, setShowExperienceDialog] = useState(false)
  const [isGeneratingBullet, setIsGeneratingBullet] = useState(false)
  
  const resumeRef = useRef<HTMLDivElement>(null)
  
  // Auto-populate from evidence items
  useEffect(() => {
    if (evidenceItems.length > 0 && experience.length === 0) {
      const workExperience = evidenceItems
        .filter(e => e.type === 'work' || e.type === 'activity' || e.type === 'project')
        .map(e => ({
          id: e.id,
          company: e.organization || e.title,
          role: e.role || e.title,
          location: e.location || '',
          startDate: e.startDate || '',
          endDate: e.endDate || 'Present',
          bullets: e.shortDesc ? [e.shortDesc] : [],
        }))
      setExperience(workExperience)
    }
  }, [evidenceItems, experience.length])
  
  // Add new education
  const handleSaveEducation = (edu: Education) => {
    if (editingEducation) {
      setEducation(prev => prev.map(e => e.id === edu.id ? edu : e))
    } else {
      setEducation(prev => [...prev, { ...edu, id: `edu-${Date.now()}` }])
    }
    setEditingEducation(null)
    setShowEducationDialog(false)
  }
  
  // Add new experience
  const handleSaveExperience = (exp: Experience) => {
    if (editingExperience) {
      setExperience(prev => prev.map(e => e.id === exp.id ? exp : e))
    } else {
      setExperience(prev => [...prev, { ...exp, id: `exp-${Date.now()}` }])
    }
    setEditingExperience(null)
    setShowExperienceDialog(false)
  }
  
  // Generate AI bullet
  const generateBullet = async (expId: string, existingText?: string) => {
    const exp = experience.find(e => e.id === expId)
    if (!exp) return
    
    setIsGeneratingBullet(true)
    try {
      const pillar = coreStory?.pillars[0]?.name || 'impact'
      const response = await fetch('/api/ai/resume-bullets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activity: {
            title: exp.role,
            organization: exp.company,
            description: existingText || exp.bullets.join('. '),
          },
          pillar,
          targetStyle: 'business',
        }),
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.bullets && data.bullets.length > 0) {
          // Add the first generated bullet
          const newBullet = data.bullets[0].text
          setExperience(prev => prev.map(e => 
            e.id === expId 
              ? { ...e, bullets: [...e.bullets, newBullet] }
              : e
          ))
        }
      }
    } catch (error) {
      console.error('Failed to generate bullet:', error)
    } finally {
      setIsGeneratingBullet(false)
    }
  }
  
  // Print resume
  const handlePrint = () => {
    window.print()
  }
  
  // Update bullet text
  const updateBullet = (expId: string, bulletIndex: number, newText: string) => {
    setExperience(prev => prev.map(e => {
      if (e.id === expId) {
        const newBullets = [...e.bullets]
        newBullets[bulletIndex] = newText
        return { ...e, bullets: newBullets }
      }
      return e
    }))
  }
  
  // Remove bullet
  const removeBullet = (expId: string, bulletIndex: number) => {
    setExperience(prev => prev.map(e => {
      if (e.id === expId) {
        return { ...e, bullets: e.bullets.filter((_, i) => i !== bulletIndex) }
      }
      return e
    }))
  }
  
  // Add empty bullet
  const addBullet = (expId: string) => {
    setExperience(prev => prev.map(e => {
      if (e.id === expId) {
        return { ...e, bullets: [...e.bullets, ''] }
      }
      return e
    }))
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-slate-50 to-white">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <span className="text-4xl">📄</span>
              Resume Builder
            </h1>
            <p className="text-gray-500 mt-1">
              Create a professional 1-page resume in business format
            </p>
          </div>
          <Button onClick={handlePrint} className="bg-violet-600 hover:bg-violet-700">
            🖨️ Export PDF
          </Button>
        </div>
        
        {/* Core Story Theme */}
        {coreStory && (
          <Card className="mb-8 bg-gradient-to-r from-violet-50 to-purple-50 border-violet-200">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-gray-500">Your Theme</p>
                  <p className="font-semibold text-violet-600">{coreStory.theme}</p>
                </div>
                <div className="flex gap-2">
                  {coreStory.pillars.map(pillar => (
                    <Badge
                      key={pillar.id}
                      style={{ backgroundColor: pillar.color }}
                      className="text-white"
                    >
                      {pillar.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        <div className="grid grid-cols-12 gap-8">
          {/* Left Panel - Editor */}
          <div className="col-span-5 space-y-6">
            {/* Personal Info */}
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <Input
                      value={userInfo.name}
                      onChange={(e) => setUserInfo({ ...userInfo, name: e.target.value })}
                      placeholder="Stelmashchuk Olena"
                    />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={userInfo.phone}
                      onChange={(e) => setUserInfo({ ...userInfo, phone: e.target.value })}
                      placeholder="3105310822"
                    />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    value={userInfo.email}
                    onChange={(e) => setUserInfo({ ...userInfo, email: e.target.value })}
                    placeholder="oxs467@miami.edu"
                  />
                </div>
                <div>
                  <Label>LinkedIn URL</Label>
                  <Input
                    value={userInfo.linkedin}
                    onChange={(e) => setUserInfo({ ...userInfo, linkedin: e.target.value })}
                    placeholder="www.linkedin.com/in/olenastelmashchuk"
                  />
                </div>
              </CardContent>
            </Card>
            
            {/* Education Section */}
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">Education</CardTitle>
                  <Dialog open={showEducationDialog} onOpenChange={setShowEducationDialog}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setEditingEducation(null)}
                      >
                        + Add
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-white">
                      <DialogHeader>
                        <DialogTitle>
                          {editingEducation ? 'Edit Education' : 'Add Education'}
                        </DialogTitle>
                      </DialogHeader>
                      <EducationForm 
                        education={editingEducation}
                        onSave={handleSaveEducation}
                      />
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {education.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No education added yet
                  </p>
                ) : (
                  education.map(edu => (
                    <div 
                      key={edu.id}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-sm">{edu.university}</p>
                          <p className="text-xs text-gray-500">{edu.degree}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setEditingEducation(edu)
                              setShowEducationDialog(true)
                            }}
                          >
                            ✏️
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-500"
                            onClick={() => setEducation(prev => prev.filter(e => e.id !== edu.id))}
                          >
                            🗑️
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
            
            {/* Experience Section */}
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">Work & Leadership Experience</CardTitle>
                  <Dialog open={showExperienceDialog} onOpenChange={setShowExperienceDialog}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setEditingExperience(null)}
                      >
                        + Add
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-white max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>
                          {editingExperience ? 'Edit Experience' : 'Add Experience'}
                        </DialogTitle>
                      </DialogHeader>
                      <ExperienceForm 
                        experience={editingExperience}
                        onSave={handleSaveExperience}
                      />
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {experience.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No experience added yet
                  </p>
                ) : (
                  experience.map(exp => (
                    <div 
                      key={exp.id}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-sm">{exp.company}</p>
                          <p className="text-xs text-gray-500 italic">{exp.role}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setEditingExperience(exp)
                              setShowExperienceDialog(true)
                            }}
                          >
                            ✏️
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-500"
                            onClick={() => setExperience(prev => prev.filter(e => e.id !== exp.id))}
                          >
                            🗑️
                          </Button>
                        </div>
                      </div>
                      
                      {/* Bullets */}
                      <div className="space-y-1 ml-2">
                        {exp.bullets.map((bullet, idx) => (
                          <div key={idx} className="flex items-start gap-2 group">
                            <span className="text-gray-400 text-xs mt-0.5">•</span>
                            <input
                              type="text"
                              value={bullet}
                              onChange={(e) => updateBullet(exp.id, idx, e.target.value)}
                              className="flex-1 text-xs bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-violet-500 rounded px-1"
                              placeholder="Add bullet point..."
                            />
                            <button 
                              className="opacity-0 group-hover:opacity-100 text-red-400 text-xs"
                              onClick={() => removeBullet(exp.id, idx)}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-2 mt-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-xs h-6"
                            onClick={() => addBullet(exp.id)}
                          >
                            + Add Bullet
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-xs h-6 text-violet-600"
                            onClick={() => generateBullet(exp.id)}
                            disabled={isGeneratingBullet}
                          >
                            {isGeneratingBullet ? '✨ Generating...' : '✨ AI Bullet'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Right Panel - Preview */}
          <div className="col-span-7">
            <Card className="bg-white text-black sticky top-4 shadow-lg">
              <CardContent className="p-8" ref={resumeRef}>
                {/* Resume Preview - Business Format */}
                <div className="resume-preview font-serif text-sm" style={{ fontFamily: 'Times New Roman, serif' }}>
                  {/* Header - Name centered */}
                  <div className="text-center mb-4">
                    <h1 className="text-2xl font-normal" style={{ fontFamily: 'Times New Roman, serif' }}>
                      {userInfo.name || 'Your Name'}
                    </h1>
                    <div className="text-sm text-gray-700 mt-1">
                      {[userInfo.phone, userInfo.email, userInfo.linkedin]
                        .filter(Boolean)
                        .join(' | ')}
                    </div>
                  </div>
                  
                  {/* Education Section */}
                  {education.length > 0 && (
                    <div className="mb-4">
                      <h2 className="font-bold text-sm uppercase border-b border-black pb-0.5 mb-2">
                        Education
                      </h2>
                      {education.map(edu => (
                        <div key={edu.id} className="mb-2">
                          <div className="flex justify-between">
                            <span className="font-bold text-sm">
                              {edu.university}{edu.school ? ` | ${edu.school}` : ''}
                            </span>
                            <span className="text-sm">{edu.location}</span>
                          </div>
                          <div className="italic text-sm">{edu.degree}</div>
                          <div className="text-sm">{edu.graduationDate}</div>
                          {edu.gpa && (
                            <div className="text-sm">GPA: {edu.gpa}</div>
                          )}
                          {edu.coursework && (
                            <div className="text-sm">
                              <span className="font-bold">Relevant Coursework:</span> {edu.coursework}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Work & Leadership Experience */}
                  {experience.length > 0 && (
                    <div className="mb-4">
                      <h2 className="font-bold text-sm uppercase border-b border-black pb-0.5 mb-2">
                        Work & Leadership Experience
                      </h2>
                      {experience.map(exp => (
                        <div key={exp.id} className="mb-3">
                          <div className="flex justify-between">
                            <span className="font-bold text-sm">{exp.company}</span>
                            <span className="text-sm">{exp.location}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="italic text-sm">{exp.role}</span>
                            <span className="text-sm">
                              {exp.startDate}{exp.endDate ? `– ${exp.endDate}` : ''}
                            </span>
                          </div>
                          {exp.bullets.length > 0 && (
                            <ul className="mt-1 ml-4">
                              {exp.bullets.filter(b => b.trim()).map((bullet, idx) => (
                                <li key={idx} className="text-sm pl-2" style={{ listStyleType: 'disc' }}>
                                  {bullet}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Skills */}
                  {skills.length > 0 && (
                    <div className="mb-4">
                      <h2 className="font-bold text-sm uppercase border-b border-black pb-0.5 mb-2">
                        Skills
                      </h2>
                      <p className="text-sm">{skills.join(', ')}</p>
                    </div>
                  )}
                  
                  {/* Empty state */}
                  {education.length === 0 && experience.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                      <p className="text-4xl mb-4">📄</p>
                      <p>Add your information to see preview</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      
      {/* Print styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .resume-preview, .resume-preview * {
            visibility: visible;
          }
          .resume-preview {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0.5in;
            font-family: 'Times New Roman', serif !important;
          }
          @page {
            margin: 0.5in;
          }
        }
      `}</style>
    </div>
  )
}

// Education Form Component
function EducationForm({ 
  education, 
  onSave 
}: { 
  education: Education | null
  onSave: (edu: Education) => void 
}) {
  const [form, setForm] = useState<Education>(education || {
    id: '',
    university: '',
    school: '',
    degree: '',
    location: '',
    graduationDate: '',
    gpa: '',
    coursework: '',
  })
  
  return (
    <div className="space-y-4 pt-4">
      <div>
        <Label>University Name</Label>
        <Input
          value={form.university}
          onChange={(e) => setForm({ ...form, university: e.target.value })}
          placeholder="University of Miami"
        />
      </div>
      <div>
        <Label>School/College (optional)</Label>
        <Input
          value={form.school || ''}
          onChange={(e) => setForm({ ...form, school: e.target.value })}
          placeholder="Herbert Business School"
        />
      </div>
      <div>
        <Label>Degree</Label>
        <Input
          value={form.degree}
          onChange={(e) => setForm({ ...form, degree: e.target.value })}
          placeholder="Bachelor of Science in Business Administration in Marketing"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Location</Label>
          <Input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="Miami, FL"
          />
        </div>
        <div>
          <Label>Graduation Date</Label>
          <Input
            value={form.graduationDate}
            onChange={(e) => setForm({ ...form, graduationDate: e.target.value })}
            placeholder="Expected Graduation Date May 2029"
          />
        </div>
      </div>
      <div>
        <Label>GPA (optional)</Label>
        <Input
          value={form.gpa || ''}
          onChange={(e) => setForm({ ...form, gpa: e.target.value })}
          placeholder="3.8"
        />
      </div>
      <div>
        <Label>Relevant Coursework (optional)</Label>
        <Input
          value={form.coursework || ''}
          onChange={(e) => setForm({ ...form, coursework: e.target.value })}
          placeholder="Microeconomics; Business Law; Marketing Foundations"
        />
      </div>
      <div className="flex justify-end gap-3 pt-4">
        <Button variant="outline" onClick={() => onSave(form)}>
          Save
        </Button>
      </div>
    </div>
  )
}

// Experience Form Component
function ExperienceForm({ 
  experience, 
  onSave 
}: { 
  experience: Experience | null
  onSave: (exp: Experience) => void 
}) {
  const [form, setForm] = useState<Experience>(experience || {
    id: '',
    company: '',
    role: '',
    location: '',
    startDate: '',
    endDate: '',
    bullets: [''],
  })
  
  const addBullet = () => {
    setForm({ ...form, bullets: [...form.bullets, ''] })
  }
  
  const updateBullet = (index: number, value: string) => {
    const newBullets = [...form.bullets]
    newBullets[index] = value
    setForm({ ...form, bullets: newBullets })
  }
  
  const removeBullet = (index: number) => {
    setForm({ ...form, bullets: form.bullets.filter((_, i) => i !== index) })
  }
  
  return (
    <div className="space-y-4 pt-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Company/Organization</Label>
          <Input
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder="Win win company"
          />
        </div>
        <div>
          <Label>Location</Label>
          <Input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="Netherlands"
          />
        </div>
      </div>
      <div>
        <Label>Role/Title</Label>
        <Input
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          placeholder="Investment Research Intern"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Start Date</Label>
          <Input
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            placeholder="September 2025"
          />
        </div>
        <div>
          <Label>End Date</Label>
          <Input
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            placeholder="Present"
          />
        </div>
      </div>
      
      <div>
        <Label>Bullet Points</Label>
        <div className="space-y-2 mt-2">
          {form.bullets.map((bullet, idx) => (
            <div key={idx} className="flex gap-2">
              <span className="text-gray-400 mt-2">•</span>
              <textarea
                value={bullet}
                onChange={(e) => updateBullet(idx, e.target.value)}
                placeholder="Conducted market and investor research across tech, travel, and wellness sectors to identify funding opportunities, increasing qualified investor leads by 35%"
                className="flex-1 p-2 border border-gray-200 rounded text-sm resize-none h-16"
              />
              <button 
                onClick={() => removeBullet(idx)}
                className="text-red-400 text-sm"
              >
                ×
              </button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addBullet}>
            + Add Bullet Point
          </Button>
        </div>
      </div>
      
      <div className="flex justify-end gap-3 pt-4">
        <Button onClick={() => onSave(form)}>
          Save
        </Button>
      </div>
    </div>
  )
}
