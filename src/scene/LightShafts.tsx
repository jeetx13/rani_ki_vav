import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3, type Data3DTexture } from 'three'
import { noiseGlsl } from './materials/noise'
import { palette } from './palette'
import { shaft, tank } from './layout'

export const beamShape = { length: 14, baseRadius: 2.8, topRadius: .32 }
export const entranceAnchor = [5.65, -2.18, -1.16] as const
export const pavilionAnchor = [25.8, -9.65, -1.55] as const
export const tankLight = [51.2, tank.waterY, -.8] as const
export const wellLight = [shaft.x + .93, shaft.floorY + .34, -.14] as const
export const tankBeam = { length: 18, baseRadius: .92, topRadius: 1.55 }
export const wellBeam = { length: 30, baseRadius: .31, topRadius: 1.49 }

export function createShaftMaterial(origin: readonly [number, number, number], strength: number, noise: Data3DTexture, shape = beamShape) {
  return new ShaderMaterial({
    uniforms: {
      uOrigin: { value: new Vector3(...origin) }, uAxis: { value: new Vector3(0, 1, 0) },
      uNoiseField: { value: noise },
      uGold: { value: new Color(palette.gold300) },
      uLength: { value: shape.length }, uRadius: { value: shape.baseRadius },
      uTip: { value: shape.topRadius }, uTime: { value: 0 }, uProgress: { value: 0 },
      uOpacity: { value: strength }, uStrength: { value: strength },
    },
    side: DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      varying float vInside;
      uniform vec3 uOrigin, uAxis;
      uniform float uLength, uRadius, uTip;
      void main() {
        vec4 point = modelMatrix * vec4(position,1.0);
        vWorld = point.xyz;
        gl_Position = projectionMatrix * viewMatrix * point;
        vec3 eye = cameraPosition-uOrigin;
        float eyeHeight = dot(eye,uAxis);
        float eyeRadius = mix(uRadius,uTip,clamp(eyeHeight/uLength,0.,1.));
        float radial = length(eye-uAxis*eyeHeight)/eyeRadius;
        vInside = float(eyeHeight >= 0. && eyeHeight <= uLength && radial < 1.);
        // When the viewer is within the volume, the medium is in front of
        // the masonry. Ease its depth toward the near plane to avoid
        // clipping the glow at the far exit surface of the cone.
        float insideWeight = vInside*(1.0-smoothstep(.72,1.0,radial));
        gl_Position.z = mix(gl_Position.z,-.995*gl_Position.w,insideWeight);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vWorld;
      varying float vInside;
      uniform vec3 uOrigin, uAxis, uGold;
      uniform float uLength, uRadius, uTip, uOpacity, uStrength, uTime, uProgress;
      ${noiseGlsl}
      void main() {
        if (uOpacity <= .0) discard;
        // The entry surface of the volume stays visible in front of a stone
        // surface even when its exit is behind it. From inside use the exit.
        if (gl_FrontFacing == (vInside > .5)) discard;
        vec3 view = normalize(vWorld-cameraPosition);
        vec3 offset = vWorld-uOrigin;
        vec3 radialView = view-uAxis*dot(view,uAxis);
        vec3 perpendicular = offset-uAxis*dot(offset,uAxis);
        float t = -dot(perpendicular,radialView)/max(.018,dot(radialView,radialView));
        t = max(t,-length(vWorld-cameraPosition)+.08);
        vec3 center = offset+view*t;
        float height = dot(center,uAxis);
        float radius = mix(uRadius,uTip,clamp(height/uLength,0.,1.));
        float radial = length(center-uAxis*height)/radius;
        float core = pow(max(0.,1.-radial),2.45);
        float endpoints = smoothstep(0.,1.12,height)*(1.0-smoothstep(.70,1.,height/uLength));
        float surfaceHeight = dot(offset,uAxis);
        // Fade the proxy itself at both ends. The closest point on the ray can
        // still be in the bright core when the ray leaves through an end cap.
        endpoints *= smoothstep(0.,1.5,surfaceHeight)*(1.0-smoothstep(.88,1.,surfaceHeight/uLength));
        float nearFade = smoothstep(.18,2.0,length(center+uOrigin-cameraPosition));
        float mask = core*endpoints*nearFade*uOpacity*uStrength;
        if (mask <= .0001) discard;
        vec3 filament = center-uAxis*height;
        float stream = .57 + .32*noise3(filament*2.8 + uAxis*height*.36 + vec3(0.,uTime*.085,0.))
          + .11*noise3(filament*5.5 + uAxis*height*.62 + vec3(uProgress,0.,uTime*.12));
        float alpha = mask*stream;
        gl_FragColor = vec4(uGold*1.41,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}
