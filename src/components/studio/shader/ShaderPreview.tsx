import { Maximize, Minimize, MousePointer2, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { hexToVec3 } from '../../../lib/pixels'
import { PREVIEW_FRAG, PREVIEW_VERT } from '../../../lib/previewShader'
import type { PreviewOptions, ShaderSettings } from '../../../types'

interface ShaderPreviewProps {
  settings: ShaderSettings
  options: PreviewOptions
  onTimeOfDay: (t: number) => void
  /** 팩을 압축하는 동안 렌더링을 멈춰 메인 스레드를 비워 줌 */
  paused?: boolean
}

const UNIFORMS = [
  'uRes', 'uTime', 'uDayTime', 'uCamPos', 'uCamRot', 'uSteps', 'uShadows',
  'uSkyDay', 'uSkyNight', 'uSun', 'uSunIntensity', 'uFogOn', 'uFogDensity', 'uFogColor',
  'uWater', 'uWaterSpeed', 'uWaterReflect', 'uWaveOn', 'uWaveStrength',
  'uBrightness', 'uGamma', 'uSaturation',
] as const
type UniformName = (typeof UNIFORMS)[number]

const DEFAULT_YAW = 0.6
const DEFAULT_PITCH = -0.32

/** 시각 표시 (0 = 06:00 해돋이, 0.25 = 정오, 0.5 = 18:00, 0.75 = 자정) */
export function formatClock(t: number): string {
  const minutes = Math.floor((((t * 24 + 6) % 24) + 24) % 24 * 60)
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)
  if (!sh) throw new Error('셰이더 생성 실패')
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh)
    gl.deleteShader(sh)
    throw new Error(log ?? '셰이더 컴파일 실패')
  }
  return sh
}

