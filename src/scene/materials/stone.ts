import { Color, ShaderMaterial, Vector3 } from 'three'
import { pavilions, pavilionScale, shaft } from '../layout'
import { palette } from '../palette'

export const noiseGlsl = /* glsl */`
  float hash3(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(
      mix(mix(hash3(i), hash3(i+vec3(1,0,0)),f.x), mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x), f.y),
      mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x), mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x), f.y), f.z
    );
  }
  float fbm(vec3 p) {
    return noise3(p)*.57 + noise3(p*2.03+6.4)*.28 + noise3(p*4.06-3.8)*.15;
  }
`

const vertexShader = /* glsl */`
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec4 point = vec4(position, 1.0);
    vec3 surfaceNormal = normal;
    #ifdef USE_INSTANCING
      point = instanceMatrix * point;
      mat3 matrix = mat3(instanceMatrix);
      surfaceNormal /= vec3(dot(matrix[0],matrix[0]), dot(matrix[1],matrix[1]), dot(matrix[2],matrix[2]));
      surfaceNormal = matrix * surfaceNormal;
    #endif
    vec4 world = modelMatrix * point;
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * surfaceNormal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */`
  varying vec3 vWorld;
  varying vec3 vNormal;
  uniform vec3 uSand, uMid, uShade, uUmber, uPlateau, uAmbient, uFog, uSun, uEntryBeam, uBayBeam;
  uniform vec3 uRoofs[4];
  uniform vec2 uWell;
  uniform vec3 uNicheTarget, uReliefGold;
  uniform float uRelief, uPanelSide, uNicheLight;
  uniform float uAmbientStrength, uSunIntensity, uFogNear, uFogFar, uProgress;
  ${noiseGlsl}

  float roofShadow(vec3 p, float y, float from, float to) {
    float t = (y-p.y)/max(.09,uSun.y);
    vec2 hit = p.xz+uSun.xz*t;
    float mask = smoothstep(from-.22, from+.15, hit.x) * (1.0-smoothstep(to-.15,to+.22,hit.x));
    float atSides = smoothstep(1.86,2.18,abs(hit.y));
    float atEnds = 1.0-smoothstep(.57,.88,min(abs(hit.x-from-.5),abs(hit.x-to+.5)));
    mask *= (1.0-smoothstep(3.7,4.45,abs(hit.y))) * max(atSides,atEnds);
    return mask*smoothstep(.03,.27,t);
  }

  float beamPool(vec3 p, vec3 base, float radius) {
    vec3 offset = p-base;
    float height = dot(offset,uSun);
    float radial = length(offset-height*uSun);
    return (1.0-smoothstep(radius*.42,radius,radial)) * (1.0-smoothstep(2.0,7.0,abs(height)));
  }

  void main() {
    vec3 p = vWorld;
    vec3 normal = normalize(vNormal);
    float up = max(0.0, normal.y);
    vec2 wall = abs(normal.z) > abs(normal.x) ? p.xy : p.zy;
    vec2 course = abs(normal.y)>.65 ? vec2(p.z,p.x) : wall;
    vec2 wellOffset = vec2(p.x-uWell.x,p.z);
    float bore = step(56.0,p.x) * (1.0-smoothstep(uWell.y+.04,uWell.y+.45,length(wellOffset)));
    if (bore>.5 && abs(normal.y)<.65) course = vec2(atan(wellOffset.y,wellOffset.x)*uWell.y,p.y);
    float row = floor(course.y/.30);
    vec2 br = vec2(course.x + mod(row,2.0)*.30,course.y);
    vec2 block = floor(br/vec2(.60,.30));
    vec2 edge = vec2(.30,.15)-abs(mod(br,vec2(.60,.30))-vec2(.30,.15));
    float jointDistance = min(edge.x,edge.y);
    float joint = smoothstep(.0075,.0125+min(.023,fwidth(jointDistance)*.65),jointDistance);
    float mottling = fbm(p*1.8);
    float grain = fbm(p*9.0)-.5;
    float tint = 1.0 + (hash3(vec3(block, floor(dot(p, abs(normal))*.8)))-.5)*.12;
    vec3 stone = mix(mix(uSand,uMid,smoothstep(.21,.74,mottling)),uShade,smoothstep(.59,.93,mottling)*.27);
    stone *= (1.0 + grain*.15)*mix(tint,1.0,uRelief*.8)*mix(.74,1.0,mix(joint,1.0,uRelief*.97));
    float ground = smoothstep(-.18,-.008,p.y) * up *
      clamp(1.0-smoothstep(-.025,.025,p.x)+smoothstep(9.94,10.05,abs(p.z))+smoothstep(63.,66.,p.x),0.0,1.0);
    vec3 dustedGround = uPlateau * (.82 + .20*fbm(p*.41)+ .115*grain);
    stone = mix(stone,dustedGround,ground);
    float depth = smoothstep(0.,22.,-p.y);
    float bottomWeather = (1.0-smoothstep(-19.,-2.,p.y))*(.16+.25*mottling);
    stone = mix(stone, uUmber*(1.0 + .24*mottling), depth*.70+bottomWeather*.16);
    float open = smoothstep(-20.,.5,p.y);
    float sun = max(0.0,dot(normal,uSun));
    float roof = 0.0;
    for (int i=0;i<4;i++) roof=max(roof,roofShadow(p,uRoofs[i].x,uRoofs[i].y,uRoofs[i].z));
    float inside = (1.0-smoothstep(10.01,10.25,abs(p.z))) * smoothstep(-.06,.08,p.x) * (1.0-smoothstep(65.58,66.5,p.x));
    float beam = max(beamPool(p,uEntryBeam,2.8),beamPool(p,uBayBeam,2.25)*.76);
    vec2 exitPoint = p.xz + uSun.xz * (max(0.0,-p.y)/max(.10,uSun.y));
    float exposed = (1.0-smoothstep(9.35,10.04,abs(exitPoint.y))) * smoothstep(-.25,.35,exitPoint.x);
    float exposure = mix(1., (.15+.38*exposed*open)*(1.0-.82*roof)+beam*.58,inside);
    float hemisphere = .40 + .60*(normal.y*.5+.5);
    vec3 warmBounce = vec3(.17,.073,.027) * (.18+.82*up) * (1.0-.44*depth);
    float contact = mix(.76,1.0,1.0-smoothstep(1.5,3.6,abs(p.z)));
    float occlusion = mix(.68,.255,inside) * (1.0-.31*roof);
    vec3 lit = stone * ((uAmbient * hemisphere*uAmbientStrength*occlusion + warmBounce)*contact
      + sun*uSunIntensity*exposure*.51);
    float deepWall = smoothstep(51.,62.,p.x) * inside * (1.0-up);
    float doorway = smoothstep(5.7,6.05,p.x) * (1.0-smoothstep(7.,7.2,p.x));
    lit *= (1.0-deepWall*.82*(1.0-bore)) * (1.0-doorway*(1.0-up)*.44);
    float basinBounce = smoothstep(42.,50.,p.x) * (1.0-smoothstep(56.,63.,p.x));
    basinBounce *= smoothstep(.54,.68,uProgress) * inside;
    lit += stone * uAmbient * basinBounce * (.19+.49*up);
    float wellHeight = smoothstep(-29.,0.,p.y);
    float rimBounce = pow(wellHeight,2.0) * (.25+.75*up);
    vec3 wellBounce = mix(vec3(.015,.034,.038),vec3(.52,.32,.142),wellHeight);
    lit += stone * wellBounce * bore * (.55+rimBounce*.93);
    float arc = .24+.76*smoothstep(-.35,.95,dot(wellOffset/max(.03,length(wellOffset)),vec2(.88,-.48)));
    float relief = (.045+.107*up)*arc*(.68+.42*mottling)*bore;
    lit += mix(uMid,uSand,up*.58)*relief * (1.0-smoothstep(.91,1.,uProgress)*.36);
    vec3 panelDelta = p-uNicheTarget;
    float reveal = smoothstep(.365,.415,uProgress)*(1.0-smoothstep(.635,.686,uProgress));
    float surround = exp(-dot(panelDelta.xy*vec2(1.05,.76), panelDelta.xy*vec2(1.05,.76))*1.88);
    float highlight = surround * (1.0-smoothstep(.30,.78,abs(panelDelta.z))) * reveal;
    lit += highlight * uReliefGold * (.045+.065*up) * (1.0-uRelief);
    if(uRelief>.5) {
      float rake = max(0.,dot(normal,normalize(vec3(-.74,.51,-uPanelSide*.48))));
      float bevel = 1.0-smoothstep(.54,.97,abs(normal.z));
      vec3 carving = stone*(.53+.59*rake + .16*up);
      carving += uReliefGold*uNicheLight*(.080+.35*bevel)*(.33+.67*rake);
      lit = carving*mix(.60,1.0,uNicheLight);
    }
    lit = mix(lit, stone*(.60 + .16*sun*uSunIntensity), ground);
    float distanceToEye = length(cameraPosition-p);
    float fog = smoothstep(uFogNear,uFogFar,distanceToEye);
    vec3 fogColor = mix(uFog*.43, vec3(.012,.049,.058), smoothstep(.23,.40,uProgress)*.73);
    lit = mix(lit, fogColor, fog*.91);
    float haze = smoothstep(13.,49.,distanceToEye) * smoothstep(.16,.36,uProgress) * inside * (1.0-.84*bore);
    lit = mix(lit, fogColor, haze*.74);
    lit = mix(lit, uPlateau*.94, ground*smoothstep(57.,155.,distanceToEye));
    gl_FragColor = vec4(lit,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createStoneMaterial(entry: readonly [number, number, number], bay: readonly [number, number, number]) {
  return new ShaderMaterial({
    uniforms: {
      uSand: { value: new Color(palette.sand300) }, uMid: { value: new Color(palette.sand500) },
      uShade: { value: new Color(palette.sand700) }, uUmber: { value: new Color(palette.umber800) },
      uPlateau: { value: new Color(palette.sand100) }, uAmbient: { value: new Color() },
      uFog: { value: new Color() }, uSun: { value: new Vector3() },
      uEntryBeam: { value: new Vector3(...entry) }, uBayBeam: { value: new Vector3(...bay) },
      uRoofs: { value: pavilions.map(({ start, end, y }) => new Vector3(y + pavilionScale.storey, start, end)) },
      uWell: { value: [shaft.x, shaft.radius] },
      uNicheTarget: { value: new Vector3() }, uReliefGold: { value: new Color(palette.gold300) },
      uRelief: { value: 0 }, uPanelSide: { value: 0 }, uNicheLight: { value: 0 },
      uAmbientStrength: { value: 0 }, uSunIntensity: { value: 0 },
      uFogNear: { value: 40 }, uFogFar: { value: 160 }, uProgress: { value: 0 },
    },
    vertexShader,
    fragmentShader,
  })
}
