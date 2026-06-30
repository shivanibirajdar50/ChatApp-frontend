import React, { useState, useRef } from 'react'
import api from '../utils/api'
import ImageCropper from './ImageCropper'

function Settings({ user, setUser, onClose }) {
  const [activeTab, setActiveTab] = useState('profile')
  const [name, setName] = useState(user.name || '')
  const [email, setEmail] = useState(user.email || '')
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [profilePreview, setProfilePreview] = useState(null)
  const [showCropper, setShowCropper] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const fileInputRef = useRef(null)

  const getProfilePicUrl = () => {
    if (profilePreview) return profilePreview
    if (user.profilePic && user.profilePic !== '') {
      return `http://localhost:5050${user.profilePic}`
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=667eea&color=fff&size=140&bold=true`
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const response = await api.put('/profile', { name, email })
      if (response.data.success) {
        const updatedUser = { ...user, name: response.data.data.name, email: response.data.data.email }
        localStorage.setItem('user', JSON.stringify(updatedUser))
        setUser(updatedUser)
        setMessage({ type: 'success', text: 'Profile updated successfully!' })
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Update failed' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      return
    }
    
    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      return
    }

    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const response = await api.put('/change-password', { oldPassword, newPassword })
      if (response.data.success) {
        setMessage({ type: 'success', text: 'Password changed successfully!' })
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Password change failed' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please select an image file' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image size should be less than 5MB' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      setSelectedImage(event.target.result)
      setShowCropper(true)
    }
    reader.readAsDataURL(file)
  }

  const handleCropComplete = async (croppedImage) => {
    setShowCropper(false)
    setProfilePreview(croppedImage)
    
    // Convert base64 to blob for upload
    const blob = await fetch(croppedImage).then(res => res.blob())
    const formData = new FormData()
    formData.append('profilePic', blob, 'profile.jpg')

    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const response = await api.post('/upload-profile-pic', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      
      if (response.data.success) {
        const updatedUser = { ...user, profilePic: response.data.data.profilePic }
        localStorage.setItem('user', JSON.stringify(updatedUser))
        setUser(updatedUser)
        setProfilePreview(null)
        setMessage({ type: 'success', text: 'Profile picture updated successfully!' })
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Upload failed' })
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone!')) {
      setLoading(true)
      try {
        await api.delete('/delete-account')
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.reload()
      } catch (error) {
        setMessage({ type: 'error', text: 'Account deletion failed' })
        setTimeout(() => setMessage({ type: '', text: '' }), 3000)
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <>
      <div className="settings-overlay">
        <div className="settings-modal">
          <div className="settings-header">
            <h2>Settings</h2>
            <button className="close-btn" onClick={onClose}>✕</button>
          </div>

          <div className="settings-tabs">
            <button className={`tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
              👤 Profile
            </button>
            <button className={`tab ${activeTab === 'security' ? 'active' : ''}`} onClick={() => setActiveTab('security')}>
              🔒 Security
            </button>
            <button className={`tab ${activeTab === 'about' ? 'active' : ''}`} onClick={() => setActiveTab('about')}>
              ℹ️ About
            </button>
          </div>

          <div className="settings-content">
            {message.text && (
              <div className={`settings-message ${message.type}`}>
                {message.text}
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="profile-section">
                <div className="profile-pic-section">
                  <div className="profile-pic-container">
                    <img 
                      src={getProfilePicUrl()} 
                      alt="Profile" 
                      className="profile-pic-large"
                    />
                    <button className="change-pic-btn" onClick={() => fileInputRef.current.click()}>
                      📷 {user.profilePic ? 'Change Photo' : 'Upload Photo'}
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: 'none' }}
                      accept="image/jpeg,image/png,image/jpg,image/gif,image/webp"
                      onChange={handleFileSelect}
                    />
                    {user.profilePic && (
                      <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                        Click to change your profile picture
                      </p>
                    )}
                  </div>
                </div>

                <form className="settings-form" onSubmit={handleUpdateProfile}>
                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="Enter your email"
                    />
                  </div>
                  <button type="submit" className="save-btn" disabled={loading}>
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'security' && (
              <div>
                <form className="settings-form" onSubmit={handleChangePassword}>
                  <div className="form-group">
                    <label>Current Password</label>
                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      required
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="form-group">
                    <label>New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      placeholder="Min 6 characters"
                    />
                  </div>
                  <div className="form-group">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Confirm new password"
                    />
                  </div>
                  <button type="submit" className="save-btn" disabled={loading}>
                    {loading ? 'Changing...' : 'Change Password'}
                  </button>
                </form>

                <div className="danger-zone">
                  <h3>⚠️ Danger Zone</h3>
                  <p>Once you delete your account, all your data will be permanently lost.</p>
                  <button className="delete-account-btn" onClick={handleDeleteAccount}>
                    Delete Account
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="about-section">
                <div className="app-info">
                  <h3>ChatApp</h3>
                  <p>Version 1.0.0</p>
                  <p>A real-time messaging application with secure authentication</p>
                </div>
                
                <div className="user-info-details">
                  <h4>Account Info</h4>
                  <div className="info-row">
                    <span>Member since:</span>
                    <span>{new Date(user.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="info-row">
                    <span>User ID:</span>
                    <span className="user-id">{user.id}</span>
                  </div>
                </div>

                <div className="features-list">
                  <h4>Features</h4>
                  <ul>
                    <li>✓ Real-time messaging</li>
                    <li>✓ Profile pictures</li>
                    <li>✓ Online/Offline status</li>
                    <li>✓ Typing indicators</li>
                    <li>✓ Read receipts</li>
                    <li>✓ Secure authentication</li>
                    <li>✓ Image cropping & adjustment</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showCropper && (
        <ImageCropper
          image={selectedImage}
          onCrop={handleCropComplete}
          onCancel={() => setShowCropper(false)}
        />
      )}
    </>
  )
}

export default Settings