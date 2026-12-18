import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, ShaderMaterial } from 'three'
import { beamShape } from './LightShafts'
import { palette } from './palette'

function sprite() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const context = canvas.getContext('2d')!
  const paints = context.createRadialGradient(16, 16, 0, 16, 16, 16)
  paints.addColorStop(0, 'rgba(255,255,255,1)')
  paints.addColorStop(.36, 'rgba(255,255,255,.78)')
  paints.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = paints
  context.fillRect(0, 0, 32, 32)
  return new CanvasTexture(canvas)
}

export function createDustMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uSprite: { value: sprite() }, uGold: { value: new Color(palette.gold300) },
      uTime: { value: 0 }, uPixels: { value: 700 }, uOpacity: { value: .35 },
      uLength: { value: beamShape.length }, uRadius: { value: beamShape.baseRadius }, uTip: { value: beamShape.topRadius },
    },
    vertexShader: /* glsl */`
      uniform float uTime, uPixels, uLength, uRadius, uTip;
      attribute float aSeed;
      varying float vOpacity;
      void main() {
        vec3 p = position;
        p.x += sin(uTime*.48 + aSeed*12.) * .13;
        p.z += cos(uTime*.31 + aSeed*21.) * .14;
        p.y += sin(uTime*.23 + aSeed*43.) * .30;
        float t = clamp(p.y/uLength,0.,1.);
        float ratio = length(p.xz)/mix(uRadius,uTip,t);
        vec4 eye = modelViewMatrix*vec4(p,1.);
        vOpacity = (1.-smoothstep(.34,1.,ratio)) * smoothstep(0.,.08,t) * (1.-smoothstep(.55,.99,t));
        vOpacity *= smoothstep(.7,2.,-eye.z) * (.44+.56*aSeed);
        gl_PointSize = clamp(uPixels * (.012 + aSeed*.025) / max(1.,-eye.z), 1.0, 4.0);
        gl_Position = projectionMatrix*eye;
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D uSprite;
      uniform vec3 uGold;
      uniform float uOpacity;
      varying float vOpacity;
      void main() {
        gl_FragColor = vec4(uGold*1.3, texture2D(uSprite,gl_PointCoord).a*vOpacity*uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

export function createDustGeometry(count: number, seed: number) {
  const points = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const height = .35 + next() * (beamShape.length - .6)
    const radius = (beamShape.baseRadius + (beamShape.topRadius - beamShape.baseRadius) * (height / beamShape.length))
      * Math.sqrt(next()) * .86
    const angle = next() * Math.PI * 2
    points.set([radius * Math.cos(angle), height, radius * Math.sin(angle)], i * 3)
    seeds[i] = next()
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(points, 3))
    .setAttribute('aSeed', new BufferAttribute(seeds, 1))
}
