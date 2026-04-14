'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import Toolbar from './sections/Toolbar'
import TopBar from './sections/TopBar'
import ZoomControls from './sections/ZoomControls'
import Canvas from './sections/Canvas'
import type { ToolType } from './sections/Toolbar'
import type { CanvasElement } from './sections/Canvas'

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const THEME_VARS = {
  '--background': '0 0% 4%',
  '--foreground': '0 0% 95%',
  '--card': '0 0% 6%',
  '--card-foreground': '0 0% 95%',
  '--popover': '0 0% 9%',
  '--popover-foreground': '0 0% 95%',
  '--primary': '0 0% 95%',
  '--primary-foreground': '0 0% 9%',
  '--secondary': '0 0% 12%',
  '--secondary-foreground': '0 0% 95%',
  '--accent': '0 0% 18%',
  '--accent-foreground': '0 0% 95%',
  '--destructive': '0 63% 31%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '0 0% 15%',
  '--muted-foreground': '0 0% 60%',
  '--border': '0 0% 15%',
  '--input': '0 0% 20%',
  '--ring': '0 0% 60%',
  '--radius': '0.125rem',
} as React.CSSProperties

const MAX_HISTORY = 100

export default function Page() {
  const [activeTool, setActiveTool] = useState<ToolType>('pen')
  const [color, setColor] = useState('#f2f2f2')
  const [strokeWidth, setStrokeWidth] = useState(2)
  const [zoom, setZoom] = useState(1)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [elements, setElements] = useState<CanvasElement[]>([])
  const [textEditing, setTextEditing] = useState<{ active: boolean; x: number; y: number; id: string | null } | null>(null)

  const historyRef = useRef<CanvasElement[][]>([[]])
  const historyIndexRef = useRef(0)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const updateUndoRedoState = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0)
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1)
  }, [])

  const pushHistory = useCallback((newElements: CanvasElement[]) => {
    const idx = historyIndexRef.current
    historyRef.current = historyRef.current.slice(0, idx + 1)
    historyRef.current.push(newElements.map(el => ({ ...el, points: Array.isArray(el.points) ? [...el.points] : [] })))
    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift()
    } else {
      historyIndexRef.current = historyRef.current.length - 1
    }
    updateUndoRedoState()
  }, [updateUndoRedoState])

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return
    historyIndexRef.current -= 1
    const snapshot = historyRef.current[historyIndexRef.current]
    setElements(snapshot.map(el => ({ ...el, points: Array.isArray(el.points) ? [...el.points] : [] })))
    updateUndoRedoState()
  }, [updateUndoRedoState])

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return
    historyIndexRef.current += 1
    const snapshot = historyRef.current[historyIndexRef.current]
    setElements(snapshot.map(el => ({ ...el, points: Array.isArray(el.points) ? [...el.points] : [] })))
    updateUndoRedoState()
  }, [updateUndoRedoState])

  const handleAddElement = useCallback((el: CanvasElement) => {
    setElements(prev => {
      const next = [...prev, el]
      pushHistory(next)
      return next
    })
  }, [pushHistory])

  const handleUpdateElement = useCallback((id: string, updates: Partial<CanvasElement>) => {
    setElements(prev => {
      const next = prev.map(el => el.id === id ? { ...el, ...updates } : el)
      pushHistory(next)
      return next
    })
  }, [pushHistory])

  const handleRemoveElement = useCallback((id: string) => {
    setElements(prev => {
      const next = prev.filter(el => el.id !== id)
      pushHistory(next)
      return next
    })
  }, [pushHistory])

  const handleClear = useCallback(() => {
    setElements([])
    pushHistory([])
  }, [pushHistory])

  const handleZoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev * 1.2, 5))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev / 1.2, 0.1))
  }, [])

  const handleFitToScreen = useCallback(() => {
    setZoom(1)
    setPanOffset({ x: 0, y: 0 })
  }, [])

  const handleTextEditStart = useCallback((clientX: number, clientY: number) => {
    setTextEditing({ active: true, x: clientX, y: clientY, id: null })
  }, [])

  const handleTextEditEnd = useCallback((text: string) => {
    if (!textEditing) return
    const canvasX = (textEditing.x - panOffset.x) / zoom
    const canvasY = (textEditing.y - panOffset.y) / zoom
    const el: CanvasElement = {
      id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
      type: 'text',
      points: [],
      color,
      strokeWidth,
      text,
      x: canvasX,
      y: canvasY,
    }
    handleAddElement(el)
    setTextEditing(null)
  }, [textEditing, panOffset, zoom, color, strokeWidth, handleAddElement])

  const handleTextEditCancel = useCallback(() => {
    setTextEditing(null)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (textEditing?.active) return

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') {
        e.preventDefault()
        handleRedo()
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault()
        handleUndo()
        return
      }

      // Tool shortcuts
      switch (e.key) {
        case 'p': setActiveTool('pen'); break
        case 'l': setActiveTool('line'); break
        case 'a': setActiveTool('arrow'); break
        case 'r': setActiveTool('rectangle'); break
        case 'c': setActiveTool('circle'); break
        case 't': setActiveTool('text'); break
        case 'e': setActiveTool('eraser'); break
        case 'v': case 's': setActiveTool('select'); break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleUndo, handleRedo, textEditing])

  // Mouse wheel zoom
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? 0.9 : 1.1
        setZoom(prev => Math.max(0.1, Math.min(5, prev * delta)))
      }
    }
    window.addEventListener('wheel', handleWheel, { passive: false })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans overflow-hidden">
        <Canvas
          elements={elements}
          activeTool={activeTool}
          color={color}
          strokeWidth={strokeWidth}
          zoom={zoom}
          panOffset={panOffset}
          onAddElement={handleAddElement}
          onUpdateElement={handleUpdateElement}
          onRemoveElement={handleRemoveElement}
          onPanChange={setPanOffset}
          textEditing={textEditing}
          onTextEditStart={handleTextEditStart}
          onTextEditEnd={handleTextEditEnd}
          onTextEditCancel={handleTextEditCancel}
        />
        <Toolbar activeTool={activeTool} onToolChange={setActiveTool} />
        <TopBar
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClear={handleClear}
          color={color}
          onColorChange={setColor}
          strokeWidth={strokeWidth}
          onStrokeWidthChange={setStrokeWidth}
        />
        <ZoomControls
          zoom={zoom}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onFitToScreen={handleFitToScreen}
        />
      </div>
    </ErrorBoundary>
  )
}
