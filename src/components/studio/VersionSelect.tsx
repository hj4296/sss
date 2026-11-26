import { Gamepad2 } from 'lucide-react'
import { useId } from 'react'
import { MC_VERSIONS, VERSION_GROUPS } from '../../data/versions'
import { buildPackMcmeta, formatPackFormat, getVersion, versionsSharingFormat } from '../../lib/packFormat'

interface VersionSelectProps {
  value: string
  onChange: (id: string) => void
  mode: 'resource' | 'shader'
}

/** 마인크래프트 버전 선택 + pack_format 자동 매핑 표시 */
export function VersionSelect({ value, onChange, mode }: VersionSelectProps) {
  const id = useId()
  const version = getVersion(value)
  const mcmeta = buildPackMcmeta(version, '')
  const formatText =
    mcmeta.pack.pack_format != null
      ? `pack_format: ${mcmeta.pack.pack_format}`
      : `min_format: ${JSON.stringify(mcmeta.pack.min_format)} · max_format: ${mcmeta.pack.max_format}`
  const sharing = versionsSharingFormat(version.resourcePack)

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="panel-title">
        <Gamepad2 className="size-3.5" aria-hidden />
        마인크래프트 버전 (Java)
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input cursor-pointer">
        {VERSION_GROUPS.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.ids.map((vid) => {
              const v = MC_VERSIONS.find((x) => x.id === vid)!
              return (
                <option key={vid} value={vid}>
                  {vid} — 포맷 {formatPackFormat(v.resourcePack)}
                </option>
              )
            })}
          </optgroup>
        ))}
      </select>
      <div className="rounded-lg border border-ink-700 bg-ink-900/70 px-3 py-2 text-xs leading-relaxed text-ink-300">
        {mode === 'resource' ? (
          <>
            <p>
              <span className="text-ink-400">pack.mcmeta 자동 설정 → </span>
              <code className="font-mono text-grass-300">{formatText}</code>
            </p>
            <p className="mt-0.5 text-ink-400">
              같은 포맷: {sharing.length > 1 ? `${sharing[0]} ~ ${sharing[sharing.length - 1]}` : sharing[0]} · Java {version.java}
            </p>
          </>
        ) : (
          <>
            <p>
              쉐이더팩은 <span className="text-grass-300">Iris</span> 또는 <span className="text-grass-300">OptiFine</span> 로더가 필요합니다.
            </p>
            <p className="mt-0.5 text-ink-400">흔들리는 식물 목록(block.properties)이 {version.id} 블록 이름에 맞춰집니다.</p>
          </>
        )}
      </div>
    </div>
  )
}
