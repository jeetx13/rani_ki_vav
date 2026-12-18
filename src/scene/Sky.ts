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
      uAir: { value: new Color(palette.aqua300).lerp(new Color(palette.sand100), .61) },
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
      uniform vec3 uZenith, uHorizon, uAir, uGlare, uSun;
      uniform float uTime,uAscent;
      ${noiseGlsl}
      void main() {
        vec3 ray = normalize(vRay);
        float ripple = (noise3(vec3(ray.z*73.0, ray.y*44.0-uTime*.24, uTime*.31))-.5)*.012;
        float horizon = exp(-abs(ray.y+ripple)*10.);
        float height = 1.-exp(-max(0.,ray.y+ripple*horizon)*3.2);
        float towardSun = max(0.0,dot(ray,uSun));
        float rayleigh = .75*(1.+towardSun*towardSun);
        vec3 aerial = mix(uZenith,uAir,.86)*(.90+.12*rayleigh);
        vec3 color = mix(aerial,uHorizon*.98,horizon*.87+.13*(1.-height));
        float disk = smoothstep(.99931,.99986,towardSun);
        float mie = .045*pow(max(.035,1.6241-1.58*towardSun),-1.5);
        float halo = min(1.25,mie)+pow(towardSun,220.)*.40;
        float diffuseGlare = horizon * (.06 + .19*pow(max(0.0,dot(ray,normalize(vec3(1.,.04,.18)))),16.));
        vec3 glareAxis = normalize(vec3(1.,.047+.052*uSun.y,.11+.15*uSun.z));
        float glareRay = max(0.0,dot(ray,glareAxis));
        float reflectedGlare = (pow(glareRay,87.)*.24 + smoothstep(.9991,.99968,glareRay)*.86)
          * (1.0-smoothstep(.04,.38,uSun.x));
        color += uGlare*(disk*2.4+halo+diffuseGlare+reflectedGlare);
        vec2 cloudUV = ray.xz/max(.14,ray.y+.22);
        float cloud = noise3(vec3(cloudUV*vec2(4.2,7.5)+vec2(uTime*.035,0.),4.7));
        float cirrus = smoothstep(.58,.84,cloud)*smoothstep(.015,.12,ray.y)*(1.-smoothstep(.36,.76,ray.y));
        color = mix(color,uHorizon*.97,cirrus*.32);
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
