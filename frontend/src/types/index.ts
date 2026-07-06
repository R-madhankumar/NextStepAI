export interface AuthResponse {
  token: string
  name: string
  email: string
}

export interface ProfileRequest {
  education: string
  skills: string[]
  experience: string
  interests: string[]
  values: string[]
}

export interface CareerRecommendationItem {
  title: string
  matchScore: number
  reasoning: string
  topSkillsToDevelop: string[]
  estimatedSalaryRange: string
  sampleJobTitlesToSearch: string[]
}

export interface CareerRecommendationResult {
  recommendations: CareerRecommendationItem[]
  transferableSkillsSummary: string
  alternativePaths: string[]
}

export interface CareerRecommendation {
  id: string
  userId: string
  recommendationJson: string
  createdAt: number
}
