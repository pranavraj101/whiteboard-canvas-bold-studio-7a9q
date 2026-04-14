'use client'

import React from 'react'
import { LuPencil, LuMinus, LuMoveRight, LuSquare, LuCircle, LuType, LuEraser, LuMove } from 'react-icons/lu'

export type ToolType = 'pen' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'text' | 'eraser' | 'select'

interface ToolbarProps {
  activeTool: ToolType
  onToolChange: (tool: ToolType) => void
}

const tools: { id: ToolType; icon: React.ReactNode; label: string }[] = [
  { id: 'pen', icon: <LuPencil size={18} />, label: 'Pen' },
  { id: 'line', icon: <LuMinus size={18} />, label: 'Line' },
  { id: 'arrow', icon: <LuMoveRight size={18} />, label: 'Arrow' },
  { id: 'rectangle', icon: <LuSquare size={18} />, label: 'Rectangle' },
  { id: 'circle', icon: <LuCircle size={18} />, label: 'Circle' },
  { id: 'text', icon: <LuType size={18} />, label: 'Text' },
  { id: 'eraser', icon: <LuEraser size={18} />, label: 'Eraser' },
  { id: 'select', icon: <LuMove size={18} />, label: 'Select' },
]

export default function Toolbar({ activeTool, onToolChange }: ToolbarProps) {
  return (
    <div className="fixed left-3 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-1 p-1.5 rounded-sm bg-card/80 backdrop-blur-md border border-border">
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => onToolChange(tool.id)}
          title={tool.label}
          className={`w-9 h-9 flex items-center justify-center rounded-sm transition-colors ${
            activeTool === tool.id
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          }`}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  )
}
