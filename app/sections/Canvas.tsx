'use client'

import React, { useRef, useEffect, useCallback } from 'react'
import type { ToolType } from './Toolbar'

export interface CanvasElement {
  id: string
  type: 'pen' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'text'
  points: { x: number; y: number }[]
  color: string
  strokeWidth: number
  text?: string
  x?: number
  y?: number
  width?: number
  height?: number
}

interface CanvasProps {
  elements: CanvasElement[]
  activeTool: ToolType
  color: string
  strokeWidth: number
  zoom: number
  panOffset: { x: number; y: number }
  onAddElement: (el: CanvasElement) => void
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void
  onRemoveElement: (id: string) => void
  onPanChange: (offset: { x: number; y: number }) => void
  textEditing: { active: boolean; x: number; y: number; id: string | null } | null
  onTextEditStart: (x: number, y: number) => void
  onTextEditEnd: (text: string) => void
  onTextEditCancel: () => void
}

function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export default function Canvas({
  elements, activeTool, color, strokeWidth, zoom, panOffset,
  onAddElement, onUpdateElement, onRemoveElement, onPanChange,
  textEditing, onTextEditStart, onTextEditEnd, onTextEditCancel,
}: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const currentElementRef = useRef<CanvasElement | null>(null)
  const startPointRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const isPanningRef = useRef(false)
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const panOffsetStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const selectedElementRef = useRef<string | null>(null)
  const selectOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const toCanvasCoords = useCallback((clientX: number, clientY: number) => {
    return {
      x: (clientX - panOffset.x) / zoom,
      y: (clientY - panOffset.y) / zoom,
    }
  }, [zoom, panOffset])

  const drawElement = useCallback((ctx: CanvasRenderingContext2D, el: CanvasElement) => {
    ctx.strokeStyle = el.color
    ctx.fillStyle = el.color
    ctx.lineWidth = el.strokeWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    switch (el.type) {
      case 'pen': {
        if (!Array.isArray(el.points) || el.points.length < 2) return
        ctx.beginPath()
        ctx.moveTo(el.points[0].x, el.points[0].y)
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y)
        }
        ctx.stroke()
        break
      }
      case 'line': {
        if (!Array.isArray(el.points) || el.points.length < 2) return
        ctx.beginPath()
        ctx.moveTo(el.points[0].x, el.points[0].y)
        ctx.lineTo(el.points[1].x, el.points[1].y)
        ctx.stroke()
        break
      }
      case 'arrow': {
        if (!Array.isArray(el.points) || el.points.length < 2) return
        const p0 = el.points[0]
        const p1 = el.points[1]
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        ctx.lineTo(p1.x, p1.y)
        ctx.stroke()
        const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x)
        const headLen = 12 + el.strokeWidth * 2
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p1.x - headLen * Math.cos(angle - Math.PI / 6), p1.y - headLen * Math.sin(angle - Math.PI / 6))
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p1.x - headLen * Math.cos(angle + Math.PI / 6), p1.y - headLen * Math.sin(angle + Math.PI / 6))
        ctx.stroke()
        break
      }
      case 'rectangle': {
        const w = el.width ?? 0
        const h = el.height ?? 0
        const x = el.x ?? 0
        const y = el.y ?? 0
        ctx.strokeRect(x, y, w, h)
        break
      }
      case 'circle': {
        const cx = (el.x ?? 0) + (el.width ?? 0) / 2
        const cy = (el.y ?? 0) + (el.height ?? 0) / 2
        const rx = Math.abs((el.width ?? 0) / 2)
        const ry = Math.abs((el.height ?? 0) / 2)
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
        break
      }
      case 'text': {
        if (!el.text) return
        const fontSize = Math.max(14, el.strokeWidth * 4)
        ctx.font = `${fontSize}px system-ui, -apple-system, sans-serif`
        ctx.fillStyle = el.color
        const lines = el.text.split('\n')
        lines.forEach((line, i) => {
          ctx.fillText(line, el.x ?? 0, (el.y ?? 0) + fontSize + i * (fontSize + 4))
        })
        break
      }
    }
  }, [])

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate(panOffset.x, panOffset.y)
    ctx.scale(zoom, zoom)

    for (const el of elements) {
      drawElement(ctx, el)
    }

    const cur = currentElementRef.current
    if (cur) {
      drawElement(ctx, cur)
    }

    ctx.restore()
  }, [elements, zoom, panOffset, drawElement])

  useEffect(() => {
    render()
  }, [render])

  useEffect(() => {
    const handleResize = () => render()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [render])

  const hitTest = useCallback((x: number, y: number): CanvasElement | null => {
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i]
      const threshold = Math.max(el.strokeWidth, 8)
      switch (el.type) {
        case 'pen': {
          if (!Array.isArray(el.points)) continue
          for (const p of el.points) {
            if (Math.abs(p.x - x) < threshold && Math.abs(p.y - y) < threshold) return el
          }
          break
        }
        case 'line':
        case 'arrow': {
          if (!Array.isArray(el.points) || el.points.length < 2) continue
          const p0 = el.points[0]
          const p1 = el.points[1]
          const dist = distToSegment(x, y, p0.x, p0.y, p1.x, p1.y)
          if (dist < threshold) return el
          break
        }
        case 'rectangle': {
          const ex = el.x ?? 0
          const ey = el.y ?? 0
          const ew = el.width ?? 0
          const eh = el.height ?? 0
          const minX = Math.min(ex, ex + ew)
          const maxX = Math.max(ex, ex + ew)
          const minY = Math.min(ey, ey + eh)
          const maxY = Math.max(ey, ey + eh)
          if (x >= minX - threshold && x <= maxX + threshold && y >= minY - threshold && y <= maxY + threshold) {
            if (x <= minX + threshold || x >= maxX - threshold || y <= minY + threshold || y >= maxY - threshold) {
              return el
            }
          }
          break
        }
        case 'circle': {
          const cx = (el.x ?? 0) + (el.width ?? 0) / 2
          const cy = (el.y ?? 0) + (el.height ?? 0) / 2
          const rx = Math.abs((el.width ?? 0) / 2)
          const ry = Math.abs((el.height ?? 0) / 2)
          if (rx === 0 || ry === 0) continue
          const nx = (x - cx) / rx
          const ny = (y - cy) / ry
          const d = Math.sqrt(nx * nx + ny * ny)
          if (Math.abs(d - 1) < threshold / Math.max(rx, ry)) return el
          break
        }
        case 'text': {
          const fontSize = Math.max(14, el.strokeWidth * 4)
          const lines = (el.text ?? '').split('\n')
          const textH = lines.length * (fontSize + 4)
          const textW = Math.max(...lines.map(l => l.length * fontSize * 0.6), 20)
          if (x >= (el.x ?? 0) - 4 && x <= (el.x ?? 0) + textW + 4 && y >= (el.y ?? 0) - 4 && y <= (el.y ?? 0) + textH + 4) {
            return el
          }
          break
        }
      }
    }
    return null
  }, [elements])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      isPanningRef.current = true
      panStartRef.current = { x: e.clientX, y: e.clientY }
      panOffsetStartRef.current = { ...panOffset }
      return
    }

    const { x, y } = toCanvasCoords(e.clientX, e.clientY)

    if (activeTool === 'text') {
      onTextEditStart(e.clientX, e.clientY)
      return
    }

    if (activeTool === 'eraser') {
      const hit = hitTest(x, y)
      if (hit) onRemoveElement(hit.id)
      return
    }

    if (activeTool === 'select') {
      const hit = hitTest(x, y)
      if (hit) {
        selectedElementRef.current = hit.id
        drawingRef.current = true
        const elX = hit.x ?? (Array.isArray(hit.points) && hit.points.length > 0 ? hit.points[0].x : 0)
        const elY = hit.y ?? (Array.isArray(hit.points) && hit.points.length > 0 ? hit.points[0].y : 0)
        selectOffsetRef.current = { x: x - elX, y: y - elY }
      }
      return
    }

    drawingRef.current = true
    startPointRef.current = { x, y }

    if (activeTool === 'pen') {
      currentElementRef.current = {
        id: genId(), type: 'pen', points: [{ x, y }], color, strokeWidth,
      }
    } else if (activeTool === 'line') {
      currentElementRef.current = {
        id: genId(), type: 'line', points: [{ x, y }, { x, y }], color, strokeWidth,
      }
    } else if (activeTool === 'arrow') {
      currentElementRef.current = {
        id: genId(), type: 'arrow', points: [{ x, y }, { x, y }], color, strokeWidth,
      }
    } else if (activeTool === 'rectangle') {
      currentElementRef.current = {
        id: genId(), type: 'rectangle', points: [], color, strokeWidth, x, y, width: 0, height: 0,
      }
    } else if (activeTool === 'circle') {
      currentElementRef.current = {
        id: genId(), type: 'circle', points: [], color, strokeWidth, x, y, width: 0, height: 0,
      }
    }
  }, [activeTool, color, strokeWidth, zoom, panOffset, toCanvasCoords, hitTest, onRemoveElement, onTextEditStart])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanningRef.current) {
      onPanChange({
        x: panOffsetStartRef.current.x + (e.clientX - panStartRef.current.x),
        y: panOffsetStartRef.current.y + (e.clientY - panStartRef.current.y),
      })
      return
    }

    if (!drawingRef.current) return
    const { x, y } = toCanvasCoords(e.clientX, e.clientY)

    if (activeTool === 'select' && selectedElementRef.current) {
      const el = elements.find(e => e.id === selectedElementRef.current)
      if (!el) return
      const dx = x - selectOffsetRef.current.x
      const dy = y - selectOffsetRef.current.y
      if (el.type === 'pen' || el.type === 'line' || el.type === 'arrow') {
        const origX = el.x ?? (Array.isArray(el.points) && el.points.length > 0 ? el.points[0].x : 0)
        const origY = el.y ?? (Array.isArray(el.points) && el.points.length > 0 ? el.points[0].y : 0)
        const offsetX = dx - origX
        const offsetY = dy - origY
        onUpdateElement(el.id, {
          points: Array.isArray(el.points) ? el.points.map(p => ({ x: p.x + offsetX, y: p.y + offsetY })) : [],
        })
      } else {
        onUpdateElement(el.id, { x: dx, y: dy })
      }
      selectOffsetRef.current = { x: x - dx, y: y - dy }
      return
    }

    if (activeTool === 'eraser') {
      const hit = hitTest(x, y)
      if (hit) onRemoveElement(hit.id)
      return
    }

    const cur = currentElementRef.current
    if (!cur) return

    if (cur.type === 'pen') {
      cur.points.push({ x, y })
    } else if (cur.type === 'line' || cur.type === 'arrow') {
      cur.points[1] = { x, y }
    } else if (cur.type === 'rectangle' || cur.type === 'circle') {
      cur.width = x - (cur.x ?? 0)
      cur.height = y - (cur.y ?? 0)
    }

    render()
  }, [activeTool, elements, zoom, panOffset, toCanvasCoords, hitTest, onRemoveElement, onUpdateElement, render, onPanChange])

  const handleMouseUp = useCallback(() => {
    if (isPanningRef.current) {
      isPanningRef.current = false
      return
    }

    if (activeTool === 'select') {
      selectedElementRef.current = null
      drawingRef.current = false
      return
    }

    if (drawingRef.current && currentElementRef.current) {
      onAddElement(currentElementRef.current)
      currentElementRef.current = null
    }
    drawingRef.current = false
  }, [activeTool, onAddElement])

  const getCursor = () => {
    switch (activeTool) {
      case 'pen': return 'crosshair'
      case 'line': case 'arrow': case 'rectangle': case 'circle': return 'crosshair'
      case 'text': return 'text'
      case 'eraser': return 'pointer'
      case 'select': return 'move'
      default: return 'default'
    }
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full"
        style={{ cursor: getCursor() }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      {textEditing?.active && (
        <textarea
          ref={textareaRef}
          autoFocus
          className="fixed z-[100] bg-transparent border border-ring/50 text-foreground outline-none resize-none p-1 rounded-sm"
          style={{
            left: textEditing.x,
            top: textEditing.y,
            fontSize: Math.max(14, strokeWidth * 4),
            color: color,
            minWidth: 120,
            minHeight: 32,
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              const val = (e.target as HTMLTextAreaElement).value.trim()
              if (val) onTextEditEnd(val)
              else onTextEditCancel()
            }
            if (e.key === 'Escape') {
              onTextEditCancel()
            }
          }}
          onBlur={(e) => {
            const val = e.target.value.trim()
            if (val) onTextEditEnd(val)
            else onTextEditCancel()
          }}
        />
      )}
    </>
  )
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2)
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  return Math.sqrt((px - x1 - t * dx) ** 2 + (py - y1 - t * dy) ** 2)
}
