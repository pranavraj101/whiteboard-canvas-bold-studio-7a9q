'use client'

import React from 'react'
import { LuPlus, LuMinus, LuMaximize } from 'react-icons/lu'

interface ZoomControlsProps {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFitToScreen: () => void
}

export default function ZoomControls({ zoom, onZoomIn, onZoomOut, onFitToScreen }: ZoomControlsProps) {
  return (
    <div className="fixed bottom-3 right-3 z-50 flex items-center gap-1 px-1.5 py-1 rounded-sm bg-card/80 backdrop-blur-md border border-border">
      <button
        onClick={onZoomOut}
        title="Zoom Out"
        className="w-8 h-8 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        <LuMinus size={16} />
      </button>
      <span className="w-12 text-center text-xs text-muted-foreground font-mono select-none">
        {Math.round(zoom * 100)}%
      </span>
      <button
        onClick={onZoomIn}
        title="Zoom In"
        className="w-8 h-8 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        <LuPlus size={16} />
      </button>
      <div className="w-px h-5 bg-border" />
      <button
        onClick={onFitToScreen}
        title="Fit to Screen"
        className="w-8 h-8 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        <LuMaximize size={16} />
      </button>
    </div>
  )
}
