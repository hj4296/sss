/**
 * 쉐이더 스튜디오 실시간 미리보기 (WebGL1 / GLSL ES 1.0).
 *
 * 복셀 DDA 레이캐스팅으로 마인크래프트 스타일 지형(잔디·흙·돌·모래·나무·풀 덤불·물)을 그리고,
 * 슬라이더 값(하늘/햇빛/안개/물결/흔들림/밝기·감마·채도)을 유니폼으로 받아 즉시 반영합니다.
 * 안개 농도와 화면 보정 공식은 실제로 내보내는 쉐이더팩(composite/final)과 동일합니다.
 */

export const PREVIEW_VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

export const PREVIEW_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uTime;
uniform float uDayTime;
uniform vec3 uCamPos;
uniform vec2 uCamRot;
uniform float uSteps;
uniform float uShadows;

uniform vec3 uSkyDay;
uniform vec3 uSkyNight;
uniform vec3 uSun;
uniform float uSunIntensity;
uniform float uFogOn;
uniform float uFogDensity;
uniform vec3 uFogColor;
uniform vec3 uWater;
uniform float uWaterSpeed;
uniform float uWaterReflect;
uniform float uWaveOn;
uniform float uWaveStrength;
uniform float uBrightness;
uniform float uGamma;
uniform float uSaturation;

#define AIR 0.0
#define GRASS 1.0
#define DIRT 2.0
#define STONE 3.0
#define SAND 4.0
#define LOG 5.0
#define LEAVES 6.0
#define TUFT 7.0

const float WATER_LEVEL = 6.0;
const float WATER_SURF = 5.875;
const float MAX_DIST = 96.0;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float terrainHeight(vec2 c) {
  return floor(1.0 + vnoise(c * 0.045) * 9.0 + vnoise(c * 0.13 + 17.0) * 3.0);
}

void column(vec2 xz, out float h, out vec2 d, out float treeBase, out float treeTop) {
  h = terrainHeight(xz);
  vec2 tile = floor(xz / 8.0);
  float r = hash12(tile + 17.0);
  treeBase = -100.0;
  treeTop = -100.0;
  d = vec2(100.0);
  if (r > 0.5) {
    vec2 tpos = tile * 8.0 + 2.0 + floor(vec2(hash12(tile + 3.1), hash12(tile + 7.7)) * 4.0);
    float th = terrainHeight(tpos);
    if (th > WATER_LEVEL) {
      treeBase = th;
      treeTop = th + 4.0 + floor(hash12(tile + 9.3) * 2.0);
      d = xz - tpos;
    }
  }
}

float blockAt(vec3 p, float h, vec2 d, float tb, float tt) {
  if (p.y < h) {
    bool beach = h <= WATER_LEVEL + 1.0;
    if (p.y >= h - 1.0) return beach ? SAND : GRASS;
    if (p.y >= h - 4.0) return beach ? SAND : DIRT;
    return STONE;
  }
  if (tb > -50.0) {
    if (d.x == 0.0 && d.y == 0.0 && p.y < tt) return LOG;
    float ly = p.y - tt;
    if (ly >= -2.0 && ly <= 1.0) {
      float rad = ly >= 0.0 ? 1.0 : 2.0;
      vec2 ad = abs(d);
      if (ad.x <= rad && ad.y <= rad) {
        bool corner = ad.x == rad && ad.y == rad;
        if (corner && (ly > -0.5 || hash13(p) > 0.5)) return AIR;
        return LEAVES;
      }
    }
  }
  if (p.y == h && h > WATER_LEVEL && hash13(p + 0.37) > 0.55) return TUFT;
  return AIR;
}

vec2 faceUV(vec3 q, vec3 n) {
  if (abs(n.x) > 0.5) return q.zy;
  if (abs(n.y) > 0.5) return q.xz;
  return q.xy;
}

vec2 leafSway(vec3 cell) {
  return uWaveOn * uWaveStrength * 0.09 *
    vec2(sin(uTime * 1.7 + cell.y + cell.x * 0.6), cos(uTime * 1.3 + cell.z * 0.6));
}

