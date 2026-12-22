import { Color, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from 'three'
import { bracketLevels } from './Brackets'
import { wallRenderBlocks } from './Corridor'
import type { gradeAt } from './grade'
import { floorHeightAt, niches, shaft } from './layout'
import type { LightTextures } from './lighting'
import { reliefMotifs } from './materials/reliefAtlas'
import { palette } from './palette'
import { pavilionMasonry } from './Pavilions'

type Panel = { position: [number, number, number]; rotation: number; width: number; height: number; motif: number; band?: boolean }

function variedWidths(span: number, unit: number) {
  const count = Math.max(2, Math.round(span / unit))
  const weights = Array.from({ length: count }, (_, index) => .72 + ((index * 7 + 3) % 5) * .14)
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return weights.map(weight => span * weight / total)
}

function wallReliefs() {
  const panels: Panel[] = []
  for (const [x, y, z, length, height, depth] of wallRenderBlocks) {
    const side = Math.sign(z)
    const face = z - side * (depth / 2 + .009)
    // Outer corridor walls (|z| > 9.65) now carry 3D carved wall bands.
    if (length < .44 || height < .40 || Math.abs(face) < 3.98 || Math.abs(face) > 9.5) continue
    const count = Math.max(1, Math.floor(length / .88))
    const panelWidth = Math.min(.80, length / count * .88)
    const panelHeight = Math.min(.70, height * .57)
    const visibleHeight = y + height / 2 - floorHeightAt(x)
    const levelCount = Math.abs(face) > 9.65 && height > 2.2 ? Math.min(5, Math.max(1, Math.floor((visibleHeight - .1) / .90))) : 1
    const levels = Array.from({ length: levelCount }, (_, index) => index * .90)
    for (const level of levels) for (let index = 0; index < count; index++) {
      const center = x - length / 2 + length * (index + .5) / count
      panels.push({ position: [center, y + height / 2 - panelHeight / 2 - .10 - level, face],
        rotation: side > 0 ? Math.PI : 0, width: panelWidth, height: panelHeight,
        motif: (panels.length + Math.floor(Math.abs(center * 3))) % reliefMotifs.length })
    }
  }
  return panels
}

function friezes() {
  const panels: Panel[] = []
  for (const [x, y, z, length, height, depth, roll = 0, yaw = 0, stoneClass] of pavilionMasonry) {
    if (roll || yaw || height < .14 || height > .43) continue
    if (length > 2.5 && depth < 1.8) {
      const side = Math.sign(z) || 1
      let cursor = x - length / 2
      variedWidths(length, .74).forEach((segment, index) => {
        panels.push({ position: [cursor + segment / 2, y, z - side * (depth / 2 + .008)],
          rotation: side > 0 ? Math.PI : 0, width: segment * .995, height: height * .78,
          motif: (index * 3 + Math.floor(Math.abs(x) * 2)) % reliefMotifs.length, band: true })
        cursor += segment
      })
    } else if (depth > 2.5 && length < 1.8) {
      const segments = variedWidths(depth, .74)
      for (const side of [-1, 1]) {
        let cursor = z - depth / 2
        segments.forEach((segment, index) => {
          panels.push({ position: [x + side * (length / 2 + .008), y, cursor + segment / 2],
            rotation: side * Math.PI / 2, width: segment * .995, height: height * .78,
            motif: (index * 5 + 1) % reliefMotifs.length, band: true })
          cursor += segment
        })
      }
    } else if (stoneClass !== 2 && length >= .65 && length <= 1.1 && depth >= .65 && depth <= 1.15 && Math.abs(z) > 3) {
      const side = Math.sign(z)
      panels.push({ position: [x, y, z - side * (depth / 2 + .008)], rotation: side > 0 ? Math.PI : 0,
        width: length * .80, height: height * .72, motif: 2 })
    }
  }
  return panels
}

function ringReliefs() {
  const panels: Panel[] = []
  bracketLevels.forEach((level, row) => {
    const overhang = .60 + row * .115
    for (let index = 0; index < 20; index++) {
      const angle = (index + (row % 2) * .5) * Math.PI * 2 / 20
      if (level === -20 && Math.abs(angle - Math.PI) < .54) continue
      const radius = shaft.radius - overhang * 1.085 - .01
      const x = Math.cos(angle), z = Math.sin(angle)
      panels.push({ position: [shaft.x + x * radius, level - .03, z * radius],
        rotation: Math.atan2(-x, -z), width: .82, height: .10, motif: (index + row) % 4 })
    }
  })
  return panels
}

function nicheFrames() {
  const panels: Panel[] = []
  for (const { position: [x, y, z] } of niches) {
    const side = Math.sign(z)
    const rotation = side > 0 ? Math.PI : 0
    for (const jamb of [-1, 1]) for (let index = 0; index < 3; index++) panels.push({
      position: [x + jamb * .86, y - .59 + index * .59, side * 9.702],
      rotation, width: .145, height: .54, motif: 7,
    })
    for (const level of [-1, 1]) for (let index = 0; index < 3; index++) panels.push({
      position: [x - .65 + index * .65, y + level * 1.025, side * 9.622],
      rotation, width: .61, height: .13, motif: (index + 1) % 4,
    })
  }
  return panels
}

export const wallReliefPanels = wallReliefs()
export const friezePanels = friezes()
export const shaftReliefPanels = ringReliefs()

export function createOrnaments(lighting: LightTextures, albedo: Texture, surface: Texture, atlas: Texture) {
  const panels = [...wallReliefPanels, ...friezePanels, ...shaftReliefPanels, ...nicheFrames()]
  const geometry = new PlaneGeometry()
  geometry.setAttribute('ornamentStyle', new InstancedBufferAttribute(Float32Array.from(panels, panel => panel.motif), 1))
  geometry.setAttribute('ornamentBand', new InstancedBufferAttribute(Float32Array.from(panels, panel => panel.band ? 1 : 0), 1))
  const material = new ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlas }, uAlbedo: { value: albedo }, uSurface: { value: surface },
      uSand: { value: new Color(palette.sand300) }, uMid: { value: new Color(palette.sand500) },
      uAmbient: { value: new Color() }, uFog: { value: new Color() }, uSun: { value: new Vector3() },
      uSunIntensity: { value: 1 }, uAmbientStrength: { value: 1 }, uNear: { value: 14 }, uFar: { value: 100 },
      uProgress: { value: 0 }, uAo: { value: lighting.ao }, uSunA: { value: lighting.sun[1] },
      uSunB: { value: lighting.sun[2] }, uInvSize: { value: lighting.invSize }, uBlend: { value: .2 }, uStep: { value: lighting.step },
    },
    vertexShader: /* glsl */`
      attribute float ornamentStyle;
      attribute float ornamentBand;
      varying vec2 vUv;
      varying float vMotif;
      varying float vBand;
      varying vec3 vWorld,vTangent,vBitangent,vNormal;
      void main() {
        vUv = uv;
        vMotif = ornamentStyle;
        vBand = ornamentBand;
        vec4 world = modelMatrix*instanceMatrix*vec4(position,1.);
        mat3 basis = mat3(modelMatrix)*mat3(instanceMatrix);
        vTangent = normalize(basis[0]);
        vBitangent = normalize(basis[1]);
        vNormal = normalize(basis[2]);
        vWorld = world.xyz;
        gl_Position = projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      varying float vMotif;
      varying float vBand;
      varying vec3 vWorld,vTangent,vBitangent,vNormal;
      uniform sampler2D uAtlas,uAlbedo,uSurface;
      uniform highp sampler3D uAo,uSunA,uSunB;
      uniform vec3 uSand,uMid,uAmbient,uFog,uSun,uInvSize;
      uniform float uSunIntensity,uAmbientStrength,uNear,uFar,uProgress,uBlend,uStep;
      void main() {
        vec2 tile = vec2(mod(vMotif,4.),floor(vMotif/4.));
        vec2 reliefUv = vBand > .5 ? vUv*.68+.16 : vUv*.94+.03;
        vec4 relief = texture2D(uAtlas,(tile+reliefUv)/vec2(4.,2.));
        vec2 quarryUV = vec2(dot(vWorld,vTangent),vWorld.y)/2.7+vec2(.63,.09);
        vec3 albedo = texture2D(uAlbedo,quarryUV).rgb;
        vec4 grain = texture2D(uSurface,quarryUV);
        vec2 detail = (relief.rg*2.-1.)*1.42+(grain.rg*2.-1.)*.48;
        vec3 bump = normalize(vNormal+vTangent*detail.x+vBitangent*detail.y);
        vec3 coord = (vWorld+vNormal*uStep*.92-vec3(-8.,-32.,-12.))*uInvSize;
        float ao = 1., visibility = 1.;
        if (all(greaterThanEqual(coord,vec3(0.))) && all(lessThanEqual(coord,vec3(1.)))) {
          ao = texture(uAo,coord).r;
          visibility = mix(texture(uSunA,coord).r,texture(uSunB,coord).r,uBlend);
        }
        float sun = max(0.,dot(bump,uSun));
        float rake = max(0.,dot(bump,normalize(vTangent*(-.62)+vBitangent*.75+vNormal*.38)));
        vec3 stone = mix(mix(uMid,uSand,.28+.60*relief.b),albedo,.67)*(.40+.92*relief.b)*(.47+.53*grain.a)*(.48+.52*relief.a);
        float dry = 1.-smoothstep(.52,.71,uProgress);
        float contact = .52+.48*ao;
        vec3 bounce = vec3(.18,.079,.031)*(.25+.75*visibility)*.43;
        vec3 sky = vec3(.05,.105,.125)*ao*uAmbientStrength;
        vec3 lit = stone*((uAmbient*uAmbientStrength*(.16+.58*ao)*.70+bounce+sky)*contact+sun*uSunIntensity*visibility*.51);
        lit += stone*(.045+.62*rake)*relief.b*dry;
        float shade = smoothstep(.14,.83,(1.-visibility)*.77+(1.-ao)*.36)*(.28+.72*dry);
        lit = mix(lit*vec3(1.04,.99,.94),lit*vec3(.44,1.03,1.35),shade*.84);
        float depth = length(cameraPosition-vWorld);
        vec3 fog = mix(uFog*.43,vec3(.012,.051,.061),smoothstep(.20,.40,uProgress)*.77);
        lit = mix(lit,fog,smoothstep(uNear,uFar,depth)*.91);
        gl_FragColor = vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new InstancedMesh(geometry, material, panels.length)
  const transform = new Object3D()
  panels.forEach((panel, index) => {
    transform.position.set(...panel.position)
    transform.rotation.set(0, panel.rotation, 0)
    transform.scale.set(panel.width, panel.height, 1)
    transform.updateMatrix()
    mesh.setMatrixAt(index, transform.matrix)
  })
  mesh.computeBoundingSphere()
  return {
    mesh,
    update(sun: Vector3, grade: ReturnType<typeof gradeAt>, progress: number, key: number, blend: number) {
      const u = material.uniforms
      u.uSun.value.copy(sun)
      u.uAmbient.value.setRGB(...grade.ambient); u.uFog.value.setRGB(...grade.fog)
      u.uSunIntensity.value = grade.sunIntensity; u.uAmbientStrength.value = grade.ambientStrength
      u.uNear.value = grade.near; u.uFar.value = grade.far; u.uProgress.value = progress
      u.uSunA.value = lighting.sun[key]; u.uSunB.value = lighting.sun[key + 1]; u.uBlend.value = blend
    },
    dispose() { mesh.dispose(); geometry.dispose(); material.dispose() },
  }
}
