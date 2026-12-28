/** GLSL for the shared architecture material. Samples per fragment:
 * opaque 1 array + 1 site + 1 noise on LOW, two more noise reads with detail
 * (windows read noise once); wet ground, ponds and glass then read the site map
 * once more for what they mirror. Overlays 1 atlas + 1 noise + 1 site. */
/** What a paint slot is made of; see SLOTS in arch-material.ts. */
import { DEBUG, PUDDLE, SURFACE_PARS } from './surface-shader';
import { FURNITURE } from './world-windows';
export const KIND = {
  wall: 0,
  window: 1,
  slates: 2,
  asphalt: 3,
  slabs: 4,
  ash: 5,
  setts: 6,
  water: 7,
} as const;
export const VERTEX_PARS = `
attribute vec4 paint; attribute vec4 face;
varying vec3 vWorld; varying vec3 vWorldNormal; varying vec4 vFace; varying vec3 vTint;
flat varying float vSlot; flat varying float vSeed;
`;
export const VERTEX_MAIN = `#include <project_vertex>
  vWorld=(modelMatrix*vec4(transformed,1.)).xyz; vWorldNormal=mat3(modelMatrix)*normal;
  vFace=face; vTint=pow(paint.rgb/255.,vec3(2.2));
  int code=int(paint.a+.5); vSlot=float(code&31); vSeed=float(code>>5);
  `;
/** What lies behind a pane. vFace.z: 0 = a closed building, given an
 * interior-mapped room on a world-aligned 4.2 x 3.5 m grid; 1 = the inner face
 * of a window in a room players enter, lit from outside; 2 = its outer face,
 * too filthy to see through, so it never shows a room that is not there. */
const GLAZING = `
void glazing(vec2 w,vec3 tu,vec3 wn,float glass,float pic,vec4 ns,inout vec3 base,inout float rough){
  float broken=1.-smoothstep(.1,.24,pic), day=dot(ambientCube(vec3(0.,1.,0.)),vec3(.333));
  if(vFace.z>1.5){base=mix(base,vec3(.15,.155,.15)*(.6+.8*ns.r),glass*.9);rough=mix(rough,.55,glass);return;}
  if(vFace.z>.5){
    archGlow=uAmbient[2]*vec3(.9,.99,1.)*glass*mix(.34+.4*ns.r+.5*pic,.8,broken);
    rough=.8;base*=1.-glass;return;
  }
  if(uInterior<.5)return;
  vec2 size=vec2(4.2,3.5), g=w/size, id=floor(g), p=(g-id-.5)*size, half2=size*.5;
  float s1=hash1(id+floor(dot(wn,vWorld)*.5)), s2=fract(s1*57.31), s3=fract(s1*193.7), deep=3.+3.5*s2;
  vec3 v=normalize(vWorld-cameraPosition), rd=vec3(dot(v,tu),v.y,max(-dot(v,wn),.03));
  vec2 side=(sign(rd.xy)*half2-p)/(sign(rd.xy)*max(abs(rd.xy),vec2(1e-4)));
  float back=deep/rd.z, t=min(back,min(side.x,side.y)); vec3 hit=vec3(p,0.)+rd*t;
  vec3 wall=mix(vec3(.33,.33,.29),mix(vec3(.2,.27,.24),vec3(.3,.26,.21),s3),step(.4,s2));
  if(t==side.y)wall=rd.y>0.?vec3(.34):vec3(.14,.12,.1);
  else if(t==side.x)wall*=.8;
  else wall=mix(wall,vec3(.04),boxMask(hit.xy,vec2(s1*2.4-1.2,-.7),vec2(.45,1.05))*.85);
  if(uQuality>.5){
    wall*=.5+.8*texture2D(uNoise,(t==side.x?hit.zy:t==side.y?hit.xz:hit.xy)*.19+s1*5.).r;
    float zf=deep*(.4+.3*s1); vec3 fp=vec3(p,0.)+rd*(zf/rd.z);
    if(zf/rd.z<t)wall=mix(wall,vec3(.05,.047,.042),furniture(fp.xy,s2*3.99,s3,-half2.y));
  }
  // Daylight falls off into the room; dirty glass keeps most of the view out.
  vec3 room=wall*(.12+.85*exp(-hit.z*.42))*day*mix(uAmbientFloor,1.,gVis.w);
  archGlow=room*glass*mix(.42-.25*ns.r,1.,broken);
  base*=1.-.7*glass*broken; rough=mix(rough,1.,broken*glass);
}
`;
/** The paint table is read per pixel: on integrated Intel graphics three array
 * lookups in every vertex cost more than all other vertex work together. */