float tuftMask(vec2 uv, vec3 cell) {
  float sway = uWaveOn * uWaveStrength * 0.35 * sin(uTime * 2.2 + cell.x * 0.7 + cell.z * 0.5);
  float u = uv.x - sway * uv.y * uv.y;
  if (u < 0.0 || u > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  float px = floor(u * 16.0);
  float py = floor(uv.y * 16.0);
  float seed = cell.x + cell.z * 7.0;
  float bladeH = 4.0 + floor(hash12(vec2(px, seed)) * 10.0);
  float on = step(0.35, hash12(vec2(px * 1.7, seed * 3.1)));
  return (py < bladeH && on > 0.5 && px > 1.0 && px < 14.0) ? 1.0 : 0.0;
}

// 반환: 블록 id (AIR = 못 맞힘)
float march(vec3 ro, vec3 rd, float maxSteps, float maxDist, float withTufts,
            out float tHit, out vec3 nHit, out vec3 cell, out vec2 tuv) {
  vec3 pos = floor(ro);
  vec3 stp = sign(rd);
  vec3 inv = 1.0 / max(abs(rd), vec3(1e-5));
  vec3 tMax = (stp * (pos - ro) + stp * 0.5 + 0.5) * inv;
  vec3 mask = vec3(0.0);
  float t = 0.0;
  vec2 lastXZ = vec2(1e9);
  float h = 0.0;
  vec2 d = vec2(0.0);
  float tb = 0.0;
  float tt = 0.0;
  tHit = 1e9;
  nHit = vec3(0.0, 1.0, 0.0);
  cell = vec3(0.0);
  tuv = vec2(0.0);

  for (int i = 0; i < 160; i++) {
    if (float(i) >= maxSteps || t > maxDist) break;
    if (pos.y > 24.0 && rd.y >= 0.0) break;
    if (pos.y < -1.0) break;
    if (pos.x != lastXZ.x || pos.z != lastXZ.y) {
      column(pos.xz, h, d, tb, tt);
      lastXZ = pos.xz;
    }
    float id = blockAt(pos, h, d, tb, tt);
    float tExit = min(tMax.x, min(tMax.y, tMax.z));

    if (id == TUFT) {
      if (withTufts > 0.5) {
        float best = 1e9;
        vec2 bestUV = vec2(0.0);
        float den = rd.x - rd.z;
        if (abs(den) > 1e-4) {
          float s = ((pos.x - ro.x) - (pos.z - ro.z)) / den;
          vec3 q = ro + rd * s - pos;
          if (s >= t && s <= tExit && tuftMask(vec2(q.x, q.y), pos) > 0.5) { best = s; bestUV = vec2(q.x, q.y); }
        }
        den = rd.x + rd.z;
        if (abs(den) > 1e-4) {
          float s = (1.0 - (ro.x - pos.x) - (ro.z - pos.z)) / den;
          vec3 q = ro + rd * s - pos;
          if (s >= t && s <= tExit && s < best && tuftMask(vec2(1.0 - q.x, q.y), pos + 0.5) > 0.5) { best = s; bestUV = vec2(1.0 - q.x, q.y); }
        }
        if (best < 1e8) {
          tHit = best;
          nHit = vec3(0.0, 1.0, 0.0);
          cell = pos;
          tuv = bestUV;
          return TUFT;
        }
      }
    } else if (id != AIR) {
      bool solid = true;
      vec3 n = -mask * stp;
      if (id == LEAVES) {
        vec2 uv = faceUV(ro + rd * t - pos, n) + leafSway(pos);
        vec2 tx = floor(fract(uv) * 16.0);
        if (hash13(vec3(tx, pos.x + pos.y * 3.0 + pos.z * 7.0)) < 0.22) solid = false;
      }
      if (solid) {
        tHit = t;
        nHit = n;
        cell = pos;
        return id;
      }
    }

    if (tMax.x < tMax.y) {
      mask = tMax.x < tMax.z ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
    } else {
      mask = tMax.y < tMax.z ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
    }
    t = dot(tMax, mask);
    tMax += mask * inv;
    pos += mask * stp;
  }
  return AIR;
}

vec3 albedo(float id, vec3 cell, vec3 n, vec2 uv) {
  vec2 tx = floor(fract(uv) * 16.0);
  float r = hash13(vec3(tx, cell.x * 1.0 + cell.y * 57.0 + cell.z * 113.0));
  float v = 0.86 + 0.28 * r;
  vec3 dirt = vec3(0.53, 0.38, 0.26);
  vec3 green = vec3(0.37, 0.62, 0.25);
  if (id == GRASS) {
    if (n.y > 0.5) return green * v;
    if (n.y < -0.5) return dirt * v;
    float edge = 12.0 + floor(hash12(vec2(tx.x, cell.x + cell.z * 3.0)) * 3.0);
    return (tx.y >= edge ? green : dirt) * v;
  }
  if (id == DIRT) return dirt * v;
  if (id == STONE) return vec3(0.5) * (0.8 + 0.25 * hash13(vec3(floor(tx / 2.0), cell.x + cell.y * 5.0 + cell.z * 9.0)) + 0.1 * r);
  if (id == SAND) return vec3(0.86, 0.8, 0.58) * (0.92 + 0.14 * r);
  if (id == LOG) {
    if (abs(n.y) > 0.5) {
      vec2 c = abs(tx - 7.5);
      float ring = max(c.x, c.y);
      return mix(vec3(0.66, 0.5, 0.3), vec3(0.47, 0.34, 0.2), step(0.5, fract(ring / 3.0))) * v;
    }
    float stripe = hash12(vec2(tx.x, cell.x * 13.0 + cell.z));
    return vec3(0.4, 0.3, 0.18) * (0.75 + 0.45 * stripe) * (0.95 + 0.1 * r);
  }
  if (id == LEAVES) return vec3(0.24, 0.5, 0.16) * (0.7 + 0.5 * r);
  if (id == TUFT) return vec3(0.33, 0.62, 0.22) * (0.55 + 0.45 * uv.y) * (0.85 + 0.3 * r);
  return vec3(1.0, 0.0, 1.0);
}

vec3 sunDirection() {
  float a = uDayTime * 6.2831853;
  return normalize(vec3(cos(a), sin(a), 0.3));
}

vec3 shade(vec3 hp, vec3 n, float id, vec3 cell, vec2 tuv, vec3 sunDir, float day, float doShadow) {
  vec2 uv = id == TUFT ? tuv : faceUV(hp - cell, n);
  if (id == LEAVES) uv += leafSway(cell);
  vec3 col = albedo(id, cell, n, uv);

  float diff = id == TUFT ? 0.25 + 0.6 * max(sunDir.y, 0.0) : max(dot(n, sunDir), 0.0);
  float sh = 1.0;
  if (doShadow > 0.5 && diff > 0.0 && day > 0.01) {
    float st; vec3 sn; vec3 sc; vec2 su;
    float sid = march(hp + n * 0.01 + sunDir * 0.01, sunDir, 48.0, 40.0, 0.0, st, sn, sc, su);
    if (sid != AIR) sh = 0.0;
  }
  float face = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.5 : (abs(n.x) > 0.5 ? 0.8 : 0.65));
  if (id == TUFT) face = 0.9;
  vec3 ambient = mix(uSkyNight * 0.9 + vec3(0.03, 0.035, 0.05), uSkyDay * 0.45 + vec3(0.12), day);
  float moon = max(dot(n, -sunDir), 0.0) * (1.0 - day) * 0.18;
  vec3 light = ambient * face + uSun * uSunIntensity * diff * sh * day * 0.9 + vec3(0.6, 0.7, 1.0) * moon;
  return col * light;
}

