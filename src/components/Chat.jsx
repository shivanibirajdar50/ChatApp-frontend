import React, { useState, useEffect, useRef } from 'react'
import api from '../utils/api'

function Chat({ currentUser, selectedUser, socket, onlineUsers }) {
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  const isReceiverOnline = onlineUsers?.includes(selectedUser?._id) || false

  const getProfilePicUrl = (profilePic, name) => {
    if (profilePic) return `http://localhost:5050${profilePic}`
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=667eea&color=fff&size=48&bold=true`
  }

  useEffect(() => {
    if (selectedUser && currentUser) {
      fetchMessages()
    }
  }, [selectedUser, currentUser])

  // Mark messages as read when conversation is open
  useEffect(() => {
    if (messages.length > 0 && selectedUser) {
      const unreadMessages = messages.filter(
        msg => msg.sender?._id === selectedUser._id && !msg.isRead
      )
      
      if (unreadMessages.length > 0) {
        markMessagesAsRead(unreadMessages)
      }
    }
  }, [messages, selectedUser])

  useEffect(() => {
    if (!socket) return

    const handleReceiverMessage = (message) => {
      setMessages(prev => {
        if (prev.some(m => m._id === message._id)) return prev
        return [...prev, message]
      })
      
      if (message.sender?._id === selectedUser._id) {
        markSingleMessageAsRead(message._id)
      }
    }

    const handleMessageSent = (message) => {
      setMessages(prev => prev.map(msg => 
        msg._id === message._id || (msg.isPending && msg.message === message.message)
          ? { ...message, isPending: false }
          : msg
      ))
    }

    const handleMessageRead = ({ messageId }) => {
      setMessages(prev => prev.map(msg => 
        msg._id === messageId ? { ...msg, isRead: true } : msg
      ))
    }

    const handleUserTyping = ({ sender }) => {
      if (sender === selectedUser?._id) setIsTyping(true)
    }

    const handleUserStopTyping = ({ sender }) => {
      if (sender === selectedUser?._id) setIsTyping(false)
    }

    socket.on('receiverMessage', handleReceiverMessage)
    socket.on('messageSent', handleMessageSent)
    socket.on('messageRead', handleMessageRead)
    socket.on('userTyping', handleUserTyping)
    socket.on('userStopTyping', handleUserStopTyping)

    return () => {
      socket.off('receiverMessage', handleReceiverMessage)
      socket.off('messageSent', handleMessageSent)
      socket.off('messageRead', handleMessageRead)
      socket.off('userTyping', handleUserTyping)
      socket.off('userStopTyping', handleUserStopTyping)
    }
  }, [socket, selectedUser, currentUser])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchMessages = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/messages/${currentUser.id}/${selectedUser._id}`)
      if (response.data.success) {
        setMessages(response.data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const markMessagesAsRead = async (unreadMessages) => {
    for (const msg of unreadMessages) {
      await markSingleMessageAsRead(msg._id)
    }
  }

  const markSingleMessageAsRead = async (messageId) => {
    try {
      await api.put(`/messages/read/${messageId}`)
      
      socket.emit('markAsRead', {
        messageId: messageId,
        sender: selectedUser._id,
        receiver: currentUser.id
      })
    } catch (error) {
      console.error('Failed to mark message as read:', error)
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return

    const messageData = {
      sender: currentUser.id.toString(),
      receiver: selectedUser._id.toString(),
      message: newMessage,
      fileURL: ''
    }

    const tempId = Date.now().toString()
    const optimisticMessage = {
      _id: tempId,
      sender: { _id: currentUser.id, name: currentUser.name },
      receiver: { _id: selectedUser._id, name: selectedUser.name },
      message: newMessage,
      isRead: false,
      createdAt: new Date().toISOString(),
      isPending: true
    }
    
    setMessages(prev => [...prev, optimisticMessage])
    socket.emit('sendMessage', messageData)
    setNewMessage('')
    stopTyping()
  }

  const handleTyping = (e) => {
    setNewMessage(e.target.value)
    
    if (newMessage.length === 0) return
    
    socket.emit('typing', {
      sender: currentUser.id.toString(),
      receiver: selectedUser._id.toString(),
      senderName: currentUser.name
    })

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    typingTimeoutRef.current = setTimeout(stopTyping, 1000)
  }

  const stopTyping = () => {
    socket.emit('stopTyping', {
      sender: currentUser.id.toString(),
      receiver: selectedUser._id.toString()
    })
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const formatTime = (date) => {
    if (!date) return ''
    return new Date(date).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    })
  }

  // Get message status - USING ONLY EMOJI/ICON, NO TEXT TICKS
  const getMessageStatusIcon = (msg) => {
    if (msg.sender?._id !== currentUser.id && msg.sender !== currentUser.id) {
      return null
    }
    
    if (msg.isPending) {
      return <span className="message-status pending" title="Sending...">⏳</span>
    }
    
    if (msg.isRead) {
      return <span className="message-status read" title="Read">✓✓</span>
    }
    
    if (isReceiverOnline) {
      return <span className="message-status delivered" title="Delivered">✓✓</span>
    }
    
    return <span className="message-status sent" title="Sent">✓</span>
  }

  if (!selectedUser) return null

  return (
    <>
      <div className="chat-header">
        <div className="chat-user-info">
          <img 
            src={getProfilePicUrl(selectedUser.profilePic, selectedUser.name)}
            alt={selectedUser.name}
            className="chat-avatar"
          />
          <div className="chat-user-details">
            <h3>{selectedUser.name}</h3>
            {isTyping ? (
              <div className="typing-status">
                <span>Typing</span>
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            ) : (
              <div className={isReceiverOnline ? 'online-status-badge' : 'offline-status-badge'}>
                {isReceiverOnline ? '🟢 Online' : '⚫ Offline'}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="messages-container">
        {loading ? (
          <div className="loading-messages">
            <div className="loading-spinner"></div>
            <span>Loading messages...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-messages">
            <p>No messages yet. Send a message to start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isSent = msg.sender?._id === currentUser.id || msg.sender === currentUser.id
              return (
                <div key={msg._id} className={`message ${isSent ? 'sent' : 'received'}`}>
                  <div className="message-content">
                    <div className="message-text">{msg.message}</div>
                    <div className="message-footer">
                      <span className="message-time">{formatTime(msg.createdAt)}</span>
                      {isSent && getMessageStatusIcon(msg)}
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <form className="input-area" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Type a message..."
          value={newMessage}
          onChange={handleTyping}
          autoFocus
        />
        <button type="submit" className="send-btn" disabled={!newMessage.trim()}>
          Send
        </button>
      </form>
    </>
  )
}

export default Chat