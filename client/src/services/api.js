import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url
    if (
      error.response?.status === 401 &&
      typeof requestUrl === 'string' &&
      !requestUrl.startsWith('/auth/')
    ) {
      window.dispatchEvent(new Event('healthtrack:unauthorized'))
    }

    return Promise.reject(error)
  },
)

export default api
