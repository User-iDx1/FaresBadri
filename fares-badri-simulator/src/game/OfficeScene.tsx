import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls, Text } from "@react-three/drei";
import { useMemo } from "react";
type Agent={id:string;name:string;color:string;status:string;role:string};
function Desk({agent,index,selected,onSelect}:{agent:Agent;index:number;selected:boolean;onSelect:()=>void}){
 const x=(index%3-1)*4.1,z=Math.floor(index/3)*-4.2;
 return <group position={[x,0,z]} onClick={onSelect}>
  <mesh position={[0,.85,0]} castShadow><boxGeometry args={[2.15,.12,1.15]}/><meshStandardMaterial color={selected?"#5c3fa6":"#222a3b"} metalness={.45} roughness={.38}/></mesh>
  <mesh position={[0,1.48,-.35]} castShadow><boxGeometry args={[.95,.62,.08]}/><meshStandardMaterial color="#101827" metalness={.55} roughness={.25}/></mesh>
  <mesh position={[0,1.48,-.29]}><planeGeometry args={[.83,.48]}/><meshBasicMaterial color={agent.status==="working"?"#172e3c":"#211c39"}/></mesh>
  <mesh position={[0,1.05,.27]}><boxGeometry args={[.6,.035,.32]}/><meshStandardMaterial color="#10131c"/></mesh>
  <mesh position={[0,.48,.85]}><boxGeometry args={[.95,.12,.75]}/><meshStandardMaterial color="#171e2b"/></mesh>
  <mesh position={[0,.95,.85]}><cylinderGeometry args={[.09,.09,.85,12]}/><meshStandardMaterial color="#30384a"/></mesh>
  <group position={[0,1.12,.88]}><mesh castShadow><capsuleGeometry args={[.23,.48,4,8]}/><meshStandardMaterial color={agent.color}/></mesh><mesh position={[0,.43,.02]} castShadow><sphereGeometry args={[.19,16,12]}/><meshStandardMaterial color="#d6b7a2"/></mesh></group>
  <Text position={[0,2.25,.1]} fontSize={.2} color={selected?"#d5c6ff":"#c5cedb"} anchorX="center" outlineWidth={.012} outlineColor="#080c14">{agent.name}</Text>
  <mesh position={[0,.12,0]}><boxGeometry args={[2.35,.08,1.35]}/><meshStandardMaterial color={selected?"#7855ce":"#293448"} emissive={selected?"#38216f":"#000000"} emissiveIntensity={selected?1:.1}/></mesh>
 </group>
}
function Office({agents,selected,onSelect}:{agents:Agent[];selected:string;onSelect:(id:string)=>void}){
 const floor=useMemo(()=>Array.from({length:8},(_,i)=>i),[]);
 return <><color attach="background" args={["#0b1020"]}/><fog attach="fog" args={["#0b1020",13,32]}/><ambientLight intensity={1.25}/><directionalLight position={[5,9,4]} intensity={2.2} castShadow shadow-mapSize={[1024,1024]}/><pointLight position={[0,4,-5]} color="#8157dc" intensity={22} distance={18}/><pointLight position={[-7,3,2]} color="#286b99" intensity={12} distance={15}/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.05,-2]} receiveShadow><planeGeometry args={[19,18]}/><meshStandardMaterial color="#151c2a" roughness={.8}/></mesh>
 {floor.map(i=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[-8.5+i*2.4,.005,-2]}><planeGeometry args={[.018,17]}/><meshBasicMaterial color="#39445a"/></mesh>)}
 <mesh position={[0,3,-10.8]}><boxGeometry args={[19,6,.35]}/><meshStandardMaterial color="#1c2638" metalness={.25}/></mesh>
 <mesh position={[0,3,-10.58]}><planeGeometry args={[15,3.8]}/><meshBasicMaterial color="#101b2c"/></mesh>
 <Text position={[0,4.4,-10.35]} fontSize={.55} color="#c5b2ff" anchorX="center">FARES BADRI  /  AI OPERATIONS</Text>
 <Text position={[0,3.65,-10.34]} fontSize={.18} color="#7e91ad" anchorX="center">THINK  ·  BUILD  ·  EXECUTE</Text>
 {agents.slice(0,9).map((a,i)=><Desk key={a.id} agent={a} index={i} selected={selected===a.id} onSelect={()=>onSelect(a.id)}/>)}
 <mesh position={[-9.2,1.4,-2]}><boxGeometry args={[.3,2.8,18]}/><meshStandardMaterial color="#283248"/></mesh><mesh position={[9.2,1.4,-2]}><boxGeometry args={[.3,2.8,18]}/><meshStandardMaterial color="#283248"/></mesh>
 <ContactShadows position={[0,.01,-2]} opacity={.35} scale={22} blur={2.5}/><Environment preset="city"/>
 </>;
}
export default function OfficeScene({agents,selected,onSelect}:{agents:Agent[];selected:string;onSelect:(id:string)=>void}){return <Canvas shadows camera={{position:[10,9,13],fov:42}} dpr={[1,1.5]}><Office agents={agents} selected={selected} onSelect={onSelect}/><OrbitControls makeDefault minDistance={7} maxDistance={25} maxPolarAngle={Math.PI/2.05} minPolarAngle={.35} target={[0,1,-2]}/></Canvas>}