export const FRAGMENT_PARS = (slots: number) => `precision highp sampler2DArray;
varying vec3 vWorld; varying vec3 vWorldNormal; varying vec4 vFace; varying vec3 vTint; varying float vForm; varying vec3 vSky;
flat varying float vSlot; flat varying float vSeed;
uniform vec4 archA[${slots}]; uniform vec4 archB[${slots}]; uniform vec4 archC[${slots}];
vec4 vA, vB, vC;
uniform sampler2DArray archMap; uniform sampler2D archNoise; uniform sampler2D archSite; uniform vec4 siteRect;
#define vWP vWorld
#define vWN vWorldNormal
uniform vec4 archFade;
uniform float archDetail, archWet, archText, archGain, archKeep;
float archRoughness, archMetalness, archOcc; vec3 archNormal, archGlow=vec3(0.); vec4 gVis=vec4(0.,0.,1.,1.);
float gMask=0., gWetness=0., gWater=0.;
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/** Line of width w at distance d; keeps its weight but never aliases. */
float seam(float d,float w,float px){return (1.-smoothstep(w*.5,w*.5+px,d))*min(1.,w/px);}
vec3 hue(float g){float k=(g-.502)*2.;return max(vec3(.2),1.+k*vec3(.42,-.05,-.46));}
/** Baked surroundings: r nearby bulk, g enclosure, b route distance, a cover. */
float grounding(vec3 n,vec4 site,float h,float flatness){
  float near=mix(smoothstep(.34,.85,site.r),smoothstep(.03,.62,site.r)*.95,flatness)*exp(-h*.55);
  float deep=smoothstep(.2,.95,site.g)*max(0.,1.-h*.045);
  // Large-scale shade comes from the baked sky volume; this seats the feet.
  return (1.-.42*near)*(1.-.12*deep);
}
${SURFACE_PARS.replace(/^\s*varying[^\n]*\n/, '')}${PUDDLE}${FURNITURE}${GLAZING}`;
/** Detail comes and goes pixel by pixel over a band of distance, so that nothing
 * pops: x to y is where it appears, z to w is where it has gone. */
const FADE = `
  #ifdef ARCH_FADE
    {
      float away=length(cameraPosition-vWorld), grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(grain>=smoothstep(archFade.x,archFade.y,away)||grain<smoothstep(archFade.z,archFade.w,away))discard;
    }
  #endif`;
