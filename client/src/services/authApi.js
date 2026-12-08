import api from './api.js'

function csrfConfig(csrfToken) {
  return { headers: { 'X-CSRF-Token': csrfToken } }
}

export async function getCsrfToken() {
  const response = await api.get('/auth/csrf')
  return response.data.data.csrfToken
}

export async function getSessionProfile() {
  const response = await api.get('/auth/me')
  return response.data.data
}

export async function registerAccount(input, csrfToken) {
  const response = await api.post('/auth/register', input, csrfConfig(csrfToken))
  return response.data.data
}

export async function signInAccount(input, csrfToken) {
  const response = await api.post('/auth/login', input, csrfConfig(csrfToken))
  return response.data.data
}

export async function signOutAccount(csrfToken) {
  await api.post('/auth/logout', {}, csrfConfig(csrfToken))
}
