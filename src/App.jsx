import React, { useState, useEffect } from 'react'
import Login from './components/Login'
import Register from './components/Register'
import Dashboard from './components/Dashboard'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [isLogin, setIsLogin] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (e) {
        console.error('Failed to parse user data')
      }
    }
  }, [])

  if (!user) {
    return isLogin ? (
      <Login setUser={setUser} setIsLogin={setIsLogin} />
    ) : (
      <Register setUser={setUser} setIsLogin={setIsLogin} />
    )
  }

  return <Dashboard user={user} setUser={setUser} />
}

export default App