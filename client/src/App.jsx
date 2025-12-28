import { useState, useRef, useEffect, useCallback } from 'react'
import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001'

function App() {
  const canvasRef = useRef(null)
  const [socket, setSocket] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const [roomId, setRoomId] = useState('')
  const [currentRoom, setCurrentRoom] = useState('')
  const [isDrawing, setIsDrawing] = useState(false)
  const [tool, setTool] = useState('pen')
  const [color, setColor] = useState('#000000')
  const [lineWidth, setLineWidth] = useState(3)
  const [drawings, setDrawings] = useState([])
  const lastPoint = useRef(null)
  const currentPath = useRef([])

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling']
    })

    newSocket.on('connect', () => {
      console.log('Connected to server')
      setIsConnected(true)
    })

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server')
      setIsConnected(false)
    })

    newSocket.on('load-drawing', (drawingData) => {
      setDrawings(drawingData)
    })

    newSocket.on('draw', (drawingData) => {
      setDrawings(prev => [...prev, drawingData])
    })

    newSocket.on('clear-canvas', () => {
      setDrawings([])
    })

    newSocket.on('undo', () => {
      setDrawings(prev => prev.slice(0, -1))
    })

    setSocket(newSocket)

    return () => {
      newSocket.close()
    }
  }, [])

  // Redraw canvas when drawings change
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    drawings.forEach(drawing => {
      drawPath(ctx, drawing)
    })
  }, [drawings])

  // Resize canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resizeCanvas = () => {
      const container = canvas.parentElement
      canvas.width = container.clientWidth - 40
      canvas.height = container.clientHeight - 40

      // Redraw after resize
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      drawings.forEach(drawing => {
        drawPath(ctx, drawing)
      })
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [drawings])

  const drawPath = (ctx, drawing) => {
    if (!drawing.points || drawing.points.length < 2) return

    ctx.beginPath()
    ctx.strokeStyle = drawing.color
    ctx.lineWidth = drawing.lineWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (drawing.tool === 'eraser') {
      ctx.strokeStyle = 'white'
    }

    ctx.moveTo(drawing.points[0].x, drawing.points[0].y)
    for (let i = 1; i < drawing.points.length; i++) {
      ctx.lineTo(drawing.points[i].x, drawing.points[i].y)
    }
    ctx.stroke()
  }

  const getCoordinates = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()

    if (e.touches) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      }
    }

    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }

  const startDrawing = useCallback((e) => {
    e.preventDefault()
    const coords = getCoordinates(e)
    setIsDrawing(true)
    lastPoint.current = coords
    currentPath.current = [coords]
  }, [])

  const draw = useCallback((e) => {
    if (!isDrawing) return
    e.preventDefault()

    const coords = getCoordinates(e)
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    ctx.beginPath()
    ctx.strokeStyle = tool === 'eraser' ? 'white' : color
    ctx.lineWidth = lineWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
    ctx.lineTo(coords.x, coords.y)
    ctx.stroke()

    lastPoint.current = coords
    currentPath.current.push(coords)
  }, [isDrawing, tool, color, lineWidth])

  const stopDrawing = useCallback(() => {
    if (!isDrawing) return

    setIsDrawing(false)

    if (currentPath.current.length > 1 && socket && currentRoom) {
      const drawingData = {
        points: currentPath.current,
        color: color,
        lineWidth: lineWidth,
        tool: tool
      }

      setDrawings(prev => [...prev, drawingData])
      socket.emit('draw', { roomId: currentRoom, drawingData })
    }

    currentPath.current = []
    lastPoint.current = null
  }, [isDrawing, socket, currentRoom, color, lineWidth, tool])

  const joinRoom = () => {
    if (roomId.trim() && socket) {
      socket.emit('join-room', roomId.trim())
      setCurrentRoom(roomId.trim())
    }
  }

  const clearCanvas = () => {
    setDrawings([])
    if (socket && currentRoom) {
      socket.emit('clear-canvas', currentRoom)
    }
  }

  const undo = () => {
    setDrawings(prev => prev.slice(0, -1))
    if (socket && currentRoom) {
      socket.emit('undo', currentRoom)
    }
  }

  const downloadCanvas = () => {
    const canvas = canvasRef.current
    const link = document.createElement('a')
    link.download = 'whiteboard.png'
    link.href = canvas.toDataURL()
    link.click()
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Online Whiteboard</h1>
        <div className="room-info">
          <input
            type="text"
            placeholder="Room ID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && joinRoom()}
          />
          <button onClick={joinRoom}>Join Room</button>
          {currentRoom && <span>Room: {currentRoom}</span>}
          <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </header>

      <div className="toolbar">
        <div className="tool-group">
          <button
            className={tool === 'pen' ? 'active' : ''}
            onClick={() => setTool('pen')}
          >
            Pen
          </button>
          <button
            className={tool === 'eraser' ? 'active' : ''}
            onClick={() => setTool('eraser')}
          >
            Eraser
          </button>
        </div>

        <div className="tool-group">
          <label>Color:</label>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        </div>

        <div className="tool-group">
          <label>Size: {lineWidth}</label>
          <input
            type="range"
            min="1"
            max="50"
            value={lineWidth}
            onChange={(e) => setLineWidth(parseInt(e.target.value))}
          />
        </div>

        <div className="tool-group">
          <button onClick={undo}>Undo</button>
          <button onClick={clearCanvas}>Clear</button>
          <button onClick={downloadCanvas}>Download</button>
        </div>
      </div>

      <div className="canvas-container">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>
    </div>
  )
}

export default App
