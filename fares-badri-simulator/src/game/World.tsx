import { useMemo } from "react";
import { Color } from "three";
function Building({position,scale,color}:{position:[number,number,number];scale:[number,number,number];color:string}) {
 return <group position={position}><mesh position={[0,scale[1]/2,0]} castShadow receiveShadow><boxGeometry args={scale}/><meshStandardMaterial color={color} roughness={0.82}/></mesh>
 {Array.from({length:Math.max(1,Math.floor(scale[1]/1.6))}).map((_,floor)=>[-1,1].map(side=><mesh key={`${floor}-${side}`} position={[side*scale[0]*0.26,1+floor*1.6,scale[2]/2+0.012]}><planeGeometry args={[0.42,0.58]}/><meshStandardMaterial color="#9ac7db" emissive="#34566b" emissiveIntensity={0.35}/></mesh>))}</group>;
}
function Tree({position}:{position:[number,number,number]}) {return <group position={position}><mesh position={[0,0.65,0]} castShadow><cylinderGeometry args={[0.12,0.18,1.3,7]}/><meshStandardMaterial color="#69452d"/></mesh><mesh position={[0,1.65,0]} castShadow><coneGeometry args={[0.85,2.1,7]}/><meshStandardMaterial color="#285c43"/></mesh></group>;}
export default function World() {
 const buildings=useMemo(()=>{const list:{p:[number,number,number];s:[number,number,number];c:string}[]=[];const colors=["#303b4d","#414b5b","#59606a","#343f50","#4c5663"];for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){if(Math.abs(x)<2&&Math.abs(z)<2)continue;if((x*7+z*11)%3===0)continue;const h=4+(Math.abs(x*13+z*5)%5)*1.65;list.push({p:[x*8,0,z*8],s:[4.2,h,4.2],c:colors[Math.abs(x+z)%colors.length]});}return list;},[]);
 const trees=useMemo(()=>Array.from({length:24},(_,i)=>{const a=i*2.399,r=9+(i%4)*2.5;return [Math.cos(a)*r,0,Math.sin(a)*r] as [number,number,number];}),[]);
 return <><color attach="background" args={["#9ab5c7"]}/><fog attach="fog" args={[new Color("#9ab5c7"),38,115]}/><ambientLight intensity={1.25}/><directionalLight position={[22,35,12]} intensity={2.2} castShadow shadow-mapSize={[2048,2048]}/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.12,0]} receiveShadow><planeGeometry args={[220,220]}/><meshStandardMaterial color="#7b897b"/></mesh>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.06,0]}><planeGeometry args={[9,220]}/><meshStandardMaterial color="#303944"/></mesh><mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.055,0]}><planeGeometry args={[0.16,220]}/><meshStandardMaterial color="#d8c78d"/></mesh>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.05,0]}><planeGeometry args={[220,9]}/><meshStandardMaterial color="#303944"/></mesh><mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.045,0]}><planeGeometry args={[220,0.16]}/><meshStandardMaterial color="#d8c78d"/></mesh>
 {buildings.map((b,i)=><Building key={i} position={b.p} scale={b.s} color={b.c}/>)}{trees.map((p,i)=><Tree key={i} position={p}/>)}
 <group position={[0,0,-5]}><mesh position={[0,0.08,0]}><boxGeometry args={[5,0.16,2.5]}/><meshStandardMaterial color="#b8a58a"/></mesh><mesh position={[0,1.5,0]}><boxGeometry args={[5,3,0.22]}/><meshStandardMaterial color="#182331"/></mesh><mesh position={[0,1.5,0.13]}><planeGeometry args={[4.5,2.5]}/><meshStandardMaterial color="#7650d8" emissive="#3c1c78" emissiveIntensity={0.8}/></mesh></group>
 </>;
}