/** WebGL 실시간 풍경 미리보기 */
export function ShaderPreview({ settings, options, onTimeOfDay, paused = false }: ShaderPreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [fps, setFps] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)

  // 렌더 루프에서 읽을 최신 값
  const settingsRef = useRef(settings)
  const optionsRef = useRef(options)
  const onTimeRef = useRef(onTimeOfDay)
  const pausedRef = useRef(paused)
  useEffect(() => {
    settingsRef.current = settings
    optionsRef.current = options
    onTimeRef.current = onTimeOfDay
    pausedRef.current = paused
  })
  const cam = useRef({ yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH, x: 0, z: 0 })
  const dayTime = useRef(options.timeOfDay)
  useEffect(() => {
    if (!options.autoTime) dayTime.current = options.timeOfDay
  }, [options.timeOfDay, options.autoTime])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' })
    if (!gl) {
      setError('이 브라우저(또는 그래픽 설정)에서 WebGL을 사용할 수 없어 미리보기를 표시할 수 없습니다. 쉐이더팩 다운로드는 정상적으로 됩니다.')
      return
    }

    let program: WebGLProgram
    try {
      program = gl.createProgram()!
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, PREVIEW_VERT))
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, PREVIEW_FRAG))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? '링크 실패')
    } catch (e) {
      console.error(e)
      setError('그래픽 드라이버가 미리보기 셰이더를 처리하지 못했습니다. 쉐이더팩 다운로드는 정상적으로 됩니다.')
      return
    }
    gl.useProgram(program)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const loc = {} as Record<UniformName, WebGLUniformLocation | null>
    for (const u of UNIFORMS) loc[u] = gl.getUniformLocation(program, u)

    // 해상도: 레트로 느낌 + 성능을 위해 낮은 내부 해상도로 그린 뒤 픽셀 그대로 확대.
    // 느린 그래픽(내장 GPU 등)에서는 프레임 시간을 보고 내부 해상도를 자동으로 낮춥니다.
    let adaptive = 1
    const resize = () => {
      const q = optionsRef.current.quality
      const cssW = wrap.clientWidth
      const cssH = wrap.clientHeight
      const maxW = q === 'high' ? 640 : 400
      const scale = Math.min(1, maxW / Math.max(1, cssW)) * adaptive
      canvas.width = Math.max(64, Math.round(cssW * scale))
      canvas.height = Math.max(36, Math.round(cssH * scale))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    let visible = true
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting)
    })
    io.observe(wrap)

    let raf = 0
    let last = performance.now()
    let elapsed = 0
    let frames = 0
    let fpsTimer = 0
    let timeReport = 0
    let lastQuality = optionsRef.current.quality
    let perfTime = 0
    let perfFrames = 0
    let fastWindows = 0

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!visible || document.hidden || pausedRef.current) return

      // 자동 화질 조절 (1초 단위 평균 프레임 시간)
      perfTime += dt
      perfFrames++
      if (perfTime >= 1) {
        const avg = perfTime / perfFrames
        if (avg > 0.05 && adaptive > 0.3) {
          adaptive = Math.max(0.3, adaptive * 0.75)
          fastWindows = 0
          resize()
        } else if (avg < 0.022 && adaptive < 1) {
          fastWindows++
          if (fastWindows >= 2) {
            adaptive = Math.min(1, adaptive * 1.15)
            fastWindows = 0
            resize()
          }
        }
        perfTime = 0
        perfFrames = 0
      }

      const o = optionsRef.current
      const s = settingsRef.current
      if (o.quality !== lastQuality) {
        lastQuality = o.quality
        resize()
      }
      elapsed += dt
      if (o.autoTime) {
        dayTime.current = (dayTime.current + dt / 90) % 1
        timeReport += dt
        if (timeReport > 0.25) {
          timeReport = 0
          onTimeRef.current(dayTime.current)
        }
      }
      if (o.autoCamera) cam.current.x += dt * 1.6

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(loc.uRes, canvas.width, canvas.height)
      gl.uniform1f(loc.uTime, elapsed)
      gl.uniform1f(loc.uDayTime, dayTime.current)
      gl.uniform3f(loc.uCamPos, cam.current.x, 21, cam.current.z)
      gl.uniform2f(loc.uCamRot, cam.current.yaw, cam.current.pitch)
      gl.uniform1f(loc.uSteps, o.quality === 'high' ? 140 : 90)
      gl.uniform1f(loc.uShadows, o.quality === 'high' ? 1 : 0)
      gl.uniform3fv(loc.uSkyDay, hexToVec3(s.skyDayColor))
      gl.uniform3fv(loc.uSkyNight, hexToVec3(s.skyNightColor))
      gl.uniform3fv(loc.uSun, hexToVec3(s.sunColor))
      gl.uniform1f(loc.uSunIntensity, s.sunIntensity)
      gl.uniform1f(loc.uFogOn, s.fogEnabled ? 1 : 0)
      gl.uniform1f(loc.uFogDensity, s.fogDensity)
      gl.uniform3fv(loc.uFogColor, hexToVec3(s.fogColor))
      gl.uniform3fv(loc.uWater, hexToVec3(s.waterColor))
      gl.uniform1f(loc.uWaterSpeed, s.waterSpeed)
      gl.uniform1f(loc.uWaterReflect, s.waterReflection)
      gl.uniform1f(loc.uWaveOn, s.wavingEnabled ? 1 : 0)
      gl.uniform1f(loc.uWaveStrength, s.wavingStrength)
      gl.uniform1f(loc.uBrightness, s.brightness)
      gl.uniform1f(loc.uGamma, s.gamma)
      gl.uniform1f(loc.uSaturation, s.saturation)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      frames++
      fpsTimer += dt
      if (fpsTimer >= 0.5) {
        setFps(Math.round(frames / fpsTimer))
        frames = 0
        fpsTimer = 0
      }
    }
    raf = requestAnimationFrame(frame)

    const onLost = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(raf)
      setError('그래픽 컨텍스트가 초기화되었습니다. 페이지를 새로고침해 주세요.')
    }
    canvas.addEventListener('webglcontextlost', onLost)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
    }
  }, [])

  // 드래그로 둘러보기
  const drag = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === wrapRef.current)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void wrapRef.current?.requestFullscreen?.()
  }

  const timeLabel = formatClock(options.timeOfDay)

  return (
    <div
      ref={wrapRef}
      className="relative h-full min-h-[280px] w-full overflow-hidden rounded-xl border border-ink-700 bg-black"
    >
      <canvas
        ref={canvasRef}
        className="pixelated absolute inset-0 size-full touch-none cursor-grab active:cursor-grabbing"
        role="img"
        aria-label="쉐이더 실시간 미리보기 (마인크래프트 스타일 풍경)"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const dx = e.clientX - drag.current.x
          const dy = e.clientY - drag.current.y
          drag.current = { x: e.clientX, y: e.clientY }
          cam.current.yaw += dx * 0.005
          cam.current.pitch = Math.max(-1.2, Math.min(0.6, cam.current.pitch - dy * 0.004))
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
      />
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-ink-950/90 p-6 text-center text-sm leading-relaxed text-ink-200">
          {error}
        </div>
      ) : null}
      <div className="pointer-events-none absolute top-3 left-3 flex gap-2 text-[11px] font-bold">
        <span className="rounded-md bg-black/55 px-2 py-1 text-white backdrop-blur">🕒 {timeLabel}</span>
        <span className="rounded-md bg-black/55 px-2 py-1 text-grass-300 backdrop-blur">{fps} FPS</span>
      </div>
      <div className="absolute top-3 right-3 flex gap-1.5">
        <button
          type="button"
          onClick={() => {
            cam.current.yaw = DEFAULT_YAW
            cam.current.pitch = DEFAULT_PITCH
          }}
          className="rounded-md bg-black/55 p-1.5 text-white backdrop-blur hover:bg-black/75"
          aria-label="시점 초기화"
          title="시점 초기화"
        >
          <RotateCcw className="size-4" />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="rounded-md bg-black/55 p-1.5 text-white backdrop-blur hover:bg-black/75"
          aria-label={fullscreen ? '전체 화면 끝내기' : '전체 화면'}
          title={fullscreen ? '전체 화면 끝내기' : '전체 화면'}
        >
          {fullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
        </button>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-black/50 px-2 py-1 text-[11px] text-ink-200 backdrop-blur">
        <MousePointer2 className="size-3.5" aria-hidden />
        드래그해서 둘러보기 · 미리보기는 근사치이며 실제 게임과 조금 다를 수 있어요
      </p>
    </div>
  )
}
