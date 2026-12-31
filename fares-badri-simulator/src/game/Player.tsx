import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { useGameStore } from "../store/gameStore";
import { Vector3 } from "three";

type Props = { mobileMove: { x: number; y: number }; onPosition: (x: number, z: number) => void };

export default function Player({ mobileMove, onPosition }: Props) {
  const body = useRef<RapierRigidBody>(null);
  const keys = useRef<Record<string, boolean>>({});
  const velocity = useRef(new Vector3());
  const setNotice = useGameStore((state) => state.setNotice);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
      keys.current[key] = true;
    };
    const up = (event: KeyboardEvent) => { keys.current[event.key.toLowerCase()] = false; };
    const clear = () => { keys.current = {}; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useFrame(() => {
    if (!body.current) return;
    const pressed = keys.current;
    const x = Number(pressed.d || pressed.arrowright) - Number(pressed.a || pressed.arrowleft) + mobileMove.x;
    const z = Number(pressed.s || pressed.arrowdown) - Number(pressed.w || pressed.arrowup) + mobileMove.y;
    velocity.current.set(x, 0, z);
    if (velocity.current.lengthSq() > 1) velocity.current.normalize();
    const current = body.current.linvel();
    body.current.setLinvel({ x: velocity.current.x * 5.2, y: current.y, z: velocity.current.z * 5.2 }, true);
    const position = body.current.translation();
    onPosition(position.x, position.z);
    if (Math.abs(position.x) > 100 || Math.abs(position.z) > 100) {
      body.current.setTranslation({ x: 0, y: 0.9, z: 2 }, true);
      body.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      setNotice("You reached the edge of the district and returned to the city center.");
    }
  });

  return (
    <RigidBody ref={body} colliders={false} position={[0, 0.9, 2]} enabledRotations={[false, false, false]} linearDamping={8} friction={1}>
      <CapsuleCollider args={[0.55, 0.35]} />
      <group>
        <mesh position={[0, 0.38, 0]} castShadow>
          <capsuleGeometry args={[0.3, 0.62, 5, 10]} />
          <meshStandardMaterial color="#252c3a" />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.27, 20, 16]} />
          <meshStandardMaterial color="#c58c68" />
        </mesh>
        <mesh position={[0, 1.22, 0]} castShadow>
          <sphereGeometry args={[0.29, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
          <meshStandardMaterial color="#20202a" />
        </mesh>
      </group>
    </RigidBody>
  );
}
