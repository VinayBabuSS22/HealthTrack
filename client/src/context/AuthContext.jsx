import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import AuthContext from './authContextValue.js'
import {
  getCsrfToken,
  getSessionProfile,
  registerAccount,
  signInAccount,
  signOutAccount,
} from '../services/authApi.js'
import { getApiErrorMessage } from '../services/getApiErrorMessage.js'

function getBootstrapError(error) {
  return getApiErrorMessage(error, 'Could not load your HealthTrack session.')
}

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading')
  const [user, setUser] = useState(null)
  const [patient, setPatient] = useState(null)
  const [csrfToken, setCsrfToken] = useState('')
  const [error, setError] = useState('')
  const hasBootstrapped = useRef(false)

  const refreshAuth = useCallback(async () => {
    setStatus('loading')
    setError('')

    try {
      const token = await getCsrfToken()
      setCsrfToken(token)

      try {
        const profile = await getSessionProfile()
        setUser(profile.user)
        setPatient(profile.patient)
        setStatus('authenticated')
      } catch (profileError) {
        if (profileError.response?.status !== 401) {
          throw profileError
        }

        setUser(null)
        setPatient(null)
        setStatus('unauthenticated')
      }
    } catch (bootstrapError) {
      setError(getBootstrapError(bootstrapError))
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (!hasBootstrapped.current) {
      hasBootstrapped.current = true
      void refreshAuth()
    }
  }, [refreshAuth])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setPatient(null)
      setStatus('unauthenticated')
      void getCsrfToken()
        .then(setCsrfToken)
        .catch((csrfError) => {
          setError(getBootstrapError(csrfError))
          setStatus('error')
        })
    }

    window.addEventListener('healthtrack:unauthorized', handleUnauthorized)
    return () => {
      window.removeEventListener('healthtrack:unauthorized', handleUnauthorized)
    }
  }, [])

  const applyAuthResponse = useCallback((response) => {
    setUser(response.user)
    setPatient(response.patient)
    setCsrfToken(response.csrfToken)
    setStatus('authenticated')
    setError('')
  }, [])

  const signIn = useCallback(
    async (credentials) => {
      const response = await signInAccount(credentials, csrfToken)
      applyAuthResponse(response)
    },
    [applyAuthResponse, csrfToken],
  )

  const register = useCallback(
    async (details) => {
      const response = await registerAccount(details, csrfToken)
      applyAuthResponse(response)
    },
    [applyAuthResponse, csrfToken],
  )

  const signOut = useCallback(async () => {
    try {
      await signOutAccount(csrfToken)
    } catch (logoutError) {
      if (logoutError.response?.status === 403) {
        const freshToken = await getCsrfToken()
        try {
          await signOutAccount(freshToken)
        } catch (retryError) {
          if (retryError.response?.status !== 401) {
            throw retryError
          }
        }
      } else if (logoutError.response?.status !== 401) {
        throw logoutError
      }
    }

    const token = await getCsrfToken()
    setCsrfToken(token)
    setUser(null)
    setPatient(null)
    setStatus('unauthenticated')
  }, [csrfToken])

  const value = useMemo(
    () => ({
      status,
      user,
      patient,
      csrfToken,
      error,
      signIn,
      register,
      signOut,
      refreshAuth,
    }),
    [status, user, patient, csrfToken, error, signIn, register, signOut, refreshAuth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
