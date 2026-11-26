import JSZip from 'jszip'
import type { McVersion, ShaderSettings } from '../types'
import { hexToVec3 } from './pixels'
import { shaderFiles } from './shaderTemplates'

export interface ShaderPackInput {
  name: string
  description: string
  version: McVersion
  settings: ShaderSettings
}

/**
 * OptiFine / Iris 가 인식하는 쉐이더팩 .zip 생성.
 * zip 루트에 shaders/ 폴더가 바로 있어야 로더가 쉐이더팩으로 인식합니다.
 */
export async function buildShaderPack(input: ShaderPackInput): Promise<{ blob: Blob; files: string[] }> {
  const zip = new JSZip()
  const files: string[] = []
  for (const [path, content] of Object.entries(shaderFiles(input.settings, input.name, input.version.id))) {
    zip.file(`shaders/${path}`, content)
    files.push(`shaders/${path}`)
  }

  const s = input.settings
  const rgb = (hex: string) => hexToVec3(hex).map((v) => v.toFixed(2)).join(', ')
  const readme = [
    input.name,
    input.description.trim() ? `\n${input.description.trim()}\n` : '',
    `대상 버전: Minecraft Java Edition ${input.version.id}`,
    '지원 로더: Iris (Fabric/NeoForge) 또는 OptiFine',
    '',
    '[적용 방법 - Iris]',
    '1. Fabric 로더와 Iris(+Sodium) 모드를 설치합니다.',
    '2. 이 .zip 파일을 압축 풀지 말고 .minecraft/shaderpacks 폴더에 넣습니다.',
    '3. 게임에서 옵션 → 비디오 설정 → 쉐이더 팩에서 이 팩을 선택하고 적용합니다.',
    '',
    '[적용 방법 - OptiFine]',
    '1. OptiFine 을 설치한 프로필로 실행합니다.',
    '2. 옵션 → 비디오 설정 → 쉐이더 → "쉐이더 폴더" 를 눌러 이 .zip 을 넣습니다.',
    '3. 목록에서 이 팩을 선택합니다.',
    '',
    '[제작 시 설정값] (게임 안 "쉐이더 옵션" 화면에서 다시 바꿀 수 있습니다)',
    `낮 하늘 RGB: ${rgb(s.skyDayColor)} / 밤 하늘 RGB: ${rgb(s.skyNightColor)}`,
    `햇빛 RGB: ${rgb(s.sunColor)} / 햇빛 세기: ${s.sunIntensity.toFixed(2)}`,
    `안개: ${s.fogEnabled ? '켜짐' : '꺼짐'} / 농도: ${s.fogDensity.toFixed(2)} / RGB: ${rgb(s.fogColor)}`,
    `물 RGB: ${rgb(s.waterColor)} / 물결 속도: ${s.waterSpeed.toFixed(2)} / 반사: ${s.waterReflection.toFixed(2)}`,
    `흔들림: ${s.wavingEnabled ? '켜짐' : '꺼짐'} / 세기: ${s.wavingStrength.toFixed(2)}`,
    `밝기: ${s.brightness.toFixed(2)} / 감마: ${s.gamma.toFixed(2)} / 채도: ${s.saturation.toFixed(2)}`,
    '',
    'Minecraft는 Mojang Studios의 상표이며, 이 쉐이더팩은 Mojang/Microsoft와 무관합니다.',
    '',
  ].join('\n')
  zip.file('README.txt', readme)
  files.push('README.txt')

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/zip',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  })
  return { blob, files }
}
