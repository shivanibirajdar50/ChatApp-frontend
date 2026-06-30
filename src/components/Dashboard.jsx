import React, { useState, useEffect } from 'react'
import Chat from './Chat'
import Settings from './Settings'
import api from '../utils/api'
import io from 'socket.io-client'

// ✅ Get the socket URL from environment variables
const SOCKET_URL = import.meta.env.VITE_API_URL || 'https://chatapp-backend-yzdy.onrender.com';
console.log('🔌 Socket URL:', SOCKET_URL);

function Dashboard({ user, setUser }) {
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [socket, setSocket] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    if (!user || !user.id) return

    console.log('📱 Initializing socket for user:', user.id);
    
    // ✅ Use the SOCKET_URL from environment variable
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 20000
    })
    
    newSocket.on('connect', () => {
      console.log('✅ Socket connected! ID:', newSocket.id);
      newSocket.emit('join', user.id.toString())
    })

    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
    })

    newSocket.on('onlineUsers', (usersList) => {
      console.log('👥 Online users:', usersList);
      const onlineIds = usersList.map(id => id.toString())
      setOnlineUsers(onlineIds)
    })

    setSocket(newSocket)

    return () => {
      console.log('🔌 Disconnecting socket...');
      if (newSocket) newSocket.close()
    }
  }, [user])

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users')
      if (response.data.success) {
        setUsers(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    if (socket) socket.close()
    setUser(null)
  }

  // ✅ Fix: Use SOCKET_URL instead of hardcoded localhost
  const getProfilePicUrl = (profilePic, name) => {
    if (profilePic) {
      // Remove /uploads/ from the path if it exists
      const picPath = profilePic.startsWith('/') ? profilePic : `/${profilePic}`;
      return `${SOCKET_URL}${picPath}`;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=667eea&color=fff`
  }

  return (
    <div className="app">
      <div className="dashboard">
        <div className="sidebar">
          <div className="sidebar-header">
            <div className="user-info">
              <img 
                src={getProfilePicUrl(user.profilePic, user.name)}
                alt="Profile"
                className="avatar"
                style={{ objectFit: 'cover', cursor: 'pointer' }}
                onClick={() => setShowSettings(true)}
              />
              <div className="user-details">
                <h3>{user.name}</h3>
                <p>🟢 Online</p>
              </div>
            </div>
            <input
              type="text"
              placeholder="Search users..."
              className="search-box"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="users-list">
            <h4>CONTACTS ({filteredUsers.length})</h4>
            {filteredUsers.map(u => (
              <div
                key={u._id}
                className={`user-item ${selectedUser?._id === u._id ? 'active' : ''}`}
                onClick={() => setSelectedUser(u)}
              >
                <div className="user-avatar" style={{ position: 'relative' }}>
                  <img 
                    src={getProfilePicUrl(u.profilePic, u.name)}
                    alt={u.name}
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div className={`status-dot ${onlineUsers.includes(u._id) ? 'online' : 'offline'}`} />
                </div>
                <div style={{ flex: 1 }}>
                  <div className="user-name">{u.name}</div>
                  <div className="user-status-text">
                    {onlineUsers.includes(u._id) ? 'Online' : 'Offline'}
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <div className="chat-area">
          {selectedUser ? (
            <Chat
              currentUser={user}
              selectedUser={selectedUser}
              socket={socket}
              onlineUsers={onlineUsers}
            />
          ) : (
            <div className="empty-chat">
              <div className="empty-chat-icon">💬</div>
              <h3>Welcome to ChatApp</h3>
              <p>Select a user to start chatting</p>
            </div>
          )}
        </div>
      </div>

      {showSettings && (
        <Settings user={user} setUser={setUser} onClose={() => setShowSettings(false)} />
      )}
    </div>
  )
}

export default Dashboard