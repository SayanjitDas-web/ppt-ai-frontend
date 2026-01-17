import axios from 'axios'

const API_BASE_URL = 'http://127.0.0.1:8000/api'

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Important for cookies/session
  headers: {
    'Content-Type': 'application/json',
  },
})

// Get CSRF token from cookies
function getCSRFToken() {
  const name = 'csrftoken'
  let cookieValue = null
  if (document.cookie && document.cookie !== '') {
    const cookies = document.cookie.split(';')
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim()
      if (cookie.substring(0, name.length + 1) === name + '=') {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1))
        break
      }
    }
  }
  return cookieValue
}

// Fetch CSRF token from server
async function fetchCSRFToken() {
  try {
    await apiClient.get('/csrf/')
    return getCSRFToken()
  } catch (error) {
    console.error('Error fetching CSRF token:', error)
    return null
  }
}

// Request interceptor to add CSRF token to POST/PUT/DELETE requests
apiClient.interceptors.request.use(
  (config) => {
    const csrfToken = getCSRFToken()
    if (csrfToken && (config.method === 'post' || config.method === 'put' || config.method === 'delete')) {
      config.headers['X-CSRFToken'] = csrfToken
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    // Handle Django REST Framework error format
    if (error.response) {
      const errorMessage = error.response.data?.detail || 
                          error.response.data?.message || 
                          error.response.data?.error || 
                          `HTTP error! status: ${error.response.status}`
      throw new Error(errorMessage)
    } else if (error.request) {
      throw new Error('Network error. Please check your connection.')
    } else {
      throw new Error(error.message || 'An unexpected error occurred')
    }
  }
)

// Auth API
export const authAPI = {
  register: async (email, name, password) => {
    // Fetch CSRF token first
    await fetchCSRFToken()
    return apiClient.post('/auth/register/', { email, name, password })
  },

  login: async (email, password) => {
    // Fetch CSRF token first
    await fetchCSRFToken()
    return apiClient.post('/auth/login/', { email, password }, { credentials: 'include' })
  },

  getProfile: async () => {
    return apiClient.get('/auth/profile/', { credentials: 'include' })
  },
}

// PPT API
export const pptAPI = {
  generate: async (prompt) => {
    // Ensure CSRF token is available
    let csrfToken = getCSRFToken()
    if (!csrfToken) {
      csrfToken = await fetchCSRFToken()
    }
    
    return apiClient.post('/ppt/generate/', { prompt })
  },

  getAll: async () => {
    return apiClient.get('/ppt/my/')
  },
}

export { fetchCSRFToken, getCSRFToken }