export const OPAQUE = `${FADE}
  int slot=int(vSlot+.5); vA=archA[slot]; vB=archB[slot]; vC=archC[slot];
  vec3 wn=normalize(vWorldNormal), an=abs(wn), eye=cameraPosition-vWorld;
  float dist=length(eye), kind=vC.w;
  // Metres one pixel spans along the worst axis: every fine line fades by it.
  float px=max(.0004,dist*.0019/max(.07,abs(dot(eye,wn))/dist));
  bool level=an.y>.62;
  vec2 wuv; vec3 tu, tv;
  if(level){
    // Sloped roofs run their ribs and courses down the fall.
    if(an.x>an.z+.02){wuv=vWorld.zx;tu=vec3(0.,0.,1.);tv=vec3(1.,0.,0.);}
    else{wuv=vWorld.xz;tu=vec3(1.,0.,0.);tv=vec3(0.,0.,1.);}
  }else if(an.x>an.z){wuv=vWorld.zy;tu=vec3(0.,0.,1.);tv=vec3(0.,1.,0.);}
  else{wuv=vWorld.xy;tu=vec3(1.,0.,0.);tv=vec3(0.,1.,0.);}
  float flatness=smoothstep(.8,.97,wn.y), h=vWorld.y<-.6?max(0.,vWorld.y+3.):max(0.,vWorld.y);
  vec2 suv=(vWorld.xz+wn.xz*.7-siteRect.xy)*siteRect.zw; vec4 site=texture2D(archSite,suv);
  archOcc=grounding(wn,site,h,flatness);
  gVis=skyVisibility(vWorld,wn);
  float open=gVis.z;
  vec3 base; vec2 tilt=vec2(0.); float metal=0., rough=vA.w;
  if(kind>.5&&kind<1.5){
    // Glazing: dark rooms behind dirty, individually leaning panes.
    vec4 tx=texture(archMap,vec3(vFace.xy,vA.x));
    vec4 ns=texture2D(archNoise,wuv*.17+vSeed*.31);
    float glass=1.-smoothstep(.37,.45,tx.g);
    base=vTint*hue(tx.g)*tx.r*tx.r*(.7+.6*ns.r);
    rough=mix(.85,.14+.5*ns.g*ns.r,glass);
    tilt=(tx.ba-.502)*mix(1.6,.5,glass);
    glazing(wuv,tu,wn,glass,tx.r,ns,base,rough);
    archOcc*=1.-.25*exp(-h*1.2);
  }else if(kind>2.5){
    // Ground. One noise read drives stains, wear and standing water.
    vec2 g=mat2(.891,-.454,.454,.891)*vWorld.xz;
    vec4 ns=texture2D(archNoise,g*.037), big=ns.arbg, fine=vec4(.5,.5,.5,1.);
    if(archDetail>.5){big=texture2D(archNoise,g.yx*.0083+.31);fine=texture2D(archNoise,g*.29);}
    float road=site.b*8., broad=ns.r*.6+big.r*.4;
    // Wheel paths follow the authored routes and hold water.
    float rut=(1.-smoothstep(.16,.42,abs(abs(road-1.75)-.86)))*smoothstep(.2,.55,ns.g*.4+ns.r*.6);
    vec2 cs=vB.zw, pc=wuv/cs; vec2 cell=floor(pc), cf=pc-cell;
    float unit=hash12(cell+17.), joint=0., slice=vA.x, tone=1.;
    vec2 jd=(.5-abs(cf-.5))*cs;
    if(kind<3.5||kind>5.5){
      // Broken surfacing: setts under asphalt, or asphalt patched over setts.
      if(broad*.75+big.b*.25>1.-vC.x)slice=vA.y;
      // Saw-cut trench repairs, sealed with tar round the edge.
      vec2 inset=vec2(.6,.5)+unit*vec2(1.6,1.1);
      float into=min(jd.x-inset.x,jd.y-inset.y);
      if(unit>.74&&slice==vA.x){tone=into>0.?mix(.72,1.2,fract(unit*37.)):1.;joint=seam(abs(into),.05,px)*.6;}
      // Bitumen-sealed cracks.
      joint=max(joint,seam(ns.a*.55,.022,px*.1)*.6*step(slice,vA.x)*step(.45,big.g+ns.r*.4));
    }else if(kind<4.5){
      tone=.86+.28*unit;
      joint=seam(min(jd.x,jd.y),.035,px);
      // Lost arrises: joints break out where traffic crosses them.
      joint=max(joint,(1.-smoothstep(.0,.16,min(jd.x,jd.y)-.12*ns.g))*step(.72,ns.r*.5+ns.g*.5)*.8);
    }
    vec4 tx=texture(archMap,vec3(wuv*vA.z,slice),archDetail>.5?.1:.35);
    float l=tx.r*tx.r*4.;
    l=mix(pow(l,1.35),1.,.5*smoothstep(.02,.14,px));
    base=vTint*hue(tx.g)*l*tone*(.52+.62*broad+.34*big.g);
    base*=1.-.5*joint;
    if(archDetail>.5){
      float crack=seam(fine.a*.16,.008,px*.35)*smoothstep(.55,.7,ns.r*.5+big.b*.5)*(kind>4.5?0.:1.);
      base*=(1.-.55*crack)*mix(1.,.8+.4*fine.g,1.-smoothstep(4.,22.,dist));
    }
    // Rubber, dragged steel and drips along the working lanes.
    base*=1.-.34*rut*vC.y;
    base*=1.-.3*vC.y*smoothstep(.9,.97,ns.b)*(1.-smoothstep(1.,5.,road))*smoothstep(.45,.7,big.g);
    float oil=smoothstep(.86,.95,ns.g*.35+big.r*.3+ns.r*.35+vC.z*.2);
    base=mix(base,base*vec3(.34,.32,.31),oil*.85);
    // Water finds ruts, sunken slabs and wall feet; stones stand out of it.
    float level01=ns.r*.55+big.g*.2+ns.g*.05+.2*(1.-unit)*(kind>3.5&&kind<4.5?1.:.4)
      +.11*rut+.1*smoothstep(.05,.5,site.r)-.1*(tx.r-.5)*(slice==vA.x?.7:2.2);
    float shore=1.-vB.y*.62;
    float puddle=archWet*open*flatness*puddleField(vWorld.xz);
    float damp=open*max(smoothstep(shore-.3,shore,level01)*uWet,puddle);
    base*=mix(vec3(1.2,1.17,1.12),vec3(.5,.52,.54),damp*(.4+.6*archWet));
    base*=1.-.76*puddle;
    rough=mix(vA.w*(.86+.2*ns.g),.42,damp*.75)-oil*.18;
    rough=mix(rough,.05,puddle);
    tilt=(tx.ba-.502)*2.6*(1.-puddle)*(1.-smoothstep(.006,.05,px));
    if(kind>6.5){
      // Flooded yard: black water, scum rafts, a few slow swells.
      float scum=smoothstep(.72,.8,ns.r*.6+fine.r*.4);
      base=vTint*mix(vec3(.12),vec3(.7,.66,.55),scum*.6);
      rough=mix(.05,.7,scum); tilt=(fine.rg-.5)*.03; puddle=1.;
    }
    gWater=puddle; gWetness=damp;
  }else{
    float wall=1.-smoothstep(.45,.75,an.y);
    vec4 ns=texture2D(archNoise,wuv*.043+vSeed*vec2(.379,.173)), big=ns.grab, fine=vec4(.5);
    if(archDetail>.5){big=texture2D(archNoise,wuv*.0103+vSeed*vec2(.13,.29)+.4);fine=texture2D(archNoise,wuv*.31);}
    float edge=min(vFace.z-abs(vFace.x),vFace.w-abs(vFace.y)), below=max(0.,vFace.w-vFace.y), above=max(0.,vFace.w+vFace.y);
    // Lifts, sheets and plates: each unit ages on its own, some were replaced.
    vec2 cs=vB.zw, pc=wuv/cs; if(kind>1.5)pc.x+=.5*mod(floor(pc.y),2.);
    vec2 cell=floor(pc), cf=pc-cell; float unit=hash12(cell+vSeed*7.+3.);
    vec2 jd=(.5-abs(cf-.5))*cs;
    // Every tile row starts elsewhere, so no blemish repeats in a column.
    vec2 uv=wuv*vA.z; float row=floor(uv.y);
    uv.x+=floor(hash12(vec2(row,vSeed+5.))*8.)*.125;
    // Lost render, spalled concrete: a second surface shows through.
    float hurt=ns.r*.5+(archDetail>.5?fine.r*.34:ns.g*.34)+big.g*.16+.1*exp(-h*1.1)+.1*exp(-edge*7.), limit=1.-vC.x;
    float bare=vC.x>0.?step(limit,hurt):0., lip=vC.x>0.?(1.-smoothstep(0.,.018+px*.2,abs(hurt-limit)))*min(1.,.03/px):0.;
    vec4 tx=texture(archMap,vec3(uv,bare>.5?vA.y:vA.x),archDetail>.5?.15:.4);
    float l=mix(tx.r*tx.r*4.,1.,.55*smoothstep(.012,.12,px));
    base=vTint*hue(tx.g)*l;
    tilt=(tx.ba-.502)*2.4*(1.-smoothstep(.004,.05,px));
    base*=mix(vec3(1.),vec3(.66,.6,.55),bare)*(1.-.5*lip);
    // Slow drift over tens of metres, then the units themselves.
    base*=.5+.52*ns.r+.48*big.r;
    base*=1.+(unit-.5)*vC.z;
    float porous=vB.y, tall=smoothstep(1.2,2.6,vFace.w*2.)*wall;
    float line=kind>1.5?seam(cf.y*cs.y,.03,px)+.5*seam(jd.x,.012,px):seam(jd.y,.03,px)+.55*seam(jd.x,.022,px);
    base*=1.-vC.y*min(1.,line)*(1.-bare);
    if(vC.y>0.&&porous<.1)base*=unit>.93?1.42:unit<.06?.62:1.;
    // Water runs from every head and coping.
    float run=wall*smoothstep(.58,.93,ns.b)*exp(-below*mix(.34,.07,ns.r))*smoothstep(.5,1.6,vFace.w*2.);
    base*=1.-run*(.5*porous+.3);
    float lime=porous*wall*smoothstep(.8,.97,ns.b*.6+big.b*.4)*exp(-below*.2)*tall;
    base=mix(base,base*1.35+.012,lime*.6);
    base*=1.-.42*tall*exp(-below*2.2);
    // Rising damp with a salt line; splashed dirt on everything low.
    float tide=.4+2.1*ns.r*(.35+.65*big.g), soak=wall*porous*(1.-smoothstep(tide*.55,tide,h));
    float salt=wall*porous*smoothstep(tide*.72,tide*.95,h)*(1.-smoothstep(tide*.95,tide*1.12,h))*ns.g;
    base*=1.-soak*.44; base=mix(base,base*vec3(.86,.97,.84),soak*.7);
    base=mix(base,base*1.5+.016,salt*.55);
    base*=1.-.4*exp(-h*2.4)*(1.-flatness);
    rough=vA.w*(.8+.3*tx.r+.12*ns.g)-soak*.22-run*.14;
    // Old dado paint, worn through, on some masonry.
    float coat=porous*tall*step(1.,vSeed)*step(vSeed,2.)*(1.-bare)*smoothstep(.34,.5,ns.r*.45+tx.r*.35+(archDetail>.5?fine.g:ns.g)*.2);
    float dado=coat*(1.-smoothstep(2.35,2.35+px+.015,h));
    base=mix(base,(vSeed<1.5?vec3(.05,.062,.062):vec3(.16,.165,.155))*(.55+.45*l)*(.6+.6*ns.r)*(1.-soak*.4),dado*.62);
    // Oxidation gathers at lower edges, seams and under run-off.
    metal=vB.x;
    float iron=min(1.,metal*4.), wear=(1.-smoothstep(0.,.012+.07*ns.g*ns.g,edge))*min(1.,.03/px);
    float bloom=ns.r*.4+big.r*.2+(archDetail>.5?fine.r*.22+fine.g*.12:ns.g*.34)
      +.2*exp(-above*2.2)+.16*exp(-(1.-cf.y)*cs.y*3.5)*step(.01,vC.y)+.12*run+.12*exp(-h*.9)+.1*wear;
    float rust=iron*smoothstep(.74,.86,bloom), halo=iron*smoothstep(.55,.8,bloom)*.4;
    base*=mix(vec3(1.),vec3(.82,.66,.54),halo);
    base=mix(base,vec3(.098,.05,.028)*(.45+.55*ns.g+.35*l),rust*.86);
    // Rust drawn in the picture keeps its own colour under any paint.
    base=mix(base,vec3(.115,.062,.036)*l,iron*smoothstep(.56,.74,tx.g)*.8);
    metal*=1.-max(rust,halo); rough+=rust*.25;
    // Rubbed arrises: bright steel on metal, exposed grit on masonry.
    base=mix(base,base*1.7+vec3(.03),wear*step(.4,ns.g)*(1.-rust)*.6);
    // Every piece is lit along its top edge and seated on a dark lower one.
    float trim=min(1.,.05/px);
    base*=1.+.22*wall*exp(-below*22.)*trim; base*=1.-.36*wall*exp(-above*13.)*trim;
    base*=1.-.3*smoothstep(7.,30.,vWorld.y)*big.r;
    if(archDetail>.5)base*=mix(1.,.82+.36*fine.g,(1.-smoothstep(3.,18.,dist))*.8);
    // Floors indoors carry decades of trodden soot, thinner along the edges.
    base*=1.-flatness*(1.-open)*(.12+.2*ns.g*smoothstep(0.,1.2,edge));
    if(flatness>0.&&vFace.z>.6&&vFace.w>.6){
      // Roofs and decks pond too.
      float pool=flatness*open*archWet*smoothstep(.7,.74,ns.r*.7+big.g*.3), film=flatness*open*smoothstep(.3,.7,ns.r);
      base*=(1.-.34*film)*(1.-.5*pool); rough=mix(mix(rough,.5,film*.6),.07,pool); tilt*=1.-pool;
      gWater=pool; gWetness=film;
    }
  }
  vec3 lean=tu*tilt.x+tv*tilt.y;
  archNormal=normalize(wn+lean);
  archRoughness=clamp(rough,.05,1.); archMetalness=metal;
  if(vA.x<11.5||kind>1.5)base=mix(vec3(dot(base,vec3(.2126,.7152,.0722))),base,archKeep);
  diffuseColor.rgb*=min(base*archGain,vec3(.72));`;
