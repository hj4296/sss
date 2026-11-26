import JSZip from 'jszip'
import { getTexture } from '../data/textureCatalog'
import type { EditedTexture, McVersion } from '../types'
import { makePackIcon, type IconSource } from './packIcon'
import { buildPackMcmeta, formatPackFormat, isAtLeast } from './packFormat'
import { encodePng } from './png'

export interface ResourcePackInput {
  name: string
  description: string
  version: McVersion
  textures: EditedTexture[]
  /** 'auto' = 수정한 텍스처로 콜라주, 아니면 해당 텍스처 id 하나로 아이콘 */
  icon: 'auto' | string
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
 *   assets/minecraft/textures/{item|block|gui/sprites/hud}/...png
 */
export async function buildResourcePack(input: ResourcePackInput): Promise<{ blob: Blob; report: BuildReport }> {
  const zip = new JSZip()
  const report: BuildReport = { files: [], skipped: [] }
  const description = input.description.trim() || `${input.name} · 픽셀포지 스튜디오에서 제작`

  const mcmeta = buildPackMcmeta(input.version, description)
  zip.file('pack.mcmeta', `${JSON.stringify(mcmeta, null, 2)}\n`)
  report.files.push('pack.mcmeta')

  const included: EditedTexture[] = []
  for (const tex of input.textures) {
    const def = getTexture(tex.textureId)
    if (!def) {
      report.skipped.push({ textureId: tex.textureId, reason: '알 수 없는 텍스처' })
      continue
    }
    if (!isAtLeast(input.version.id, def.minVersion)) {
      report.skipped.push({
        textureId: tex.textureId,
        reason: `${def.nameKo}: ${def.minVersion} 이상에서만 지원 (선택 버전 ${input.version.id})`,
      })
      continue
    }
    zip.file(def.path, encodePng(tex.pixels, tex.width, tex.height))
    report.files.push(def.path)
    for (const comp of def.companions ?? []) {
      if (comp.kind === 'transparent') {
        zip.file(comp.path, encodePng(new Array(tex.width * tex.height).fill(0), tex.width, tex.height))
        report.files.push(comp.path)
      }
    }
    included.push(tex)
  }

  const iconSources: IconSource[] = (
    input.icon === 'auto' ? included : included.filter((t) => t.textureId === input.icon)
  ).map((t) => ({ pixels: t.pixels, width: t.width, height: t.height }))
  zip.file('pack.png', encodePng(makePackIcon(iconSources), 128, 128))
  report.files.push('pack.png')

  const readme = [
    `${input.name}`,
    '',
    `대상 버전: Minecraft Java Edition ${input.version.id} (리소스팩 포맷 ${formatPackFormat(input.version.resourcePack)})`,
    `포함된 텍스처: ${included.length}개`,
    '',
    '[적용 방법]',
    '1. 이 .zip 파일을 압축 풀지 말고 그대로 .minecraft/resourcepacks 폴더에 넣습니다.',
    '2. 게임에서 옵션 → 리소스 팩 → 사용 가능 목록의 이 팩을 오른쪽(선택됨)으로 옮깁니다.',
    '3. 완료를 누르면 적용됩니다.',
    '',
    '이 팩의 도트는 픽셀포지 스튜디오의 자체 제작 스타터 도트를 바탕으로 사용자가 직접 수정한 것입니다.',
    'Minecraft는 Mojang Studios의 상표이며, 이 팩은 Mojang/Microsoft와 무관합니다.',
    '',
  ].join('\n')
  zip.file('README.txt', readme)

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/zip',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  })
  return { blob, report }
}
