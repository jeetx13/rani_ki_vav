import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, InstancedMesh, LinearFilter,
  LinearMipmapLinearFilter, Mesh, Object3D, PlaneGeometry, RepeatWrapping, RGBAFormat,
  ShaderMaterial, Vector3,
} from 'three'
import { corridor, shaft } from './layout'
import type { LightTextures } from './lighting'
import { field } from './materials/stoneTextures'
import { palette } from './palette'

const size = 256
const tau = Math.PI * 2
const fract = (value: number) => value - Math.floor(value)
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)

function tile(data: Uint8Array<ArrayBuffer>) {
  const texture = new DataTexture(data, size, size, RGBAFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 2
  texture.needsUpdate = true
  return texture
}

function bakeEarth() {
  const height = new Float32Array(size * size)
  const albedo = new Uint8Array(size * size * 4)
  const normals = new Uint8Array(albedo.length)
  const sand = new Color(palette.sand300), clay = new Color(palette.sand700)
  const clouds = field(7, 11, 208), sedimentField = field(23, 19, 496), pebbles = field(77, 91, 635)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size
      const grit = hash(x, y)
      const sediment = clouds(u, v)*.68 + sedimentField(u, v)*.32 - .5
      const small = pebbles(u, v) - .5
      const index = y * size + x
      height[index] = .42 + sediment * .19 + small * .09 + grit * .045
      const tint = clamp(.47 + sediment * .26 + small * .19 + (grit - .5) * .23)
      const grain = .88 + grit * .19
      albedo[index * 4] = 255 * (sand.r + (clay.r - sand.r) * tint) * grain
      albedo[index * 4 + 1] = 255 * (sand.g + (clay.g - sand.g) * tint) * grain
      albedo[index * 4 + 2] = 255 * (sand.b + (clay.b - sand.b) * tint) * grain
      albedo[index * 4 + 3] = 255
    }
  }
  const at = (x: number, y: number) => height[((y + size) % size) * size + (x + size) % size]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 3
      const dz = (at(x, y - 1) - at(x, y + 1)) * 3
      const length = Math.hypot(dx, 1, dz)
      const index = (y * size + x) * 4
      normals[index] = 255 * (.5 + .5 * dx / length)
      normals[index + 1] = 255 * (.5 + .5 * dz / length)
      normals[index + 2] = 255 * (.5 + .5 / length)
      normals[index + 3] = 255
    }
  }
  return { albedo: tile(albedo), normal: tile(normals) }
}

export function earthHeight(x: number, z: number) {
  const distance = Math.hypot(Math.max(0, -x, x - shaft.end), Math.max(0, Math.abs(z) - corridor.outerHalfWidth))
  const swell = smooth((distance - 2) / 29)
  return .012 + swell * (.38 + .22 * Math.sin(x * .14 + z * .09) + .14 * Math.cos(z * .17 - x * .06))
}

