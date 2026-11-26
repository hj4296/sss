import { useState } from 'react'
import { DEFAULT_SHADER_SETTINGS, SHADER_PRESETS } from '../data/shaderPresets'
import type { PreviewOptions, ShaderSettings } from '../types'
import { usePersistentState } from './usePersistentState'

export interface ShaderMeta {
  name: string
  description: string
}

const isSettings = (v: unknown): v is ShaderSettings =>
  !!v &&
  typeof v === 'object' &&
  Object.keys(DEFAULT_SHADER_SETTINGS).every((k) => typeof (v as Record<string, unknown>)[k] === typeof DEFAULT_SHADER_SETTINGS[k as keyof ShaderSettings])

const isMeta = (v: unknown): v is ShaderMeta =>
  !!v && typeof v === 'object' && typeof (v as ShaderMeta).name === 'string' && typeof (v as ShaderMeta).description === 'string'

export function useShaderStudio() {
  const [settings, setSettings] = usePersistentState<ShaderSettings>('pf.sh.settings.v1', DEFAULT_SHADER_SETTINGS, isSettings)
  const [meta, setMeta] = usePersistentState<ShaderMeta>('pf.sh.meta.v1', { name: '나의 쉐이더', description: '' }, isMeta)
  const [presetId, setPresetId] = usePersistentState<string>('pf.sh.preset.v1', 'balanced')
  const [preview, setPreview] = useState<PreviewOptions>({
    timeOfDay: 0.18,
    autoTime: false,
    autoCamera: true,
    quality: 'high',
  })

  const update = <K extends keyof ShaderSettings>(key: K, value: ShaderSettings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }))
    setPresetId('custom')
  }

  const applyPreset = (id: string) => {
    const p = SHADER_PRESETS.find((x) => x.id === id)
    if (!p) return
    setSettings(p.settings)
    setPresetId(id)
  }

  return {
    settings,
    meta,
    setMeta,
    presetId,
    preview,
    setPreview,
    update,
    applyPreset,
    reset: () => applyPreset('balanced'),
  }
}

export type ShaderStudio = ReturnType<typeof useShaderStudio>
