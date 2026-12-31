import { Component, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { GroupProps } from "@react-three/fiber";

type Agent={id:string;name:string;color:string;status:string;role:string};
type Props={agents:Agent[];selected:string;onSelect:(id:string)=>void};

function Desk({agent,index,selected,onSelect}:{agent:Agent;index:number;selected:boolean;onSelect:()=>void}){
 const x=(index%3-1)*5.2,z=2-Math.floor(index/3)*4.5;
 return <group position={[x,0,z]} onClick={onSelect}>
  <mesh position={[0,.88,0]} castShadow><boxGeometry args={[2.35,.16,1.35]}/><meshStandardMaterial color={selected?"#6245a8":"#273247"} metalness={.35} roughness={.55}/></mesh>
  <mesh position={[0,1.55,-.38]} castShadow><boxGeometry args={[1.02,.72,.09]}/><meshStandardMaterial color="#0a1220" metalness={.45} roughness={.3}/></mesh>
  <mesh position={[0,1.55,-.325]}><planeGeometry args={[.88,.55]}/><meshBasicMaterial color={agent.status==="working"?"#1b4650":"#292044"}/></mesh>
  <mesh position={[0,1.02,.28]}><boxGeometry args={[.72,.045,.4]}/><meshStandardMaterial color="#111827"/></mesh>
  <mesh position={[0,.48,.95]} castShadow><boxGeometry args={[1.05,.12,.82]}/><meshStandardMaterial color="#182235"/></mesh>
  <mesh position={[0,.92,.95]} castShadow><cylinderGeometry args={[.09,.12,.82,12]}/><meshStandardMaterial color="#344158"/></mesh>
  <mesh position={[0,1.39,.95]} castShadow><sphereGeometry args={[.23,16,12]}/><meshStandardMaterial color="#c99f87" roughness={.85}/></mesh>
  <mesh position={[0,1.04,.95]} castShadow><capsuleGeometry args={[.25,.48,4,8]}/><meshStandardMaterial color={agent.color} roughness={.8}/></mesh>
  <mesh position={[0,2.08,.95]}><boxGeometry args={[.55,.055,.07]}/><meshBasicMaterial color={agent.color}/></mesh>
  <mesh position={[0,.12,0]}><boxGeometry args={[2.5,.08,1.5]}/><meshStandardMaterial color={selected?"#8b68df":"#344158"} emissive={selected?"#4c2b9a":"#000000"} emissiveIntensity={selected?1.2:0}/></mesh>
 </group>;
}
function Office({agents,selected,onSelect}:Props){
 return <>
  <color attach="background" args={["#101725"]}/>
  <fog attach="fog" args={["#101725",24,48]}/>
  <ambientLight intensity={1.5}/>
  <directionalLight position={[4,12,8]} intensity={2.1}/>
  <pointLight position={[0,5,-7]} color="#8a62db" intensity={18} distance={22}/>
  <pointLight position={[-8,4,3]} color="#347ca5" intensity={10} distance={18}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,-2]} receiveShadow><planeGeometry args={[19,19]}/><meshStandardMaterial color="#171f2e" roughness={.92}/></mesh>
  {Array.from({length:8},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[-8+i*2.3,-.065,-2]}><planeGeometry args={[.018,18]}/><meshBasicMaterial color="#34445a"/></mesh>)}
  <mesh position={[0,3,-11.4]}><boxGeometry args={[19,6,.35]}/><meshStandardMaterial color="#202c40"/></mesh>
  <mesh position={[-9.45,1.5,-2]}><boxGeometry args={[.3,3,18]}/><meshStandardMaterial color="#27344b"/></mesh>
  <mesh position={[9.45,1.5,-2]}><boxGeometry args={[.3,3,18]}/><meshStandardMaterial color="#27344b"/></mesh>
  <mesh position={[0,3,-11.18]}><planeGeometry args={[14,3.5]}/><meshBasicMaterial color="#111c2d"/></mesh>
  {agents.slice(0,9).map((a,i)=><Desk key={a.id} agent={a} index={i} selected={selected===a.id} onSelect={()=>onSelect(a.id)}/>)}
  <OrbitControls makeDefault enableDamping dampingFactor={.08} enablePan={false} minDistance={10} maxDistance={30} minPolarAngle={.35} maxPolarAngle={1.38} target={[0,1,-2]}/>
 </>;
}
function SceneFallback({agents,onSelect}:{agents:Agent[];onSelect:(id:string)=>void}){
 return <div className="scene-fallback"><div className="fallback-head"><span className="fallback-orb">FB</span><b>F.B. OPERATIONS FLOOR</b><small>3D GRAPHICS NOT AVAILABLE — INTERACTIVE FLOOR MODE</small></div><div className="fallback-desks">{agents.slice(0,9).map(a=><button key={a.id} onClick={()=>onSelect(a.id)}><i style={{background:a.color}}/><b>{a.name}</b><small>{a.role}</small><em>{a.status}</em></button>)}</div></div>;
}
class SceneErrorBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error){console.error("Office 3D scene failed:",error);}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export default function OfficeScene({agents,selected,onSelect}:Props){
 const fallback=<SceneFallback agents={agents} onSelect={onSelect}/>;
 return <SceneErrorBoundary fallback={fallback}><Canvas
  dpr={[1,1.25]}
  shadows={false}
  camera={{position:[11,10,17],fov:43,near:.1,far:100}}
  gl={{antialias:true,alpha:false,powerPreference:"low-power",failIfMajorPerformanceCaveat:false}}
  onCreated={({gl})=>{gl.setClearColor("#101725",1);gl.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));}}
  fallback={fallback}
 >
  <Office agents={agents} selected={selected} onSelect={onSelect}/>
 </Canvas></SceneErrorBoundary>;
}
