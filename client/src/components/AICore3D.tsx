import { useRef, useMemo, useState, useEffect } from 'react';

// Lazy-load Three.js components
let Canvas: any, useFrame: any, OrbitControls: any, Sphere: any, MeshDistortMaterial: any, Stars: any;
let THREE: any;

function CoreSphere() {
  const meshRef = useRef<any>(null);

  useFrame((state: any) => {
    if (meshRef.current) {
      const time = state.clock.getElapsedTime();
      meshRef.current.rotation.x = time * 0.15;
      meshRef.current.rotation.y = time * 0.25;
      
      const mouseX = state.mouse.x * 0.4;
      const mouseY = state.mouse.y * 0.4;
      meshRef.current.rotation.x += mouseY;
      meshRef.current.rotation.y += mouseX;
    }
  });

  return (
    <Sphere args={[1, 100, 100]} ref={meshRef} scale={2.4}>
      <MeshDistortMaterial
        color="#00E5FF"
        attach="material"
        distort={0.35}
        speed={1.8}
        roughness={0.15}
        metalness={0.9}
        wireframe
        transparent
        opacity={0.5}
      />
    </Sphere>
  );
}

function OuterShell() {
  const meshRef = useRef<any>(null);

  useFrame((state: any) => {
    if (meshRef.current) {
      const time = state.clock.getElapsedTime();
      meshRef.current.rotation.x = -time * 0.08;
      meshRef.current.rotation.z = time * 0.12;
    }
  });

  return (
    <Sphere args={[1, 48, 48]} ref={meshRef} scale={3.0}>
      <MeshDistortMaterial
        color="#0088AA"
        attach="material"
        distort={0.15}
        speed={0.8}
        roughness={0.3}
        metalness={0.7}
        wireframe
        transparent
        opacity={0.12}
      />
    </Sphere>
  );
}

function InnerCore() {
  const meshRef = useRef<any>(null);

  useFrame((state: any) => {
    if (meshRef.current) {
      const t = state.clock.getElapsedTime();
      const mouseIntensity = Math.sqrt(state.mouse.x ** 2 + state.mouse.y ** 2);
      const pulseSpeed = 2.5 + mouseIntensity * 4;
      
      meshRef.current.scale.setScalar(1 + Math.sin(t * pulseSpeed) * (0.08 + mouseIntensity * 0.04));
      meshRef.current.rotation.x = state.mouse.y * 0.3;
      meshRef.current.rotation.y = state.mouse.x * 0.3;
    }
  });

  return (
    <Sphere args={[0.7, 48, 48]} ref={meshRef}>
      <meshStandardMaterial
        color="#00BFFF"
        emissive="#00F0FF"
        emissiveIntensity={2.5}
        roughness={0.05}
        metalness={1}
      />
    </Sphere>
  );
}

function EnergyRing({ radius, speed, tilt }: { radius: number; speed: number; tilt: number }) {
  const ringRef = useRef<any>(null);

  useFrame((state: any) => {
    if (ringRef.current) {
      const t = state.clock.getElapsedTime();
      ringRef.current.rotation.z = t * speed;
    }
  });

  return (
    <mesh ref={ringRef} rotation={[tilt, 0, 0]}>
      <torusGeometry args={[radius, 0.008, 8, 128]} />
      <meshBasicMaterial color="#00F0FF" transparent opacity={0.25} />
    </mesh>
  );
}

function ParticleField() {
  const count = 300;
  const meshRef = useRef<any>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      const t = Math.random() * 100;
      const factor = 15 + Math.random() * 80;
      const speed = 0.005 + Math.random() / 300;
      const xFactor = -40 + Math.random() * 80;
      const yFactor = -40 + Math.random() * 80;
      const zFactor = -40 + Math.random() * 80;
      temp.push({ t, factor, speed, xFactor, yFactor, zFactor, mx: 0, my: 0 });
    }
    return temp;
  }, [count]);

  useFrame((state: any) => {
    if (!meshRef.current) return;
    
    particles.forEach((particle, i) => {
      let { t, factor, speed, xFactor, yFactor, zFactor } = particle;
      t = particle.t += speed / 2;
      const a = Math.cos(t) + Math.sin(t * 1) / 10;
      const b = Math.sin(t) + Math.cos(t * 2) / 10;
      const s = Math.cos(t);
      
      dummy.position.set(
        (particle.mx / 10) * a + xFactor + Math.cos((t / 10) * factor) + (Math.sin(t * 1) * factor) / 10,
        (particle.my / 10) * b + yFactor + Math.sin((t / 10) * factor) + (Math.cos(t * 2) * factor) / 10,
        (particle.my / 10) * b + zFactor + Math.cos((t / 10) * factor) + (Math.sin(t * 3) * factor) / 10
      );
      dummy.scale.set(s * 0.8, s * 0.8, s * 0.8);
      dummy.rotation.set(s * 5, s * 5, s * 5);
      dummy.updateMatrix();
      
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[0.04, 0]} />
      <meshPhongMaterial color="#00F0FF" emissive="#00E5FF" emissiveIntensity={0.5} transparent opacity={0.7} />
    </instancedMesh>
  );
}

function ThreeScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.5], fov: 42 }}
      gl={{ alpha: true, antialias: true }}
      style={{ background: 'transparent' }}
      onCreated={({ gl }: any) => {
        gl.setClearColor(0x000000, 0);
      }}
    >
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={1.2} color="#00F0FF" />
      <pointLight position={[-10, -10, -10]} intensity={0.4} color="#0088FF" />
      <pointLight position={[0, 5, -5]} intensity={0.3} color="#00BFFF" />
      
      <OuterShell />
      <CoreSphere />
      <InnerCore />
      
      <EnergyRing radius={2.7} speed={0.3} tilt={Math.PI / 3} />
      <EnergyRing radius={2.9} speed={-0.2} tilt={Math.PI / 2.2} />
      <EnergyRing radius={3.1} speed={0.15} tilt={Math.PI / 4} />
      
      <ParticleField />
      <Stars radius={120} depth={60} count={4000} factor={3} saturation={0} fade speed={0.8} />
      
      <OrbitControls 
        enableZoom={false} 
        enablePan={false}
        autoRotate 
        autoRotateSpeed={0.4}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 3}
      />
    </Canvas>
  );
}

