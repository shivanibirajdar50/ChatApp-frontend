import React, { useState, useRef } from 'react'

function ImageCropper({ image, onCrop, onCancel }) {
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const canvasRef = useRef(null)
  const imageRef = useRef(null)

  React.useEffect(() => {
    if (imageRef.current) {
      drawImage()
    }
  }, [zoom, rotation, position, image])

  const drawImage = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const img = imageRef.current
    
    if (!img || !ctx) return

    // Set canvas size (square crop area)
    const size = 400
    canvas.width = size
    canvas.height = size

    // Clear canvas
    ctx.clearRect(0, 0, size, size)

    // Save context state
    ctx.save()

    // Center the image
    ctx.translate(size / 2, size / 2)
    ctx.rotate((rotation * Math.PI) / 180)
    ctx.scale(zoom, zoom)
    
    // Draw image
    const imgWidth = img.width
    const imgHeight = img.height
    const scale = Math.max(size / imgWidth, size / imgHeight) * 0.8
    
    ctx.drawImage(
      img,
      -imgWidth / 2 + position.x,
      -imgHeight / 2 + position.y,
      imgWidth,
      imgHeight
    )

    // Draw circle crop mask
    ctx.restore()
    
    // Draw circle overlay
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, size / 2 - 2, 0, 2 * Math.PI)
    ctx.strokeStyle = '#667eea'
    ctx.lineWidth = 4
    ctx.stroke()
    
    // Draw grid lines
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.lineWidth = 1
    for (let i = 1; i <= 2; i++) {
      const x = (size / 3) * i
      ctx.moveTo(x, 0)
      ctx.lineTo(x, size)
      ctx.moveTo(0, x)
      ctx.lineTo(size, x)
      ctx.stroke()
    }
  }

  const handleMouseDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const scaleX = e.currentTarget.width / rect.width
    const scaleY = e.currentTarget.height / rect.height
    
    setIsDragging(true)
    setDragStart({
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      posX: position.x,
      posY: position.y
    })
  }

  const handleMouseMove = (e) => {
    if (!isDragging) return
    
    const rect = e.currentTarget.getBoundingClientRect()
    const scaleX = e.currentTarget.width / rect.width
    const scaleY = e.currentTarget.height / rect.height
    
    const currentX = (e.clientX - rect.left) * scaleX
    const currentY = (e.clientY - rect.top) * scaleY
    
    const dx = currentX - dragStart.x
    const dy = currentY - dragStart.y
    
    setPosition({
      x: dragStart.posX + dx * 0.5,
      y: dragStart.posY + dy * 0.5
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.1, 3))
  }

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.1, 0.5))
  }

  const handleRotate = () => {
    setRotation(prev => prev + 90)
  }

  const handleReset = () => {
    setZoom(1)
    setRotation(0)
    setPosition({ x: 0, y: 0 })
  }

  const handleCrop = () => {
    const canvas = canvasRef.current
    const croppedImage = canvas.toDataURL('image/jpeg', 0.9)
    onCrop(croppedImage)
  }

  return (
    <div className="cropper-overlay">
      <div className="cropper-modal">
        <div className="cropper-header">
          <h3>Adjust Profile Picture</h3>
          <button className="cropper-close" onClick={onCancel}>✕</button>
        </div>

        <div className="cropper-canvas-container">
          <canvas
            ref={canvasRef}
            className="cropper-canvas"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />
          <img
            ref={imageRef}
            src={image}
            alt="Preview"
            style={{ display: 'none' }}
            onLoad={() => drawImage()}
          />
        </div>

        <div className="cropper-controls">
          <button className="cropper-btn" onClick={handleZoomOut}>
            <span>🔍</span> Zoom Out
          </button>
          <button className="cropper-btn" onClick={handleZoomIn}>
            <span>🔍</span> Zoom In
          </button>
          <button className="cropper-btn" onClick={handleRotate}>
            <span>🔄</span> Rotate
          </button>
          <button className="cropper-btn" onClick={handleReset}>
            <span>⟳</span> Reset
          </button>
        </div>

        <div className="cropper-actions">
          <button className="cropper-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button className="cropper-save" onClick={handleCrop}>
            ✓ Apply & Save
          </button>
        </div>
      </div>
    </div>
  )
}

export default ImageCropper