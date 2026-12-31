import { Canvas, useFrame } from "@react-three/fiber";
import { Physics, RigidBody, CuboidCollider } from "@react-three/rapier";
import { Suspense, useRef, type MutableRefObject } from "react";
import { Vector3 } from "three";
import World from "./World";
import Player from "./Player";
function FollowCamera({target}:{target:MutableRefObject<Vector3>}) {
 const cameraTarget=useRef(new Vector3());
 useFrame(({camera},delta)=>{const desired=target.current.clone().add(new Vector3(0,5.2,8.5));camera.position.lerp(desired,1-Math.pow(0.001,delta));cameraTarget.current.lerp(target.current.clone().add(new Vector3(0,1,0)),1-Math.pow(0.001,delta));camera.lookAt(cameraTarget.current);});
 return null;
}
export default function GameCanvas({mobileMove}:{mobileMove:{x:number;y:number}}) {
 const target=useRef(new Vector3(0,1,2));
 return <Canvas shadows camera={{position:[0,6,11],fov:55}} dpr={[1,1.6]} gl={{antialias:true,powerPreference:"high-performance"}}>
  <Suspense fallback={null}><World/><Physics gravity={[0,-9.81,0]}>
   <Player mobileMove={mobileMove} onPosition={(x,z)=>target.current.set(x,1,z)}/>
   <RigidBody type="fixed" colliders={false}><CuboidCollider args={[110,0.15,110]} position={[0,-0.15,0]}/></RigidBody>
  </Physics><FollowCamera target={target}/></Suspense>
 </Canvas>;
}