vec3 skyColor(vec3 rd, vec3 sunDir, float day) {
  vec3 zenith = mix(uSkyNight, uSkyDay, day);
  vec3 horizon = uFogColor * mix(0.12, 1.0, day);
  vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.55, rd.y));
  float sd = max(dot(rd, sunDir), 0.0);
  col += uSun * uSunIntensity * pow(sd, 10.0) * 0.35 * day;
  float sunset = clamp(1.0 - abs(sunDir.y) * 4.0, 0.0, 1.0);
  col += vec3(1.0, 0.42, 0.15) * sunset * pow(sd, 3.0) * 0.45 * (1.0 - smoothstep(0.0, 0.5, rd.y));

  if (day < 0.7 && rd.y > 0.0) {
    float s = hash13(floor(rd * 180.0));
    col += vec3(step(0.9965, s)) * (1.0 - day / 0.7) * 0.9;
  }

  vec3 right = normalize(cross(vec3(0.0, 0.0, 1.0), sunDir));
  vec3 up = cross(sunDir, right);
  float ds = dot(rd, sunDir);
  vec2 q = vec2(dot(rd, right), dot(rd, up)) / max(abs(ds), 1e-3);
  if (ds > 0.0 && max(abs(q.x), abs(q.y)) < 0.07) {
    col = mix(col, uSun * 1.4 + 0.25, 0.95);
  } else if (ds < 0.0 && max(abs(q.x), abs(q.y)) < 0.055) {
    float crater = step(0.75, hash12(floor(q * 60.0)));
    col = mix(col, vec3(0.85, 0.88, 0.95) * (1.0 - crater * 0.25), 0.9);
  }

  if (rd.y > 0.02) {
    float tc = (40.0 - uCamPos.y) / rd.y;
    vec2 cp = uCamPos.xz + rd.xz * tc + vec2(uTime * 1.2, 0.0);
    float cloud = step(0.62, vnoise(floor(cp / 6.0) * 0.35));
    float fade = exp(-tc * 0.004);
    col = mix(col, mix(vec3(0.22, 0.24, 0.32), vec3(1.0), day), cloud * 0.75 * fade);
  }
  return col;
}

