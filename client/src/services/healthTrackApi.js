import api from './api.js'

export async function getCurrentPatient() {
  const response = await api.get('/patients/current')
  return response.data.data
}

export async function createHealthLog(healthLog, csrfToken) {
  const response = await api.post('/symptoms', healthLog, {
    headers: { 'X-CSRF-Token': csrfToken },
  })
  return response.data.data
}

export async function getPatientHistory(patientId) {
  const response = await api.get(
    `/patients/${encodeURIComponent(patientId)}/symptoms`,
  )
  return response.data.data
}

export async function getPatientAnalytics(patientId, days = 30) {
  const response = await api.get(
    `/patients/${encodeURIComponent(patientId)}/analytics`,
    { params: { days } },
  )
  return response.data.data
}

export async function getPatientReport(patientId, days = 30) {
  const response = await api.get(
    `/patients/${encodeURIComponent(patientId)}/report`,
    { params: { days }, responseType: 'blob' },
  )
  return response.data
}