export const OVERLAY = `
  vB=archB[int(vSlot+.5)];
  #ifdef USE_MAP
  vec4 tx=texture2D(map,vFace.xy);
  vec3 age=texture2D(archNoise,(vWorld.xz+vWorld.y*vec2(.61,.79))*.23).rgb;
  float worn=age.g;
  if(archText>.5){
    // Paint flakes off in patches; the plate under it only rusts and dulls.
    float flake=smoothstep(.16,.34,age.r*.35+age.g*.45+age.b*.2);
    tx=vB.x>.2?vec4(1.-.3*smoothstep(.7,.85,age.r*.6+age.g*.4),.55,.7,1.4):vec4(.9+.2*age.g,.49,.85,tx.r*flake*(.85+.25*age.r));
  }
  if(tx.a<.015)discard;
  vec3 wn=normalize(vWorldNormal);
  float flatness=smoothstep(.8,.97,wn.y);
  vec4 site=texture2D(archSite,(vWorld.xz+wn.xz*.7-siteRect.xy)*siteRect.zw);
  archOcc=grounding(wn,site,vWorld.y<-.6?max(0.,vWorld.y+3.):max(0.,vWorld.y),flatness);
  gVis=skyVisibility(vWorld,wn);
  diffuseColor=vec4(tx.r*tx.r*hue(tx.g)*vTint*1.6,tx.a*(.72+.45*worn));
  archRoughness=mix(max(tx.b,.75),tx.b,gVis.z);
  #endif
  archMetalness=0.; archNormal=normalize(vWorldNormal);`;
/** World-space relief straight from the packed tilt: no derivatives. */
export const NORMAL = `normal=normalize((viewMatrix*vec4(archNormal,0.)).xyz);
  vec3 gN=normalize(vWorldNormal), sN=archNormal; vec4 gPack=vec4(.5,.5,1.,1.);
  totalEmissiveRadiance+=archGlow;
  float gShadow=dot(gN,uSunDir)>-.05?sunShadow(vWorld,gN):0.;`;
/** Contact shade acts on light, never on colour. */
export const OCCLUDE = `
  reflectedLight.indirectDiffuse*=archOcc; reflectedLight.directDiffuse*=mix(1.,archOcc,.4);
  reflectedLight.indirectSpecular*=mix(archOcc,1.,gWater);`;
export const HAZE = `gl_FragColor.rgb=aerial(gl_FragColor.rgb,vWorld,gVis.w);${DEBUG}`;
