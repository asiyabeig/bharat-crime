import axios from 'axios'
const api = axios.create({
  baseURL: "https://bharat-crime.onrender.com/api"
})
export const predict      = (location) => api.post('/predict', { location })
export const searchCities = (q)        => api.get('/search', { params: { q } })
export const getStats     = ()         => api.get('/analytics/stats')
export const getTopRisky  = ()         => api.get('/analytics/top-risky')
export const getSafest    = ()         => api.get('/analytics/safest')
export const getByState   = ()         => api.get('/analytics/by-state')
export const getCrimeDist = ()         => api.get('/analytics/crime-distribution')
export const getRiskDist  = ()         => api.get('/analytics/risk-distribution')
