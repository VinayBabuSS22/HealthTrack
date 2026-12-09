export function getApiErrorMessage(error, fallback = 'The request could not be completed. Please try again.') {
  const response = error?.response
  const responseMessage = response?.data?.error?.message

  if (response?.status >= 500) {
    return 'HealthTrack is temporarily unavailable. Please try again shortly.'
  }
  if (responseMessage) return responseMessage
  if (response) return fallback
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'No internet connection. Reconnect and try again shortly.'
  }
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'HealthTrack did not respond in time. Check your connection and try again shortly.'
  }

  return 'Could not reach HealthTrack. Check your internet connection or try again shortly; the server may be unavailable.'
}
