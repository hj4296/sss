import JSZip from 'jszip'
import type { EditedTexture, McVersion, TextureDef } from '../types'
import { makePackIcon, type IconSource } from './packIcon'
import { buildPackMcmeta, formatPackFormat } from './packFormat'
import { encodePng } from './png'

export interface ResourcePackInput {
  name: string
  description: string
  version: McVersion
  textures: EditedTexture[]
  /** 'auto' = 수정한 텍스처로 콜라주, 아니면 해당 텍스처 id 하나로 아이콘 */
  icon: 'auto' | string
  /** 선택한 버전의 게임 텍스처 정보 (없으면 이 버전에 없는 텍스처) */
  lookup: (textureId: string) => TextureDef | undefined
  /** 원본 .png.mcmeta (애니메이션 등) */
  mcmeta: (textureId: string) => string | null
}

export interface BuildReport {
  files: string[]
  skipped: { textureId: string; reason: string }[]
}

/**
 * JSZip 으로 리소스팩 .zip 생성.
 *
 * 구조:
 *   pack.mcmeta
 *   pack.png
 *   assets/minecraft/textures/{item|block|gui/...}/...png (+ 원본에 있던 .png.mcmeta)
 */
export async function buildResourcePack(input: ResourcePackInput): Promise<{ blob: Blob; report: BuildReport }> {
  const zip = new JSZip()
  const report: BuildReport = { files: [], skipped: [] }
  const description = input.description.trim() || `${input.name} · 픽셀포지 스튜디오에서 제작`

  zip.file('pack.mcmeta', `${JSON.stringify(buildPackMcmeta(input.version, description), null, 2)}\n`)
  report.files.push('pack.mcmeta')

  const included: EditedTexture[] = []
  for (const tex of input.textures) {
    const def = input.lookup(tex.textureId)
    if (!def) {
      report.skipped.push({ textureId: tex.textureId, reason: `${input.version.id}에는 없는 텍스처` })
      continue
    }
    zip.file(def.path, encodePng(tex.pixels, tex.width, tex.height))
    report.files.push(def.path)
    // 애니메이션·GUI 늘이기 설정은 같은 팩 안에 있어야 적용되므로 원본 설정을 함께 넣음
    const meta = input.mcmeta(tex.textureId)
    if (meta) {
      zip.file(`${def.path}.mcmeta`, meta)
      report.files.push(`${def.path}.mcmeta`)
    }
    for (const comp of def.companions ?? []) {
      if (comp.kind === 'transparent') {
        zip.file(comp.path, encodePng(new Array(tex.width * tex.height).fill(0), tex.width, tex.height))
        report.files.push(comp.path)
      }
    }
    included.push(tex)
  }

  const iconSources: IconSource[] = (input.icon === 'auto' ? included : included.filter((t) => t.textureId === input.icon)).map(
    (t) => {
      // 애니메이션처럼 세로로 긴 텍스처는 첫 프레임만 사용
      const h = Math.min(t.height, t.width)
      return { pixels: t.pixels.slice(0, t.width * h), width: t.width, height: h }
    },
  )
  zip.file('pack.png', encodePng(makePackIcon(iconSources), 128, 128))
  report.files.push('pack.png')

  zip.file(
    'README.txt',
    [
      input.name,
      '',
      `대상 버전: Minecraft Java Edition ${input.version.id} (리소스팩 포맷 ${formatPackFormat(input.version.resourcePack)})`,
      `포함된 텍스처: ${included.length}개`,
      '',
      '[적용 방법]',
      '1. 이 .zip 파일을 압축 풀지 말고 그대로 .minecraft/resourcepacks 폴더에 넣습니다.',
      '2. 게임에서 옵션 → 리소스 팩 → 사용 가능 목록의 이 팩을 오른쪽(선택됨)으로 옮깁니다.',
      '3. 완료를 누르면 적용됩니다.',
      '',
      '원본 텍스처는 Mojang Studios의 저작물입니다. 이 팩을 공개 배포할 때는 Minecraft 이용 약관을 확인하세요.',
      '',
    ].join('\n'),
  )

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/zip',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  })
  return { blob, report }
}
