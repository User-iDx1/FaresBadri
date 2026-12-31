import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { useGameStore } from "../store/gameStore";
import { Vector3 } from "three";
type Props={mobileMove:{x:number;y:number};onPosition:(x:number,z:number)=>void};
export default function Player({mobileMove,onPosition}:Props) {
 const body=useRef<RapierRigidBody>(null),keys=useRef<Record<string,boolean>>({}),velocity=useRef(new Vector3());
 const setNotice=useGameStore(s=>s.setNotice);
 useEffect(()=>{const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;};const up=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false;};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 useFrame(()=>{if(!body.current)return;const k=keys.current;const x=(Number(k.d||k.arrowright)-Number(k.a||k.arrowleft))+mobileMove.x;const z=(Number(k.s||k.arrowdown)-Number(k.w||k.arrowup))+mobileMove.y;velocity.current.set(x,0,z);if(velocity.current.lengthSq()>1)velocity.current.normalize();const current=body.current.linvel();body.current.setLinvel({x:velocity.current.x*5.2,y:current.y,z:velocity.current.z*5.2},true);const p=body.current.translation();onPosition(p.x,p.z);if(Math.abs(p.x)>100||Math.abs(p.z)>100){body.current.setTranslation({x:0,y:1.2,z:0},true);setNotice("You returned to the city center.");}});
 return <RigidBody ref={body} colliders={false} position={[0,1.2,2]} enabledRotations={[false,false,false]} linearDamping={8} friction={1}>
  <CapsuleCollider args={[0.55,0.35]}/><group>
   <mesh position={[0,0.35,0]} castShadow><capsuleGeometry args={[0.42,0.72,5,10]}/><meshStandardMaterial color="#252c3a"/></mesh>
   <mesh position={[0,1.15,0]} castShadow><sphereGeometry args={[0.32,20,16]}/><meshStandardMaterial color="#c58c68"/></mesh>
   <mesh position={[0,1.43,0]} castShadow><sphereGeometry args={[0.34,16,10,0,Math.PI*2,0,Math.PI*0.48]}/><meshStandardMaterial color="#20202a"/></mesh>
  </group>
 </RigidBody>;
}