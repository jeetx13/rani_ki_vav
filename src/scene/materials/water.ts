import { Color, ShaderMaterial, Vector2, Vector3, Vector4, type Data3DTexture } from 'three'
import { maxRipples } from '../../audio/dripScheduler'
import { palette } from '../palette'
import { noiseGlsl } from './noise'

export function createWaterMaterial(shaftPool: boolean, noise: Data3DTexture) {
  return new ShaderMaterial({
    uniforms: {
      uDark: { value: new Color(palette.teal900) }, uTeal: { value: new Color(palette.teal700) },
      uNoiseField: { value: noise },
      uAqua: { value: new Color(palette.aqua300) }, uGold: { value: new Color(palette.gold300) },
      uSun: { value: new Vector3(0, 1, 0) }, uFog: { value: new Color(palette.teal900) },
      uLight: { value: new Vector2() }, uTime: { value: 0 }, uRippleTime: { value: 0 }, uTier: { value: 1 },
      uSunIntensity: { value: 1 }, uFogNear: { value: 7 }, uFogFar: { value: 55 },
      uPool: { value: shaftPool ? 1 : 0 },
      uRipples: { value: Array.from({ length: maxRipples }, () => new Vector4(0, 0, 0, 0)) },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() {
        vec4 world=modelMatrix*vec4(position,1.);
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vWorld;
      uniform vec3 uDark,uTeal,uAqua,uGold,uSun,uFog;
      uniform vec2 uLight;
      uniform vec4 uRipples[${maxRipples}];
      uniform float uTime,uRippleTime,uTier,uSunIntensity,uFogNear,uFogFar,uPool;
      ${noiseGlsl}

      float waveHeight(vec2 xy) {
        float coarse = fbm(vec3(xy*1.37+vec2(.14,-.12)*uTime,5.2));
        float fine = uTier > 1.5
          ? fbm(vec3(xy*4.2+vec2(-.27,.16)*uTime,7.4))
          : noise3(vec3(xy*3.3+vec2(-.20,.10)*uTime,7.4));
        return coarse*.63+fine*.27;
      }

      void main() {
        vec2 xz=vWorld.xz;
        vec2 slope=vec2(0.);
        float crests=0.;
        float rippled=0.;
        if(uTier>.5) {
          float height=waveHeight(xz);
          slope=vec2(waveHeight(xz+vec2(.055,0.)),waveHeight(xz+vec2(0.,.055)))-height;
          slope*=.67;
          for(int i=0;i<${maxRipples};i++) {
            vec4 source=uRipples[i];
            float elapsed=uRippleTime-source.z;
            vec2 delta=xz-source.xy;
            float distanceToDrip=length(delta);
            float wave=distanceToDrip-elapsed*1.28;
            float band=exp(-abs(wave)*4.5)*exp(-max(0.,elapsed)*.72)*source.w;
            band*=step(0.,elapsed)*smoothstep(-.91,-.58,wave);
            float radial=cos(wave*27.);
            slope+=delta/max(.04,distanceToDrip)*radial*band*.13;
            crests+=pow(max(0.,radial),3.)*band;
            rippled+=band;
          }
        }
        vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
        vec3 view=normalize(cameraPosition-vWorld);
        vec3 mirrored=reflect(-view,normal);
        float fresnel=pow(1.-clamp(dot(view,normal),0.,1.),3.2);
        vec3 color=mix(uDark*.51,uTeal*.73,fresnel);
        color=mix(color,uAqua*.39,pow(fresnel,4.)*.40);
        float edgeGlow=.74+.24*noise3(vec3(xz*.68,1.));
        color*=edgeGlow;
        float glint=pow(max(0.,dot(mirrored,uSun)),uTier>1.5?104.:58.)*uSunIntensity;
        vec2 delta=xz-uLight;
        vec2 stretch=mix(vec2(.65,1.0),vec2(1.28,1.48),uPool);
        float landing=dot(delta*stretch,delta*stretch);
        float glowCore=exp(-landing*1.17);
        float spread=exp(-landing*.30);
        float poolReflection=pow(max(0.,mirrored.y),4.)*.44;
        float breathing=.83+.17*noise3(vec3(xz*3.6+vec2(.43,-.18)*uTime,2.));
        float emissive=(glowCore*(.50+poolReflection)+spread*.15)*breathing*(.76+.24*uSunIntensity);
        color+=uGold*(emissive*mix(.79,.66,uPool)+glint*.50);

        if(uTier>.5) {
          // Soft silhouettes in the reflected sky, projected from the basin's rim.
          float travel=2.15/max(.12,mirrored.y);
          vec2 mirror=xz+mirrored.xz*travel;
          float edge=smoothstep(3.0,4.0,abs(mirror.y));
          float pillared=.51+.49*smoothstep(.20,.36,abs(fract((mirror.x-38.2)*.49)-.5));
          vec3 reflection=mix(uTeal*.66,uGold*.13,1.-edge*pillared);
          color=mix(color,reflection,fresnel*.33*(1.-uPool));
          color+=uAqua*crests*.19+uGold*rippled*spread*.072;
        }
        float distanceToEye=length(cameraPosition-vWorld);
        float haze=smoothstep(uFogNear,uFogFar,distanceToEye)*.55;
        gl_FragColor=vec4(mix(color,uFog*.28,haze),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}
