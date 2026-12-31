import { useRef } from "react";
import { ArrowUp,ArrowDown,ArrowLeft,ArrowRight } from "lucide-react";
export default function MobileControls({onMove}:{onMove:(v:{x:number;y:number})=>void}) {
 const active=useRef(new Set<string>());
 const update=(key:string,pressed:boolean)=>{if(pressed)active.current.add(key);else active.current.delete(key);onMove({x:Number(active.current.has("right"))-Number(active.current.has("left")),y:Number(active.current.has("down"))-Number(active.current.has("up"))});};
 const control=(key:string,Icon:typeof ArrowUp)=><button key={key} className="dpad-key" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);update(key,true);}} onPointerUp={()=>update(key,false)} onPointerCancel={()=>update(key,false)} onLostPointerCapture={()=>update(key,false)}><Icon size={20}/></button>;
 return <div className="mobile-controls"><div className="dpad">{control("up",ArrowUp)}<div>{control("left",ArrowLeft)}{control("down",ArrowDown)}{control("right",ArrowRight)}</div></div></div>;
}