/** CSS-only fallback when WebGL is not available */
function FallbackCore() {
  return (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center overflow-hidden">
      {/* Radial glow */}
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at center, rgba(0, 240, 255, 0.08) 0%, rgba(0, 100, 200, 0.03) 40%, transparent 70%)',
      }} />
      
      {/* Animated rings */}
      <div className="absolute w-[70%] h-[70%] rounded-full border border-cyan-500/20 animate-[spin_20s_linear_infinite]"
        style={{ filter: 'drop-shadow(0 0 6px rgba(0, 240, 255, 0.3))' }}
      />
      <div className="absolute w-[55%] h-[55%] rounded-full border-2 border-cyan-400/15 border-t-cyan-400/40 animate-[spin_12s_linear_infinite_reverse]"
        style={{ filter: 'drop-shadow(0 0 4px rgba(0, 240, 255, 0.2))' }}
      />
      <div className="absolute w-[40%] h-[40%] rounded-full border border-dashed border-cyan-300/10 animate-[spin_30s_linear_infinite]" />
      <div className="absolute w-[25%] h-[25%] rounded-full border-2 border-cyan-500/10 animate-pulse" />
      
      {/* Core glow */}
      <div className="absolute w-[15%] h-[15%] rounded-full animate-pulse"
        style={{
          background: 'radial-gradient(circle, rgba(0, 240, 255, 0.6) 0%, rgba(0, 191, 255, 0.3) 50%, transparent 100%)',
          boxShadow: '0 0 60px rgba(0, 240, 255, 0.3), 0 0 120px rgba(0, 191, 255, 0.1)',
        }}
      />
      
      {/* Particle dots */}
      {Array.from({ length: 30 }).map((_, i) => {
        const angle = (i / 30) * Math.PI * 2;
        const radius = 30 + Math.random() * 20;
        return (
          <div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-cyan-400/40 animate-pulse"
            style={{
              left: `${50 + radius * Math.cos(angle)}%`,
              top: `${50 + radius * Math.sin(angle)}%`,
              animationDelay: `${i * 0.15}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        );
      })}
      
      {/* Star field */}
      {Array.from({ length: 50 }).map((_, i) => (
        <div
          key={`star-${i}`}
          className="absolute w-0.5 h-0.5 rounded-full bg-white/20 animate-pulse"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${3 + Math.random() * 4}s`,
          }}
        />
      ))}
    </div>
  );
}

export function AICore3D() {
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);
  const [threeLoaded, setThreeLoaded] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    // Check WebGL availability with a more thorough test
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (gl && !gl.isContextLost()) {
        // Try to actually compile a shader to verify GPU works
        const shader = gl.createShader(gl.VERTEX_SHADER);
        if (shader) {
          gl.shaderSource(shader, 'void main() { gl_Position = vec4(0.0); }');
          gl.compileShader(shader);
          const success = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
          gl.deleteShader(shader);
          if (success && !gl.isContextLost()) {
            setWebglAvailable(true);
            // Dynamically import Three.js modules
            Promise.all([
              import('@react-three/fiber'),
              import('@react-three/drei'),
              import('three'),
            ]).then(([fiber, drei, three]) => {
              Canvas = fiber.Canvas;
              useFrame = fiber.useFrame;
              OrbitControls = drei.OrbitControls;
              Sphere = drei.Sphere;
              MeshDistortMaterial = drei.MeshDistortMaterial;
              Stars = drei.Stars;
              THREE = three;
              setThreeLoaded(true);
            }).catch(() => {
              setWebglAvailable(false);
            });
          } else {
            setWebglAvailable(false);
          }
        } else {
          setWebglAvailable(false);
        }
      } else {
        setWebglAvailable(false);
      }
    } catch {
      setWebglAvailable(false);
    }
  }, []);

  // Listen for WebGL context loss on any canvas
  useEffect(() => {
    const handleContextLost = () => setContextLost(true);
    window.addEventListener('webglcontextlost', handleContextLost, true);
    return () => window.removeEventListener('webglcontextlost', handleContextLost, true);
  }, []);

  const showFallback = webglAvailable === false || webglAvailable === null || contextLost;

  return (
    <div className="w-full h-full absolute inset-0 z-0" style={{ background: 'transparent' }}>
      {showFallback && <FallbackCore />}
      {!showFallback && threeLoaded && <ThreeScene />}
    </div>
  );
}
