import * as T from 'three'
import { dimensions as d, palette, materials, radians, type State } from './config'

export function lampModel(){
  const body=new T.Group()
  const painted=new T.MeshStandardMaterial()
  const shade=new T.MeshStandardMaterial({side:T.DoubleSide})
  const bronze=new T.MeshStandardMaterial({color:0xd6ae73,roughness:.31,metalness:.87})
  const steel=new T.MeshStandardMaterial({color:0x6b665f,roughness:.32,metalness:.83})
  const rubber=new T.MeshStandardMaterial({color:0x242222,roughness:.83})
  const liner=new T.MeshStandardMaterial({color:0xfff3df,roughness:.52,side:T.DoubleSide})
  const diffuser=new T.MeshStandardMaterial({color:0xe8e1d3,roughness:.55})
  const led=new T.MeshBasicMaterial()
  const stripes=new Uint8Array(256*256*4)
  for(let y=0;y<256;y++){
    const value=215+Math.round(Math.sin(y*73)*30)
    for(let x=0;x<256;x++) stripes.set([value,value,value,255],(y*256+x)*4)
  }
  const brush=new T.DataTexture(stripes,256,256)
  brush.wrapS=brush.wrapT=T.RepeatWrapping
  brush.repeat.set(1,2)
  brush.minFilter=T.LinearMipmapLinearFilter
  brush.magFilter=T.LinearFilter
  brush.generateMipmaps=true
  brush.needsUpdate=true

  function mesh(parent:T.Object3D,geo:T.BufferGeometry,material:T.Material,x=0,y=0,z=0){
    const part = new T.Mesh(geo,material)
    part.position.set(x,y,z)
    part.castShadow=true
    part.receiveShadow=true
    parent.add(part)
    return part
  }
  function cylinder(parent:T.Object3D,r:number,h:number,m:T.Material,x:number,y:number,z=0,n=48){
    return mesh(parent,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
  }
  function ring(parent:T.Object3D,r:number,wire:number,m:T.Material,y:number){
    const torus=mesh(parent,new T.TorusGeometry(r,wire,8,64),m,0,y)
    torus.rotation.x=Math.PI/2
    return torus
  }
  function turned(parent:T.Object3D,points:number[][],m:T.Material){
    return mesh(parent,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),96),m)
  }
  function pivot(parent:T.Object3D,x:number,y:number){
    const joint=new T.Group()
    parent.add(joint)
    joint.position.set(x,y,0)
    const radius=d.hingeDiameter*.005
    cylinder(joint,radius,.32,painted,0,0).rotation.x=Math.PI/2
    for(const side of [-1,1]){
      cylinder(joint,.128,.016,rubber,0,0,.161*side).rotation.x=Math.PI/2
      cylinder(joint,.112,.022,bronze,0,0,.176*side).rotation.x=Math.PI/2
      cylinder(joint,.057,.009,steel,0,0,.19*side).rotation.x=Math.PI/2
      const slot=mesh(joint,new T.BoxGeometry(.067,.012,.004),rubber,0,0,.196*side)
      slot.rotation.z=.6
    }
    return joint
  }
  const foot=new T.Group()
  body.add(foot)
  foot.position.x=-.36
  const R=d.baseDiameter*.005
  const B=d.baseHeight*.01
  cylinder(foot,R-.045,.039,rubber,0,.021,0,96)
  turned(foot,[[0,.039],[R-.03,.039],[R,.057],[R,.13],[R-.006,.152],[R-.02,.174],[R-.047,.192],[R-.09,B],[0,B]],painted)
  ring(foot,R-.003,.006,bronze,.07)
  cylinder(foot,.184,.055,steel,-.39,.222)
  cylinder(foot,.129,.24,painted,-.39,.348)
  cylinder(foot,.133,.024,bronze,-.39,.285)
  cylinder(foot,.126,.022,rubber,.45,.206,.22)
  cylinder(foot,.11,.027,bronze,.45,.219,.22)
  cylinder(foot,.021,.008,led,.45,.236,.22,24)
  const label=document.createElement('canvas')
  label.width=512;label.height=96
  const pen=label.getContext('2d')!
  pen.font='bold 58px sans-serif'
  pen.textAlign='center';pen.fillStyle='#f5e3be';pen.fillText('L U M O R A',256,68)
  const logo=new T.CanvasTexture(label)
  logo.colorSpace=T.SRGBColorSpace
  const mark=mesh(foot,new T.PlaneGeometry(.57,.106),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}),0,B+.002,.613)
  mark.rotation.x=-Math.PI/2
  mark.castShadow=false
  const cable=new T.CatmullRomCurve3([[-.96,.11,-.25],[-1.43,.027,-.38],[-2.19,.025,-.45],[-2.9,.025,.24],[-4.12,.025,.18],[-6.5,.025,-1.05],[-12,.025,-1.23]].map(p=>new T.Vector3(...p)))
  mesh(body,new T.TubeGeometry(cable,100,.024,10,false),rubber)
  function arm(parent:T.Group,len:number,side:number){
    cylinder(parent,.083,len-.13,painted,0,len/2,0,32)
    for(const h of [.19,len-.19]){
      cylinder(parent,.092,.072,steel,0,h)
      cylinder(parent,.094,.013,bronze,0,h+.022)
    }
    cylinder(parent,.023,len-.54,steel,side*.189,len/2,0,20)
    for(const h of [.27,len-.27]){
      const link=cylinder(parent,.039,.18,painted,side*.099,h)
      link.rotation.z=Math.PI/2
      cylinder(parent,.032,.081,bronze,side*.19,h)
    }
  }
  const lower=pivot(body,-.75,d.pivotHeight*.01)
  arm(lower,d.lower*.01,1)
  const upper=pivot(lower,0,d.lower*.01)
  arm(upper,d.upper*.01,-1)
  const head=pivot(upper,0,d.upper*.01)
  cylinder(head,.099,.195,painted,0,-.201)
  cylinder(head,.128,.049,bronze,0,-.262)
  const top=-.28
  const bottom=top-d.shadeHeight*.01
  const rim=d.shadeDiameter*.005
  const curve=[[rim,bottom],[rim,bottom+.072],[.79,-.952],[.769,-.786],[.719,-.654],[.643,-.54],[.54,-.438],[.409,-.357],[.27,-.309],[.174,top],[0,top]]
  turned(head,curve,shade)
  ring(head,rim-.009,.014,painted,bottom)
  ring(head,rim-.013,.012,diffuser,bottom-.012).castShadow=false
  ring(head,rim-.002,.005,bronze,bottom+.062)
  turned(head,[[rim-.019,bottom],[rim-.033,bottom+.07],[.703,bottom+.145],[.655,bottom+.16]],liner).castShadow=false
  cylinder(head,.685,.027,diffuser,0,bottom+.136,0,80).castShadow=false
  const light=new T.SpotLight(0xffdfaa,0,18,.49,.79,2)
  head.add(light,light.target)
  light.position.set(0,bottom+.08,0)
  light.target.position.set(0,bottom-1,0)
  const spot=new T.Vector3()
  function update(state:State){
    lower.rotation.z=radians(state.lower)
    upper.rotation.z=-radians(state.upper+state.lower)
    head.rotation.z=radians(state.head+state.upper)
    const finish=materials[state.finish]
    for(const mat of [painted,shade]){
      mat.color.set(palette[state.paint].color)
      mat.roughness=finish.roughness
      mat.metalness=finish.metalness
    }
    const brushed=state.finish===1?brush:null
    if(shade.roughnessMap!==brushed){
      shade.roughnessMap=brushed
      shade.bumpMap=brushed
      shade.bumpScale=.00095
      shade.needsUpdate=true
    }
    const fraction=(state.kelvin-2700)/3800
    const hue=new T.Color('#ffaf54').lerp(new T.Color('#e3f0ff'),fraction)
    const power=state.on ? state.brightness/100 : 0
    light.color.copy(hue)
    light.intensity=power*123
    diffuser.emissive.copy(hue)
    diffuser.emissiveIntensity=power*3.6
    liner.emissive.copy(hue)
    liner.emissiveIntensity=power*1.25
    led.color.set(power ? 0xffe4a0 : 0x514739)
    body.updateMatrixWorld()
    const origin=light.getWorldPosition(new T.Vector3())
    const direction=light.target.getWorldPosition(new T.Vector3()).sub(origin).normalize()
    spot.copy(origin).addScaledVector(direction,-origin.y/direction.y)
  }
  return {body,head,light,spot,update}
}
