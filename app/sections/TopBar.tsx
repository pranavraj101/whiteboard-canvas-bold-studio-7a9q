'use client'

import React, { useState } from 'react'
import { LuUndo2, LuRedo2, LuTrash2 } from 'react-icons/lu'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'

interface TopBarProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
  color: string
  onColorChange: (color: string) => void
  strokeWidth: number
  onStrokeWidthChange: (width: number) => void
}

const PRESET_COLORS = [
  '#f2f2f2', '#a3a3a3', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4',
  '#ffffff', '#525252', '#dc2626', '#ea580c', '#ca8a04',
  '#16a34a', '#2563eb', '#7c3aed', '#db2777', '#0891b2',
]

const STROKE_OPTIONS = [
  { label: 'Thin', value: 2 },
  { label: 'Medium', value: 4 },
  { label: 'Thick', value: 8 },
]

export default function TopBar({
  canUndo, canRedo, onUndo, onRedo, onClear,
  color, onColorChange, strokeWidth, onStrokeWidthChange,
}: TopBarProps) {
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-1.5 rounded-sm bg-card/80 backdrop-blur-md border border-border">
      {/* Undo */}
      <button
        onClick={onUndo}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        className="w-8 h-8 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <LuUndo2 size={16} />
      </button>

      {/* Redo */}
      <button
        onClick={onRedo}
        disabled={!canRedo}
        title="Redo (Ctrl+Shift+Z)"
        className="w-8 h-8 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <LuRedo2 size={16} />
      </button>

      <div className="w-px h-5 bg-border" />

      {/* Color Picker */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            title="Color"
            className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-accent transition-colors"
          >
            <div
              className="w-5 h-5 rounded-sm border border-border"
              style={{ backgroundColor: color }}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3 bg-popover border-border" sideOffset={8}>
          <div className="grid grid-cols-10 gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => onColorChange(c)}
                className={`w-5 h-5 rounded-sm border transition-transform ${
                  color === c ? 'border-ring scale-125' : 'border-border hover:scale-110'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Custom:</label>
            <input
              type="color"
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
              className="w-6 h-6 cursor-pointer bg-transparent border-none"
            />
          </div>
        </PopoverContent>
      </Popover>

      <div className="w-px h-5 bg-border" />

      {/* Stroke Width */}
      <div className="flex items-center gap-1">
        {STROKE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onStrokeWidthChange(opt.value)}
            title={opt.label}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors ${
              strokeWidth === opt.value
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-accent/50'
            }`}
          >
            <div
              className="rounded-full bg-current"
              style={{ width: opt.value + 4, height: opt.value + 4 }}
            />
          </button>
        ))}
      </div>

      <div className="w-px h-5 bg-border" />

      {/* Clear Canvas */}
      {!showClearConfirm ? (
        <button
          onClick={() => setShowClearConfirm(true)}
          title="Clear Canvas"
          className="w-8 h-8 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/20 hover:text-destructive-foreground transition-colors"
        >
          <LuTrash2 size={16} />
        </button>
      ) : (
        <div className="flex items-center gap-1">
          <button
            onClick={() => { onClear(); setShowClearConfirm(false) }}
            className="px-2 py-1 text-xs rounded-sm bg-destructive text-destructive-foreground hover:bg-destructive/80 transition-colors"
          >
            Confirm
          </button>
          <button
            onClick={() => setShowClearConfirm(false)}
            className="px-2 py-1 text-xs rounded-sm text-muted-foreground hover:bg-accent transition-colors"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
