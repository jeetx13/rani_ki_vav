import { Color, ShaderMaterial, Vector3 } from 'three'
import type { Quality } from '../../lib/quality'
import { pavilions, pavilionScale, shaft } from '../layout'
import { palette } from '../palette'
import type { StoneTextureSet } from './stoneTextures'

const vertexShader = /* glsl */`
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vBlockClass;
  #ifdef USE_INSTANCING
    attribute float stoneClass;
  #endif
  void main() {
    vec4 point = vec4(position, 1.0);
    vec3 surfaceNormal = normal;
    vBlockClass = 0.0;
    #ifdef USE_INSTANCING
      vBlockClass = stoneClass;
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
  varying float vBlockClass;
  uniform sampler2D uAlbedo, uReliefMap, uMacro;
  uniform vec3 uSand, uMid, uUmber, uPlateau, uAmbient, uFog, uSun, uEntryBeam, uBayBeam;
  uniform vec3 uRoofs[4];
  uniform vec2 uWell;
  uniform vec3 uNicheTarget, uReliefGold;
  uniform float uRelief, uPanelSide, uNicheLight;
  uniform float uAmbientStrength, uSunIntensity, uFogNear, uFogFar, uProgress;
  float blockHash(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float roofShadow(vec3 p, vec3 roof, vec2 slope, float reciprocalSunY) {
    float y = roof.x, from = roof.y, to = roof.z;
    if (p.y >= y) return 0.0;
    float t = (y-p.y)*reciprocalSunY;
    vec2 hit = p.xz+slope*(y-p.y);
    if (hit.x < from-.22 || hit.x > to+.22 || abs(hit.y) > 4.45) return 0.0;
    float mask = smoothstep(from-.22, from+.15, hit.x) * (1.0-smoothstep(to-.15,to+.22,hit.x));
    float atSides = smoothstep(1.86,2.18,abs(hit.y));
    float atEnds = 1.0-smoothstep(.57,.88,min(abs(hit.x-from-.5),abs(hit.x-to+.5)));
    mask *= (1.0-smoothstep(3.7,4.45,abs(hit.y))) * max(atSides,atEnds);
    return mask*smoothstep(.03,.27,t);
  }

  float beamPool(vec3 p, vec3 base, float radius) {
    vec3 offset = p-base;
    if (abs(offset.x) > 10.0 || abs(offset.z) > 10.0) return 0.0;
    float height = dot(offset,uSun);
    if (abs(height) >= 7.0) return 0.0;
    float radial = length(offset-height*uSun);
    return (1.0-smoothstep(radius*.42,radius,radial)) * (1.0-smoothstep(2.0,7.0,abs(height)));
  }

  void main() {
    vec3 p = vWorld;
    vec3 normal = normalize(vNormal);
    float up = max(0.0, normal.y);
    float ground = smoothstep(-.18,-.008,p.y) * up *
      clamp(1.0-smoothstep(-.025,.025,p.x)+smoothstep(9.94,10.05,abs(p.z))+smoothstep(63.,66.,p.x),0.0,1.0);
    float distanceToEye = length(cameraPosition-p);
    float fog = smoothstep(uFogNear,uFogFar,distanceToEye);
    vec3 fogColor = mix(uFog*.43, vec3(.012,.051,.061), smoothstep(.20,.40,uProgress)*.77);

    // Dominant-axis box projection uses one UV and one sample per map.
    vec3 axes = abs(normal);
    bool horizontal = axes.y >= max(axes.x,axes.z);
    bool alongX = axes.z >= axes.x;
    vec2 course = horizontal ? p.zx : alongX ? p.xy : p.zy;
    vec3 tangent = horizontal ? vec3(0.,0.,1.) : alongX ? vec3(1.,0.,0.) : vec3(0.,0.,1.);
    vec3 bitangent = horizontal ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
    vec2 wellOffset = vec2(p.x-uWell.x,p.z);
    float bore = p.x >= 56.0 ? 1.0-smoothstep(uWell.y+.04,uWell.y+.45,length(wellOffset)) : 0.0;
    // Cylindrical courses follow the shaft wall continuously around its circumference.
    if (bore > .5 && !horizontal) {
      course = vec2(atan(wellOffset.y,wellOffset.x)*uWell.y,p.y);
      tangent = normalize(vec3(-wellOffset.y,0.,wellOffset.x));
    }
    vec2 uv = course / 2.7;
    uv += horizontal ? vec2(.17,.51) : bore > .5 ? vec2(.28,.77) : alongX ? vec2(.63,.09) : vec2(.28,.77);
    vec2 macroUV = vec2(dot(uv,vec2(.135,.073)),dot(uv,vec2(-.073,.135)))+vec2(.37,.71);
    float macro = texture2D(uMacro,macroUV).r;
    if (ground > .999) {
      vec3 groundColor = uPlateau * (.88+.12*macro);
      groundColor *= .60 + .16*max(0.0,dot(normal,uSun))*uSunIntensity;
      groundColor = mix(groundColor,fogColor,fog*.91);
      groundColor = mix(groundColor,uPlateau*.94,smoothstep(57.,155.,distanceToEye));
      gl_FragColor = vec4(groundColor,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }
    vec2 dimensions = vBlockClass < .5 ? vec2(.60,.30) : vBlockClass < 1.5 ? vec2(.90,.45) : vec2(1.20,.45);
    float row = floor(course.y/dimensions.y);
    vec2 br = vec2(course.x + mod(row,2.0)*dimensions.x*.5,course.y);
    vec2 grid = br/dimensions;
    vec2 block = floor(grid);
    vec2 cell = fract(grid);
    float face = horizontal ? floor(p.y*.8)+17.0 : bore > .5 ? 71.0 : alongX ? floor(p.z*.8)+29.0 : floor(p.x*.8)+53.0;
    float tint = blockHash(vec3(block,face));
    vec2 microUV = uv + fract(tint*vec2(19.73,47.17))*(1.0-uRelief);
    // Projected derivatives stay continuous across randomized blocks to retain sensible mip levels.
    vec2 dx = dFdx(uv)*.85, dy = dFdy(uv)*.85;
    vec4 albedo = texture2DGradEXT(uAlbedo,microUV,dx,dy);
    float mottling = macro*.64+albedo.a*.36;
    // At distance the mipmapped micro-relief converges to a smooth surface.
    // Fade it before skipping the packed fetch to avoid a visible LOD boundary.
    float detail = 1.0-smoothstep(20.0,32.0,distanceToEye);
    vec4 relief = vec4(.5,.5,.5,.94);
    if (detail > 0.0) relief = mix(relief,texture2DGradEXT(uReliefMap,microUV,dx,dy),detail);
    float dry = 1.0-smoothstep(.52,.71,uProgress);
    // Height variation erodes the joint's edges and drives the chamfer normal.
    vec2 edge = min(cell,1.0-cell)*dimensions + vec2(.024,.018)*(relief.b-.5);
    float jointDistance = min(edge.x,edge.y);
    float aa = min(.025,fwidth(jointDistance)*.55);
    float joint = smoothstep(.004,.015+aa,jointDistance);
    float chamfer = smoothstep(.005,.017,jointDistance)*(1.0-smoothstep(.022,.046+aa,jointDistance));
    vec2 edgeNormal = edge.x < edge.y ? vec2(sign(cell.x-.5),0.) : vec2(0.,sign(cell.y-.5));
    vec2 bump = (relief.rg*2.0-1.0)*mix(.58,1.0,dry)*(STONE_DETAIL == 2 ? 1.04 : STONE_DETAIL == 1 ? .91 : .79)
      + edgeNormal*chamfer*(1.0-uRelief)*.60;
    normal = normalize(normal + tangent*bump.x + bitangent*bump.y);
    float sun = max(0.0,dot(normal,uSun));
    vec3 stone = mix(mix(uSand,uMid,.46+.12*macro),albedo.rgb,.58+.42*dry)*(.77+macro*.36+tint*.16);
    float cavity = mix(mix(.48,.18,dry),1.0,relief.a);
    float mortar = mix(.30,1.0,mix(joint,1.0,uRelief));
    float lip = 1.0+chamfer*(.12+.14*edgeNormal.y)*(1.0-uRelief);
    float depth = smoothstep(0.,22.,-p.y);
    float bottomWeather = (1.0-smoothstep(-19.,-2.,p.y))*(.16+.25*mottling);
    stone = mix(stone, uUmber*(1.0 + .24*mottling), depth*mix(.70,.28,dry)+bottomWeather*.16);
    // Pale minerals stay legible through the dry descent; damp lower masonry keeps its umber cast.
    stone *= cavity*mortar*lip*mix(1.0,1.90+albedo.g*.50,depth*dry);
    stone = mix(stone,uPlateau*(.88+.12*macro),ground);
    float open = smoothstep(-20.,.5,p.y);
    float inside = (1.0-smoothstep(10.01,10.25,abs(p.z))) * smoothstep(-.06,.08,p.x) * (1.0-smoothstep(65.58,66.5,p.x));
    float roof = 0.0;
    if (p.x < 43. && inside > .001) {
      float reciprocalSunY = 1.0/max(.09,uSun.y);
      vec2 slope = uSun.xz*reciprocalSunY;
      roof = max(max(roofShadow(p,uRoofs[0],slope,reciprocalSunY),roofShadow(p,uRoofs[1],slope,reciprocalSunY)),
        max(roofShadow(p,uRoofs[2],slope,reciprocalSunY),roofShadow(p,uRoofs[3],slope,reciprocalSunY)));
    }
    float beam = max(beamPool(p,uEntryBeam,2.8),beamPool(p,uBayBeam,2.25)*.76);
    vec2 exitPoint = p.xz + uSun.xz * (max(0.0,-p.y)/max(.10,uSun.y));
    float exposed = (1.0-smoothstep(9.35,10.04,abs(exitPoint.y))) * smoothstep(-.25,.35,exitPoint.x);
    float exposure = mix(1., (.15+.38*exposed*open)*(1.0-.82*roof)+beam*.58,inside);
    float hemisphere = .40 + .60*(normal.y*.5+.5);
    vec3 warmBounce = vec3(.18,.079,.031) * (.18+.82*up) * (1.0-.50*depth);
    float contact = mix(.76,1.0,1.0-smoothstep(1.5,3.6,abs(p.z)));
    float occlusion = mix(.68,.255,inside) * (1.0-.48*roof);
    vec3 lit = stone * ((uAmbient * hemisphere*uAmbientStrength*occlusion + warmBounce)*contact
      + sun*uSunIntensity*exposure*.51);
    float deepWall = smoothstep(51.,62.,p.x) * inside * (1.0-up);
    float doorway = smoothstep(5.7,6.05,p.x) * (1.0-smoothstep(7.,7.2,p.x));
    lit *= (1.0-deepWall*.82*(1.0-bore)) * (1.0-doorway*(1.0-up)*.44);
    float entrance = inside * (1.0-smoothstep(.012,.176,uProgress));
    float recess = (1.0-smoothstep(-1.7,-.04,p.y)) * smoothstep(-.02,1.4,p.x);
    lit *= 1.0-entrance*(.37+.46*recess)*(1.0-.48*beam);
    lit += stone*warmBounce*entrance*.7*(1.0-smoothstep(0.0,.28,abs(p.x)))*up;
    if (uProgress > .54 && p.x > 42. && p.x < 63.) {
      float basinBounce = smoothstep(42.,50.,p.x) * (1.0-smoothstep(56.,63.,p.x));
      basinBounce *= smoothstep(.54,.68,uProgress) * inside;
      lit += stone * uAmbient * basinBounce * (.18+.38*up);
    }
    if (bore > .001) {
      float wellHeight = smoothstep(-29.,0.,p.y);
      float rimBounce = wellHeight*wellHeight * (.25+.75*up);
      float towardRake = dot(wellOffset/max(.03,length(wellOffset)),vec2(.72,-.69));
      float arc = .18+.82*smoothstep(-.66,.82,towardRake);
      float rise = smoothstep(.895,.987,uProgress);
      vec3 wellBounce = mix(vec3(.028,.072,.081),vec3(.57,.35,.17),wellHeight);
      lit += stone * wellBounce * bore * (.48+rimBounce*.99) * (.50+.50*arc);
      float relief = (.045+.23*up)*arc*(.82+.25*mottling)*bore;
      vec3 rakingLight = mix(vec3(.09,.16,.165),mix(uMid,uSand,up*.62),.27+.64*rise);
      lit += rakingLight * relief * (1.0+wellHeight*.7);
    }
    float reveal = smoothstep(.365,.415,uProgress)*(1.0-smoothstep(.635,.686,uProgress));
    if (reveal > .001 && uRelief < .5) {
      vec3 panelDelta = p-uNicheTarget;
      float surround = exp(-dot(panelDelta.xy*vec2(1.05,.76), panelDelta.xy*vec2(1.05,.76))*1.88);
      float highlight = surround * (1.0-smoothstep(.30,.78,abs(panelDelta.z))) * reveal;
      lit += highlight * uReliefGold * (.045+.065*up);
    }
    if(uRelief>.5) {
      float rake = max(0.,dot(normal,normalize(vec3(-.74,.51,-uPanelSide*.48))));
      float bevel = 1.0-smoothstep(.54,.97,abs(normal.z));
      vec3 carving = stone*(.28+.66*rake + .15*up);
      carving += uReliefGold*uNicheLight*(.025+.43*bevel)*(.27+.73*rake);
      lit = carving*mix(.60,1.0,uNicheLight);
    }
    lit = mix(lit, stone*(.60 + .16*sun*uSunIntensity), ground);
    lit = mix(lit, fogColor, fog*.91);
    float haze = smoothstep(10.,44.,distanceToEye) * smoothstep(.16,.36,uProgress) * inside * (1.0-.84*bore);
    lit = mix(lit, fogColor, haze*.74);
    lit = mix(lit, uPlateau*.94, ground*smoothstep(57.,155.,distanceToEye));
    gl_FragColor = vec4(lit,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createStoneMaterial(entry: readonly [number, number, number], bay: readonly [number, number, number],
  quality: Quality, textures: StoneTextureSet) {
  return new ShaderMaterial({
    defines: { STONE_DETAIL: quality === 'high' ? 2 : quality === 'medium' ? 1 : 0 },
    uniforms: {
      uSand: { value: new Color(palette.sand300) }, uMid: { value: new Color(palette.sand500) },
      uUmber: { value: new Color(palette.umber800) },
      uAlbedo: { value: textures.albedo }, uReliefMap: { value: textures.relief }, uMacro: { value: textures.macro },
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
