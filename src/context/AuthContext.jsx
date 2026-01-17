import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../utils/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in on mount
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const profile = await authAPI.getProfile()
      setUser(profile)
    } catch (error) {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password)
      
      // If login response contains user data, use it
      if (response.user) {
        setUser(response.user)
        setLoading(false)
      } else {
        // Wait a bit for cookies to be set by the browser before checking profile
        await new Promise(resolve => setTimeout(resolve, 200))
        
        // Try to get profile in the background, don't block on it
        checkAuth().catch((profileError) => {
          // If profile fails, we still consider login successful
          // The user data will be fetched on next page load or navigation
          console.warn('Could not fetch profile immediately after login:', profileError)
        })
      }
      
      return { success: true, data: response }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const register = async (email, name, password) => {
    try {
      const response = await authAPI.register(email, name, password)
      
      // If register response contains user data, use it
      if (response.user) {
        setUser(response.user)
        setLoading(false)
      } else {
        // Wait a bit for cookies to be set by the browser before checking profile
        await new Promise(resolve => setTimeout(resolve, 200))
        
        // Try to get profile in the background, don't block on it
        checkAuth().catch((profileError) => {
          // If profile fails, we still consider registration successful
          // The user data will be fetched on next page load or navigation
          console.warn('Could not fetch profile immediately after registration:', profileError)
        })
      }
      
      return { success: true, data: response }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const logout = () => {
    // Clear any local state
    setUser(null)
    // Optionally call logout endpoint if you have one
    // For now, we'll just clear the state
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}