function terrainGeometry() {
  const positions: number[] = [], indices: number[] = []
  const outside = 160, edge = corridor.outerHalfWidth
  // Four continuous strips form the ring, leaving the authored excavation open.
  const strips = [[-outside, 0, -outside, outside], [shaft.end, outside, -outside, outside],
    [0, shaft.end, -outside, -edge], [0, shaft.end, edge, outside]]
  for (const [left, right, near, far] of strips) {
    const columns = Math.ceil((right - left) / 5), rows = Math.ceil((far - near) / 5)
    const offset = positions.length / 3
    for (let row = 0; row <= rows; row++) {
      const z = near + (far - near) * row / rows
      for (let col = 0; col <= columns; col++) {
        const x = left + (right - left) * col / columns
        positions.push(x, earthHeight(x, z), z)
        if (col < columns && row < rows) {
          const a = offset + row * (columns + 1) + col
          const b = a + 1, c = a + columns + 1, d = c + 1
          indices.push(a, c, b, b, c, d)
        }
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function distantCards(haze: Color) {
  const geometry = new PlaneGeometry(1, 1)
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uHaze: { value: haze }, uLeaf: { value: new Color(palette.umber800).lerp(new Color(palette.teal900), .32) } },
    vertexShader: /* glsl */`
      varying vec2 vCard;
      varying float vDistance;
      void main() {
        vCard = uv;
        vec4 world = modelMatrix*instanceMatrix*vec4(position,1.);
        vDistance = length(world.xyz-cameraPosition);
        gl_Position = projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vCard;
      varying float vDistance;
      uniform vec3 uHaze,uLeaf;
      void main() {
        vec2 p = vCard;
        float crown = max(1.-length((p-vec2(.5,.57))*vec2(2.25,2.7)),
          max(1.-length((p-vec2(.24,.39))*vec2(4.7,3.6)),1.-length((p-vec2(.76,.43))*vec2(4.3,3.1))));
        float stem = min(.032-abs(p.x-.51),.58-p.y)*8.;
        float alpha = smoothstep(-.03,.05,max(crown,stem));
        if (alpha < .005) discard;
        float distanceFade = smoothstep(30.,155.,vDistance);
        vec3 leaf = mix(uLeaf,uHaze,.25+.65*distanceFade);
        gl_FragColor = vec4(leaf,alpha*(.92-.52*distanceFade));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const count = 68
  const mesh = new InstancedMesh(geometry, material, count)
  const object = new Object3D()
  for (let index = 0; index < count; index++) {
    const distant = index < 60
    const angle = distant ? (index + (hash(index, 25)-.5)*.75) / 60 * tau : index * 2.399
    const radius = distant ? 101 + hash(index, 9) * 30 : 23 + hash(index, 6) * 14
    const x = 32 + Math.cos(angle) * radius, z = Math.sin(angle) * radius
    // Keep foreground shrubs beyond the cut's silhouette and away from its mouth.
    const side = z < 0 ? -1 : 1
    const zPosition = distant ? z : side * Math.max(Math.abs(z), 17)
    const tall = distant ? 2.9 + hash(index, 4) * 2.4 : .8 + hash(index, 3) * .8
    const width = tall * (1.14 + hash(index, 5) * .6)
    object.position.set(x, earthHeight(x, zPosition) + tall / 2, zPosition)
    object.rotation.y = Math.atan2(32 - x, -zPosition)
    object.scale.set(width, tall, 1)
    object.updateMatrix()
    mesh.setMatrixAt(index, object.matrix)
  }
  mesh.computeBoundingSphere()
  return mesh
}

export function createTerrain(lighting: LightTextures) {
  const textures = bakeEarth()
  const haze = new Color(palette.sand100).lerp(new Color(palette.teal700), .13)
  const material = new ShaderMaterial({
    uniforms: {
      uEarth: { value: textures.albedo }, uNormal: { value: textures.normal }, uSun: { value: new Vector3() },
      uSunTint: { value: new Color(1, 1, 1) },
      uHaze: { value: haze }, uAo: { value: lighting.ao }, uSunA: { value: lighting.sun[1] },
      uSunB: { value: lighting.sun[2] }, uInvSize: { value: lighting.invSize }, uBlend: { value: .2 },
      uStep: { value: lighting.step },
    },
    vertexShader: /* glsl */`
      varying vec3 vPoint,vNormal;
      void main() {
        vPoint = position;
        vNormal = normal;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vPoint,vNormal;
      uniform sampler2D uEarth,uNormal;
      uniform highp sampler3D uAo,uSunA,uSunB;
      uniform vec3 uSun,uHaze,uInvSize,uSunTint;
      uniform float uStep,uBlend;
      void main() {
        vec2 uv = vPoint.xz/7.2;
        vec3 earth = texture2D(uEarth,uv).rgb;
        vec2 fine = texture2D(uNormal,uv).rg*2.-1.;
        vec3 n = normalize(vNormal+vec3(fine.x,0.,fine.y)*.31);
        float macro = .94+.09*sin(vPoint.x*.21+vPoint.z*.14)*cos(vPoint.z*.19-vPoint.x*.11);
        vec3 coord = (vPoint+vec3(0.,uStep,0.)-vec3(-8.,-32.,-12.))*uInvSize;
        float ao = 1., direct = 1.;
        if (all(greaterThanEqual(coord,vec3(0.))) && all(lessThanEqual(coord,vec3(1.)))) {
          ao = texture(uAo,coord).r;
          direct = mix(texture(uSunA,coord).r,texture(uSunB,coord).r,uBlend);
        }
        float light = max(0.,dot(n,uSun));
        vec3 color = earth*macro*(vec3(.68,.79,.83)*(.55+.45*ao)+vec3(1.19,1.04,.84)*uSunTint*light*direct*.66);
        float far = smoothstep(36.,155.,length(cameraPosition-vPoint));
        color = mix(color,uHaze*.68,far);
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const ground = new Mesh(terrainGeometry(), material)
  ground.renderOrder = -1
  const cards = distantCards(haze)
  return {
    ground, cards,
    update(sun: Vector3, key: number, blend: number, tint: Color) {
      material.uniforms.uSun.value.copy(sun)
      material.uniforms.uSunTint.value.copy(tint)
      material.uniforms.uSunA.value = lighting.sun[key]
      material.uniforms.uSunB.value = lighting.sun[key + 1]
      material.uniforms.uBlend.value = blend
    },
    dispose() {
      ground.geometry.dispose(); material.dispose(); textures.albedo.dispose(); textures.normal.dispose()
      cards.geometry.dispose(); cards.material.dispose(); cards.dispose()
    },
  }
}
