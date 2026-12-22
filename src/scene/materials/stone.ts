import { Color, ShaderMaterial, Vector3, type Texture } from 'three'
import type { Quality } from '../../lib/quality'
import { shaft } from '../layout'
import type { LightTextures } from '../lighting'
import { palette } from '../palette'
import type { StoneTextureSet } from './stoneTextures'

const vertexShader = /* glsl */`
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vBlockClass;
  #ifdef COLUMN_ORNAMENT
    varying vec3 vColumnLocal;
  #endif
  #ifdef USE_INSTANCING
    attribute float stoneClass;
  #endif
  void main() {
    vec4 point = vec4(position, 1.0);
    vec3 surfaceNormal = normal;
    vBlockClass = 0.0;
    #ifdef COLUMN_ORNAMENT
      vColumnLocal = position;
    #endif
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
  #ifdef COLUMN_ORNAMENT
    varying vec3 vColumnLocal;
    uniform sampler2D uOrnamentAtlas;
  #endif
  uniform highp sampler3D uAoVolume, uSunVolumeA, uSunVolumeB;
  uniform vec3 uSand, uMid, uUmber, uPlateau, uAmbient, uFog, uSun, uLightInvSize, uSunTint;
  uniform float uLightStep, uSunBlend;
  uniform vec2 uWell;
  uniform vec3 uNicheTarget, uReliefGold;
  uniform float uRelief, uPanelSide, uNicheLight;
  uniform float uAmbientStrength, uSunIntensity, uFogNear, uFogFar, uProgress;
  float blockHash(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  vec2 bakedLight(vec3 p, vec3 normal) {
    vec3 coord = (p+normal*uLightStep*.92-vec3(-8.,-32.,-12.))*uLightInvSize;
    if (any(lessThan(coord,vec3(0.))) || any(greaterThan(coord,vec3(1.)))) return vec2(1.);
    float ao = texture(uAoVolume,coord).r;
    float direct = mix(texture(uSunVolumeA,coord).r,texture(uSunVolumeB,coord).r,uSunBlend);
    return vec2(ao,direct);
  }

  void main() {
    vec3 p = vWorld;
    vec3 normal = normalize(vNormal);
    vec2 lighting = bakedLight(p,normal);
    float ao = lighting.x;
    float visibility = lighting.y;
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
      groundColor *= .54+.06*ao + .16*max(0.0,dot(normal,uSun))*uSunIntensity*visibility;
      groundColor = mix(groundColor,fogColor,fog*.91);
      groundColor = mix(groundColor,uPlateau*.94,smoothstep(57.,155.,distanceToEye));
      gl_FragColor = vec4(groundColor,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }
    vec2 dimensions = (vBlockClass < .5 ? vec2(.90,.45) : vBlockClass < 1.5 ? vec2(1.25,.60) : vec2(1.65,.65))*1.45;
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
    float detail = 1.0-smoothstep(16.0,26.0,distanceToEye);
    vec4 relief = vec4(.5,.5,.5,.94);
    if (detail > 0.0) relief = mix(relief,texture2DGradEXT(uReliefMap,microUV,dx,dy),detail);
    float dry = 1.0-smoothstep(.52,.71,uProgress);
    // Height variation gently softens dressed stone joints and drives a subtle chamfer normal.
    vec2 edge = min(cell,1.0-cell)*dimensions + vec2(.014,.010)*(relief.b-.5);
    float jointDistance = min(edge.x,edge.y);
    float aa = min(.02,fwidth(jointDistance)*.55);
    float joint = smoothstep(.0015,.0075+aa,jointDistance);
    float chamfer = smoothstep(.002,.010,jointDistance)*(1.0-smoothstep(.014,.032+aa,jointDistance));
    vec2 edgeNormal = edge.x < edge.y ? vec2(sign(cell.x-.5),0.) : vec2(0.,sign(cell.y-.5));
    vec2 bump = (relief.rg*2.0-1.0)*mix(.44, .78, dry)*(STONE_DETAIL == 2 ? .95 : STONE_DETAIL == 1 ? .84 : .72)
      + edgeNormal*chamfer*(1.0-uRelief)*.42;
    #ifdef COLUMN_ORNAMENT
      // Three courses of carved medallions wrap the circular shaft between
      // its square plinth and capital, using the same atlas as the wall reliefs.
      float shaftY = vColumnLocal.y+.5;
      float turn = atan(vColumnLocal.z,vColumnLocal.x)/6.2831853+.5;
      vec2 panel = vec2(turn*4.,shaftY*3.);
      float motif = mod(floor(panel.x)+floor(panel.y)*3.,8.);
      vec2 atlasTile = vec2(mod(motif,4.),floor(motif/4.));
      vec4 columnRelief = texture2D(uOrnamentAtlas,(atlasTile+fract(panel)*.94+.03)/vec2(4.,2.));
      float carvedBand = smoothstep(.075,.17,shaftY)*(1.-smoothstep(.83,.925,shaftY));
      tangent = normalize(vec3(-vColumnLocal.z,0.,vColumnLocal.x));
      bitangent = vec3(0.,1.,0.);
      bump = bump*.50+(columnRelief.rg*2.-1.)*1.18*carvedBand;
    #endif
    normal = normalize(normal + tangent*bump.x + bitangent*bump.y);
    float sun = max(0.0,dot(normal,uSun));
    vec3 stone = mix(mix(uSand,uMid,.46+.12*macro),albedo.rgb,.58+.42*dry)*(.77+macro*.36+tint*.16);
    float cavity = mix(mix(.78,.68,dry),1.0,relief.a);
    float mortar = mix(.82,1.0,mix(joint,1.0,uRelief));
    #ifdef COLUMN_ORNAMENT
      mortar = mix(mortar,1.,carvedBand*.91);
      stone *= mix(1.,(.48+1.07*columnRelief.b)*(.53+.47*columnRelief.a),carvedBand);
    #endif
    float lip = 1.0+chamfer*(.12+.14*edgeNormal.y)*(1.0-uRelief);
    float depth = smoothstep(0.,22.,-p.y);
    float bottomWeather = (1.0-smoothstep(-19.,-2.,p.y))*(.16+.25*mottling);
    stone = mix(stone, uUmber*(1.0 + .24*mottling), depth*mix(.70,.28,dry)+bottomWeather*.16);
    // Pale minerals stay legible through the dry descent; damp lower masonry keeps its umber cast.
    stone *= cavity*mortar*lip*mix(1.0,1.90+albedo.g*.50,depth*dry);
    stone = mix(stone,uPlateau*(.88+.12*macro),ground);
    float inside = (1.0-smoothstep(10.01,10.25,abs(p.z))) * smoothstep(-.06,.08,p.x) * (1.0-smoothstep(65.58,66.5,p.x));
    float hemisphere = .40 + .60*(normal.y*.5+.5);
    vec3 warmBounce = vec3(.18,.079,.031) * uSunTint * (.25+.75*visibility) * (.32+.68*up) * (1.0-.50*depth);
    vec3 coolSky = vec3(.05,.105,.125)*ao*uAmbientStrength;
    float contact = .52+.48*ao;
    float occlusion = .16+.58*ao;
    vec3 lit = stone * ((uAmbient * hemisphere*uAmbientStrength*occlusion + warmBounce + coolSky)*contact
      + uSunTint*sun*uSunIntensity*visibility*.51);
    #ifdef COLUMN_ORNAMENT
      float carvedRake = max(0.,dot(normal,normalize(vec3(-.64,.55,.52))));
      lit += stone*(.14+.75*carvedRake)*columnRelief.b*carvedBand*dry;
    #endif
    float deepWall = smoothstep(51.,62.,p.x) * inside * (1.0-up);
    float doorway = smoothstep(5.7,6.05,p.x) * (1.0-smoothstep(7.,7.2,p.x));
    lit *= (1.0-deepWall*.82*(1.0-bore)) * (1.0-doorway*(1.0-up)*.44);
    float entrance = inside * (1.0-smoothstep(.012,.176,uProgress));
    float recess = (1.0-smoothstep(-1.7,-.04,p.y)) * smoothstep(-.02,1.4,p.x);
    lit *= 1.0-entrance*(.30+.35*recess)*(1.0-.55*visibility);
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
      vec3 wellBounce = mix(vec3(.07,.16,.175),vec3(.60,.39,.20),wellHeight);
      lit += stone * wellBounce * bore * (.62+rimBounce*1.05) * (.50+.50*arc);
      float relief = (.075+.27*up)*arc*(.82+.25*mottling)*bore;
      vec3 rakingLight = mix(vec3(.14,.25,.25),mix(uMid,uSand,up*.62),.27+.64*rise);
      lit += rakingLight * relief * (1.0+wellHeight*.7);
    }
    float darkZone = smoothstep(.56, .66, uProgress) * (1.0 - smoothstep(.88, .96, uProgress));
    if (darkZone > .001 && uRelief < .5) {
      vec3 viewDir = normalize(cameraPosition - p);
      float rim = pow(1.0 - max(0.0, dot(normal, viewDir)), 2.6);
      float topEdge = .35 + .65 * up;
      vec3 rimColor = mix(vec3(.24, .58, .56), vec3(.78, .66, .38), clamp(bore * .4 + up * .4, 0.0, 1.0));
      lit += rimColor * rim * topEdge * darkZone * (.16 + .20 * bore) * (.65 + .35 * ao);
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
      vec3 carving = stone*(.20+.78*rake + .13*up);
      carving += uReliefGold*uNicheLight*(.018+.62*bevel)*(.18+.82*rake);
      lit = carving*mix(.60,1.0,uNicheLight);
    }
    lit = mix(lit, stone*(.60 + .16*sun*uSunIntensity), ground);
    // Split the warm incident light from the muted cool occluded masonry.
    float shadowGrade = smoothstep(.14,.83,(1.-visibility)*.77+(1.-ao)*.36)*(.28+.72*dry);
    lit = mix(lit*vec3(1.04,.99,.94),lit*vec3(.44,1.03,1.35),shadowGrade*.84);
    lit = mix(lit, fogColor, fog*.91);
    float haze = smoothstep(10.,44.,distanceToEye) * smoothstep(.16,.36,uProgress) * inside * (1.0-.84*bore);
    lit = mix(lit, fogColor, haze*.74);
    lit = mix(lit, uPlateau*.94, ground*smoothstep(57.,155.,distanceToEye));
    gl_FragColor = vec4(lit,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createStoneMaterial(quality: Quality, textures: StoneTextureSet, lighting: LightTextures) {
  return new ShaderMaterial({
    defines: { STONE_DETAIL: quality === 'high' ? 2 : 1 },
    uniforms: {
      uSand: { value: new Color(palette.sand300) }, uMid: { value: new Color(palette.sand500) },
      uUmber: { value: new Color(palette.umber800) },
      uAlbedo: { value: textures.albedo }, uReliefMap: { value: textures.relief }, uMacro: { value: textures.macro },
      uAoVolume: { value: lighting.ao }, uSunVolumeA: { value: lighting.sun[1] }, uSunVolumeB: { value: lighting.sun[2] },
      uLightInvSize: { value: lighting.invSize }, uLightStep: { value: lighting.step }, uSunBlend: { value: .2 },
      uPlateau: { value: new Color(palette.sand100) }, uAmbient: { value: new Color() },
      uFog: { value: new Color() }, uSun: { value: new Vector3() }, uSunTint: { value: new Color(1, 1, 1) },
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

export function createCarvedColumnMaterial(stone: ShaderMaterial, atlas: Texture) {
  return new ShaderMaterial({
    vertexShader: stone.vertexShader, fragmentShader: stone.fragmentShader,
    defines: { ...stone.defines, COLUMN_ORNAMENT: 1 },
    uniforms: { ...stone.uniforms, uOrnamentAtlas: { value: atlas } },
  })
}
