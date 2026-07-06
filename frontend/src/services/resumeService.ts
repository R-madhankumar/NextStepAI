import { api } from './api'

export interface AtsReport {
  id: string
  resumeId: string
  atsScore: number
  formattingIssues: string[]
  matchedKeywords: string[]
  missingKeywords: string[]
  strengths: string[]
  weaknesses: string[]
  sectionFeedback: {
    summary: string
    experience: string
    skills: string
    education: string
  }
  createdAt: number
}

export interface RecommendedResource {
  title: string
  platform: string
  type: string
}

export interface SkillGapItem {
  skill: string
  whyItMatters: string
  priority: 'high' | 'medium' | 'low'
  recommendedResources: RecommendedResource[]
  estimatedTimeToLearn: string
}

export interface SkillGapReport {
  id: string
  resumeId: string
  currentSkills: string[]
  requiredSkillsForRole: string[]
  skillGaps: SkillGapItem[]
  createdAt: number
}

export interface InterviewQuestion {
  question: string
  basedOn: string
  type: 'technical' | 'behavioral' | 'clarifying' | 'red-flag-probe'
  whatAGoodAnswerIncludes: string
  difficulty?: 'easy' | 'medium' | 'hard'
}

export interface ResumeInterviewQuestionSet {
  id: string
  resumeId: string
  questions: InterviewQuestion[]
  createdAt: number
}

export interface Resume {
  id: string
  userId: string
  fileName: string
  rawExtractedText: string
  targetRole: string
  uploadedAt: number
}

export interface FullResumeReport {
  resume: Resume
  atsReport: AtsReport | null
  skillGapReport: SkillGapReport | null
  interviewQuestionSet: ResumeInterviewQuestionSet | null
}

export const resumeService = {
  async upload(file: File, targetRole: string = ''): Promise<Resume> {
    const formData = new FormData()
    formData.append('file', file)
    // targetRole is now auto-detected by the backend AI — pass empty string
    formData.append('targetRole', targetRole)
    const { data } = await api.post<Resume>('/resume/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  async scanAts(resumeId: string): Promise<AtsReport> {
    const { data } = await api.post<AtsReport>(`/resume/${resumeId}/ats-scan`)
    return data
  },

  async analyzeSkillGaps(resumeId: string): Promise<SkillGapReport> {
    const { data } = await api.post<SkillGapReport>(`/resume/${resumeId}/skill-gap`)
    return data
  },

  async generateQuestions(resumeId: string): Promise<ResumeInterviewQuestionSet> {
    const { data } = await api.post<ResumeInterviewQuestionSet>(`/resume/${resumeId}/interview-questions`)
    return data
  },

  async getFullReport(resumeId: string): Promise<FullResumeReport> {
    const { data } = await api.get<FullResumeReport>(`/resume/${resumeId}/full-report`)
    return data
  },

  async listResumes(): Promise<Resume[]> {
    const { data } = await api.get<Resume[]>('/resume/list')
    return data
  },
}