vec3 applyFog(vec3 col, float dist, float day) {
  vec3 fogCol = uFogColor * mix(0.12, 1.0, day);
  float f = uFogOn * (1.0 - exp(-dist * uFogDensity * 0.015));
  f = max(f, smoothstep(MAX_DIST * 0.6, MAX_DIST, dist));
  return mix(col, fogCol, clamp(f, 0.0, 1.0));
}

void main() {
  vec2 sp = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float yaw = uCamRot.x;
  float pitch = uCamRot.y;
  vec3 fwd = vec3(cos(pitch) * sin(yaw), sin(pitch), cos(pitch) * cos(yaw));
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
  vec3 up = cross(fwd, right);
  vec3 rd = normalize(fwd * 1.1 + sp.x * right + sp.y * up);
  vec3 ro = uCamPos;

  vec3 sunDir = sunDirection();
  float day = smoothstep(-0.15, 0.2, sunDir.y);

  float t; vec3 n; vec3 cell; vec2 tuv;
  float id = march(ro, rd, uSteps, MAX_DIST, 1.0, t, n, cell, tuv);

  float tw = rd.y < 0.0 ? (WATER_SURF - ro.y) / rd.y : 1e9;
  vec3 col;

  if (tw > 0.0 && tw < t && tw < MAX_DIST) {
    vec3 wp = ro + rd * tw;
    float wt = uTime * uWaterSpeed;
    vec2 q = floor(wp.xz * 16.0) / 16.0;
    vec3 wn = normalize(vec3(
      0.06 * sin(q.x * 2.7 + wt * 2.1) * cos(q.y * 1.9 + wt * 1.3),
      1.0,
      0.06 * cos(q.y * 2.3 - wt * 1.7) * sin(q.x * 1.5 - wt * 1.1)));

    vec3 under = uWater * 0.3;
    if (id != AIR) {
      under = shade(ro + rd * t, n, id, cell, tuv, sunDir, day, 0.0);
      under = mix(under, uWater * 0.45 * (0.3 + 0.7 * day), 1.0 - exp(-(t - tw) * 0.35));
    }

    vec3 rrd = reflect(rd, wn);
    float rt; vec3 rn; vec3 rc; vec2 ruv;
    float rid = march(wp + vec3(0.0, 0.02, 0.0), rrd, uSteps * 0.45, 64.0, 0.0, rt, rn, rc, ruv);
    vec3 refl = rid != AIR
      ? applyFog(shade(wp + rrd * rt, rn, rid, rc, ruv, sunDir, day, 0.0), rt + tw, day)
      : skyColor(rrd, sunDir, day);

    float fres = pow(1.0 - max(dot(-rd, wn), 0.0), 4.0);
    float k = clamp((0.15 + 0.85 * fres) * uWaterReflect, 0.0, 1.0);
    vec3 base = mix(under, uWater * (0.35 + 0.65 * day), 0.35);
    col = mix(base, refl, k);
    float spec = pow(max(dot(reflect(-sunDir, wn), -rd), 0.0), 64.0) * day * uWaterReflect;
    col += uSun * uSunIntensity * spec * 0.8;
    col = applyFog(col, tw, day);
  } else if (id != AIR) {
    col = shade(ro + rd * t, n, id, cell, tuv, sunDir, day, uShadows);
    col = applyFog(col, t, day);
  } else {
    col = skyColor(rd, sunDir, day);
  }

  col *= uBrightness;
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, uSaturation);
  col = pow(max(col, vec3(0.0)), vec3(1.0 / uGamma));
  vec2 sv = gl_FragCoord.xy / uRes - 0.5;
  col *= 1.0 - dot(sv, sv) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}
`
