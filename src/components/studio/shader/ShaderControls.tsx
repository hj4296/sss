import { CloudFog, Contrast, Leaf, SunMedium, WavesHorizontal } from 'lucide-react'
import { SHADER_RANGES as R } from '../../../data/shaderPresets'
import type { ShaderStudio } from '../../../hooks/useShaderStudio'
import { ColorField } from '../../ui/ColorField'
import { Section } from '../../ui/Section'
import { Slider } from '../../ui/Slider'
import { Toggle } from '../../ui/Toggle'

const pct = (v: number) => `${Math.round(v * 100)}%`
const times = (v: number) => `×${v.toFixed(2)}`

/** 우측: 쉐이더 세부 옵션 */
export function ShaderControls({ studio }: { studio: ShaderStudio }) {
  const { settings: s, update } = studio
  return (
    <div className="space-y-3">
      <Section title="하늘 & 태양광" icon={<SunMedium className="size-4 text-gold-400" aria-hidden />}>
        <ColorField label="낮 하늘 색" value={s.skyDayColor} onChange={(v) => update('skyDayColor', v)} />
        <ColorField label="밤 하늘 색" value={s.skyNightColor} onChange={(v) => update('skyNightColor', v)} />
        <ColorField label="태양광 색감" value={s.sunColor} onChange={(v) => update('sunColor', v)} />
        <Slider label="태양광 세기" value={s.sunIntensity} {...R.sunIntensity} format={times} onChange={(v) => update('sunIntensity', v)} />
      </Section>

      <Section
        title="안개 (Fog)"
        icon={<CloudFog className="size-4 text-diamond-300" aria-hidden />}
      >
        <Toggle label="거리 안개 켜기" checked={s.fogEnabled} onChange={(v) => update('fogEnabled', v)} />
        <Slider
          label="안개 농도"
          value={s.fogDensity}
          {...R.fogDensity}
          format={pct}
          disabled={!s.fogEnabled}
          onChange={(v) => update('fogDensity', v)}
          hint="렌더 거리 끝의 청크 경계는 안개를 꺼도 부드럽게 가려집니다."
        />
        <ColorField label="안개 색 (지평선 색)" value={s.fogColor} onChange={(v) => update('fogColor', v)} />
      </Section>

      <Section title="물" icon={<WavesHorizontal className="size-4 text-diamond-400" aria-hidden />}>
        <ColorField label="물 색" value={s.waterColor} onChange={(v) => update('waterColor', v)} />
        <Slider label="물결 애니메이션 속도" value={s.waterSpeed} {...R.waterSpeed} format={times} onChange={(v) => update('waterSpeed', v)} />
        <Slider label="반사 강도" value={s.waterReflection} {...R.waterReflection} format={pct} onChange={(v) => update('waterReflection', v)} />
      </Section>

      <Section title="나뭇잎·풀 흔들림" icon={<Leaf className="size-4 text-grass-400" aria-hidden />}>
        <Toggle
          label="흔들림 (Waving) 켜기"
          description="풀·꽃·작물·나뭇잎이 바람에 흔들립니다"
          checked={s.wavingEnabled}
          onChange={(v) => update('wavingEnabled', v)}
        />
        <Slider
          label="흔들림 세기"
          value={s.wavingStrength}
          {...R.wavingStrength}
          format={pct}
          disabled={!s.wavingEnabled}
          onChange={(v) => update('wavingStrength', v)}
        />
      </Section>

      <Section title="화면 보정" icon={<Contrast className="size-4 text-ink-200" aria-hidden />}>
        <Slider label="밝기" value={s.brightness} {...R.brightness} format={times} onChange={(v) => update('brightness', v)} />
        <Slider label="감마" value={s.gamma} {...R.gamma} format={(v) => v.toFixed(2)} onChange={(v) => update('gamma', v)} />
        <Slider label="채도" value={s.saturation} {...R.saturation} format={pct} onChange={(v) => update('saturation', v)} />
      </Section>
    </div>
  )
}
