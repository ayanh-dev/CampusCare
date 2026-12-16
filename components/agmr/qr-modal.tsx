'use client'

import jsQR from 'jsqr'
import { Camera, Check, RefreshCw, VideoOff } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { inferBlock, type Block } from '@/lib/agmr-data'
import { GlassModal } from './overlays'
import { GlassButton, ICON, ObsidianButton } from './primitives'
import { useApp } from './store'

function parseQrPayload(raw: string): { block: Block; room: string } {
  const trimmed = raw.trim()
  try {
    const url = new URL(trimmed)
    const b = url.searchParams.get('block')
    const r = url.searchParams.get('room') || url.searchParams.get('loc')
    if (b || r) {
      return {
        block: inferBlock(b ?? undefined, r ?? undefined, trimmed),
        room: (r || 'Room 101').slice(0, 40),
      }
    }
  } catch {
    // Not a URL — try JSON or plain text below
  }

  try {
    const obj = JSON.parse(trimmed)
    if (obj && (obj.block || obj.room)) {
      return {
        block: inferBlock(obj.block, obj.room, trimmed),
        room: String(obj.room || 'Room 101').slice(0, 40),
      }
    }
  } catch {
    // Plain text QR
  }

  const parts = trimmed.split(/\s*[—–|-]\s*/)
  if (parts.length >= 2) {
    return {
      block: inferBlock(parts[0], parts[1], trimmed),
      room: parts.slice(1).join(' - ').slice(0, 40),
    }
  }

  return {
    block: inferBlock(undefined, trimmed, trimmed),
    room: trimmed.slice(0, 40) || 'Room 101',
  }
}

export function QrModal() {
  const { overlay, close } = useApp()
  return (
    <GlassModal open={overlay.kind === 'qr'} onClose={close} title="Scan Room QR">
      {overlay.kind === 'qr' && <LiveScanner />}
    </GlassModal>
  )
}

function LiveScanner() {
  const { openReport, showToast } = useApp()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const foundRef = useRef(false)

  const [status, setStatus] = useState<'starting' | 'scanning' | 'detected' | 'error'>('starting')
  const [errorMsg, setErrorMsg] = useState<string>('')
  const [detectedLabel, setDetectedLabel] = useState<string>('')

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  const startCamera = useCallback(async () => {
    stopCamera()
    foundRef.current = false
    setStatus('starting')
    setErrorMsg('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error')
      setErrorMsg('Camera access requires HTTPS and a modern browser (Safari / Chrome).')
      return
    }

    try {
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
      } catch {
        // Fallback to any available webcam (e.g. MacBook front camera)
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      }

      streamRef.current = stream
      const video = videoRef.current
      if (!video) {
        stopCamera()
        return
      }
      video.srcObject = stream
      await video.play()
      setStatus('scanning')

      const scanFrame = () => {
        if (foundRef.current) return
        const v = videoRef.current
        const c = canvasRef.current
        if (v && c && v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
          c.width = v.videoWidth
          c.height = v.videoHeight
          const ctx = c.getContext('2d', { willReadFrequently: true })
          if (ctx) {
            ctx.drawImage(v, 0, 0, c.width, c.height)
            const imgData = ctx.getImageData(0, 0, c.width, c.height)
            const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' })
            if (code?.data) {
              foundRef.current = true
              const parsed = parseQrPayload(code.data)
              setDetectedLabel(`${parsed.block} · ${parsed.room}`)
              setStatus('detected')
              stopCamera()
              showToast(`QR detected: ${parsed.room}`)
              window.setTimeout(() => openReport({ block: parsed.block, room: parsed.room }), 650)
              return
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame)
      }

      rafRef.current = requestAnimationFrame(scanFrame)
    } catch (err) {
      stopCamera()
      setStatus('error')
      const name = err instanceof Error ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorMsg('Camera permission was denied. Allow camera access in Safari/Browser settings and tap Retry.')
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setErrorMsg('No camera was found on this device.')
      } else {
        setErrorMsg('Could not start camera. Make sure no other app is using it and tap Retry.')
      }
    }
  }, [openReport, showToast, stopCamera])

  useEffect(() => {
    void startCamera()
    return () => stopCamera()
  }, [startCamera, stopCamera])

  const corner = 'absolute size-8 border-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.45)]'

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-square overflow-hidden rounded-[1.75rem] bg-obsidian/90 ring-1 ring-inset ring-white">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={cn(
            'size-full object-cover transition-opacity duration-300',
            status === 'scanning' ? 'opacity-100' : 'opacity-30',
          )}
        />
        <canvas ref={canvasRef} className="hidden" aria-hidden />

        {/* Viewfinder frame */}
        <div className="pointer-events-none absolute inset-[14%]">
          <span className={cn(corner, 'top-0 left-0 rounded-tl-2xl border-t-2 border-l-2')} />
          <span className={cn(corner, 'top-0 right-0 rounded-tr-2xl border-t-2 border-r-2')} />
          <span className={cn(corner, 'bottom-0 left-0 rounded-bl-2xl border-b-2 border-l-2')} />
          <span className={cn(corner, 'right-0 bottom-0 rounded-br-2xl border-r-2 border-b-2')} />
          {status === 'scanning' && (
            <span
              aria-hidden
              className="scan-laser absolute inset-x-2 h-0.5 rounded-full bg-resolved shadow-[0_0_14px_3px_rgba(16,185,129,0.55)]"
            />
          )}
        </div>

        {/* Starting overlay */}
        {status === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-obsidian/40 px-6 text-center text-white backdrop-blur-sm">
            <Camera className="size-7 animate-pulse" {...ICON} />
            <span className="text-xs font-semibold">Starting camera…</span>
          </div>
        )}

        {/* Detected overlay */}
        {status === 'detected' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-obsidian/55 px-6 text-center text-white backdrop-blur-sm">
            <span className="grid size-12 place-items-center rounded-full bg-resolved text-primary-foreground">
              <Check className="size-6" {...ICON} />
            </span>
            <span className="font-mono text-xs font-semibold">{detectedLabel}</span>
          </div>
        )}

        {/* Error overlay */}
        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-obsidian/75 px-6 text-center text-white backdrop-blur-sm">
            <VideoOff className="size-7 text-rose-300" {...ICON} />
            <p className="text-xs leading-relaxed text-white/90">{errorMsg}</p>
          </div>
        )}
      </div>

      <p className="text-center text-[13px] leading-relaxed text-slate-ink" role="status">
        {status === 'detected'
          ? 'Room detected! Opening pre-filled report…'
          : status === 'error'
            ? 'Camera unavailable — retry or enter the room manually.'
            : 'Point your camera at any AGMR Room QR poster to auto-fill Block & Room.'}
      </p>

      {status === 'error' ? (
        <div className="flex gap-2">
          <ObsidianButton type="button" onClick={() => void startCamera()} className="flex-1">
            <RefreshCw className="size-4" {...ICON} />
            Retry Camera
          </ObsidianButton>
          <GlassButton type="button" onClick={() => openReport()} className="flex-1">
            Enter Manually
          </GlassButton>
        </div>
      ) : (
        <GlassButton type="button" onClick={() => openReport()} className="w-full">
          Enter Room Manually Instead
        </GlassButton>
      )}
    </div>
  )
}
