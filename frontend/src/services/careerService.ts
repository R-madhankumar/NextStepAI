import { api } from './api'
import { CareerRecommendation, ProfileRequest } from '../types'

export const careerService = {
  async saveProfile(profile: ProfileRequest) {
    const { data } = await api.post('/career/profile', profile)
    return data
  },

  async getRecommendations(): Promise<CareerRecommendation> {
    const { data } = await api.post<CareerRecommendation>('/career/recommendations')
    return data
  },

  async getHistory(): Promise<CareerRecommendation[]> {
    const { data } = await api.get<CareerRecommendation[]>('/career/recommendations/history')
    return data
  },
}
