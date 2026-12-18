import { BackSide, Color, ShaderMaterial, Vector3, type Data3DTexture } from 'three'
import { palette } from './palette'
import { noiseGlsl } from './materials/noise'

export function createSkyMaterial(zenith: string, noise: Data3DTexture) {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new Color(zenith) },
      uNoiseField: { value: noise },
      uHorizon: { value: new Color(palette.sand100) },
      uGlare: { value: new Color(palette.gold300) },
      uSun: { value: new Vector3() },
      uTime: { value: 0 },
      uAscent: { value: 0 },
    },
    vertexShader: /* glsl */`
      varying vec3 vRay;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.0);
        vRay = world.xyz-cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * world;
        // Paint only pixels left by opaque architecture, including distant ground.
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vRay;
      uniform vec3 uZenith, uHorizon, uGlare, uSun;
      uniform float uTime,uAscent;
      ${noiseGlsl}
      void main() {
        vec3 ray = normalize(vRay);
        float ripple = (noise3(vec3(ray.z*73.0, ray.y*44.0-uTime*.24, uTime*.31))-.5)*.012;
        float horizon = exp(-abs(ray.y+ripple)*12.);
        float height = smoothstep(-.02,.68,ray.y+ripple*horizon);
        vec3 color = mix(uHorizon*.93,uZenith*.74,height);
        float towardSun = max(0.0,dot(ray,uSun));
        float disk = smoothstep(.99931,.99986,towardSun);
        float halo = pow(towardSun,42.)*.55 + pow(towardSun,220.)*.73;
        float diffuseGlare = horizon * (.06 + .19*pow(max(0.0,dot(ray,normalize(vec3(1.,.04,.18)))),16.));
        vec3 glareAxis = normalize(vec3(1.,.047+.052*uSun.y,.11+.15*uSun.z));
        float glareRay = max(0.0,dot(ray,glareAxis));
        float reflectedGlare = (pow(glareRay,87.)*.24 + smoothstep(.9991,.99968,glareRay)*.86)
          * (1.0-smoothstep(.04,.38,uSun.x));
        color += uGlare*(disk*2.4+halo+diffuseGlare+reflectedGlare);
        float zenith = max(0.0,ray.y);
        float aperture = .84*pow(zenith,12.) + 1.98*pow(zenith,58.) + .45*smoothstep(.994,.9996,zenith);
        color += mix(uGlare,uHorizon,.43)*aperture*uAscent;
        color *= 1.0-.94*smoothstep(.026,.32,-ray.y);
        gl_FragColor = vec4(color,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}
