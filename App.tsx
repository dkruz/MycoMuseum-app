
import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { Canvas, ThreeElements } from '@react-three/fiber';
import { OrbitControls, Billboard, Text, PerspectiveCamera, Environment, Float, MeshDistortMaterial, Html } from '@react-three/drei';
import * as THREE from 'three';
import { generateGenomicData } from './services/genomicEngine';
import { GenomicData, MycoTaxon } from './types';
import DossierModal from './components/DossierModal';
import { 
  Hexagon, RefreshCw, Activity, AlertCircle, Timer, Search, ShieldCheck, HelpCircle, ExternalLink, BookOpen
} from 'lucide-react';

// Extend the JSX namespace to include Three.js elements for React Three Fiber
declare global {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {
      group: ThreeElements['group'];
      mesh: ThreeElements['mesh'];
      line: ThreeElements['line'];
      bufferGeometry: ThreeElements['bufferGeometry'];
      lineBasicMaterial: ThreeElements['lineBasicMaterial'];
      sphereGeometry: ThreeElements['sphereGeometry'];
      meshStandardMaterial: ThreeElements['meshStandardMaterial'];
      ambientLight: ThreeElements['ambientLight'];
      pointLight: ThreeElements['pointLight'];
    }
  }
}

const DEFAULT_DNA = ">Amanita_muscaria_Ref\nATGCGTAACGTTAGCCGTAGCTAGCTAGCATGCTAGCTGATCGATGCTAGCTAGTCGTAGCTGA";

const MycelialLines = ({ neighbors }: { neighbors: MycoTaxon[] }) => {
  const lines = useMemo(() => {
    return neighbors.map(n => {
      const start = new THREE.Vector3(0, 0, 0);
      const end = new THREE.Vector3(n.coordinates.x * 15, n.coordinates.y * 10, n.coordinates.z * 15);
      const mid = new THREE.Vector3().lerpVectors(start, end, 0.5);
      mid.y += 5;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      return curve.getPoints(20);
    });
  }, [neighbors]);

  return (
    <group>
      {lines.map((points, i) => (
        <line key={`line-${i}`}>
          <bufferGeometry attach="geometry" onUpdate={self => self.setFromPoints(points)} />
          <lineBasicMaterial attach="material" color="#a3e635" opacity={0.15} transparent />
        </line>
      ))}
    </group>
  );
};

interface SporeNodeProps {
  taxon: MycoTaxon;
  active: boolean;
  onClick: () => void;
}

const SporeNode: React.FC<SporeNodeProps> = ({ taxon, active, onClick }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <group position={[taxon.coordinates.x * 15, taxon.coordinates.y * 10, taxon.coordinates.z * 15]}>
      <Html center distanceFactor={15}>
        <div className="relative w-12 h-12 pointer-events-none">
          <div className="ping-outer" />
        </div>
      </Html>
      
      {hovered && (
        <Html position={[0, taxon.sporeScale + 3, 0]} center distanceFactor={15}>
          <div className="glass px-3 py-2 rounded-lg border border-lime-400/30 text-[9px] whitespace-nowrap pointer-events-none animate-in fade-in zoom-in duration-200 shadow-xl shadow-black/50">
            <div className="text-lime-400 font-bold uppercase tracking-tighter">Match Prob: {taxon.dnaSimilarity}%</div>
            <div className="text-white/60 lowercase italic">{taxon.region}</div>
          </div>
        </Html>
      )}

      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <mesh 
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
        >
          <sphereGeometry args={[taxon.sporeScale * 0.7, 32, 32]} />
          <MeshDistortMaterial 
            color={taxon.hexColor} 
            emissive={taxon.hexColor} 
            emissiveIntensity={active ? 3 : 0.6}
            distort={0.3} 
            speed={2}
          />
        </mesh>
      </Float>
      <Billboard>
        <Suspense fallback={null}>
          <Text 
            position={[0, taxon.sporeScale + 1.2, 0]} 
            fontSize={active ? 2.5 : 1.8} 
            color="white" 
            outlineWidth={0.05}
            outlineColor="#000000"
          >
            {taxon.speciesName}
          </Text>
        </Suspense>
      </Billboard>
    </group>
  );
};

const TooltipIcon = ({ text }: { text: string }) => (
  <div className="group relative inline-block pointer-events-auto">
    <HelpCircle size={12} className="text-white/40 cursor-help hover:text-lime-400 transition-colors" />
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-[100] w-max max-w-[200px]">
      <div className="glass px-3 py-2 rounded-xl text-[10px] text-white leading-relaxed shadow-2xl border border-white/20 animate-in fade-in zoom-in duration-150">
        {text}
      </div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [data, setData] = useState<GenomicData | null>(null);
  const [activeTaxon, setActiveTaxon] = useState<MycoTaxon | null>(null);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [dnaInput, setDnaInput] = useState(DEFAULT_DNA);
  const [isProcessing, setIsProcessing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<{message: string; detail: string} | null>(null);
  
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      try {
        const selected = await (window as any).aistudio.hasSelectedApiKey();
        setHasKey(selected);
        if (selected) {
          processGenomics(DEFAULT_DNA, "Reference Sample");
        }
      } catch (e) {
        setHasKey(false);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    if (isProcessing) {
      timerRef.current = window.setInterval(() => setElapsed(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setElapsed(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isProcessing]);

  const handleKeySelection = async () => {
    try {
      await (window as any).aistudio.openSelectKey();
      // Assume success due to race condition rules
      setHasKey(true);
      processGenomics(DEFAULT_DNA, "Reference Sample");
    } catch (e) {}
  };

  const processGenomics = async (rawInput: string, label: string = "Manual Query") => {
    if (isProcessing || !rawInput.trim()) return;
    setIsProcessing(true);
    setData(null); 
    setError(null);
    setActiveTaxon(null);
    try {
      const result = await generateGenomicData(rawInput, label);
      setData(result);
    } catch (err: any) {
      const msg = typeof err === 'string' ? err : err.message || "Unknown error";
      if (msg.includes("Requested entity was not found")) {
        setHasKey(false);
      } else {
        setError({
          message: "Engine Error",
          detail: msg
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  if (hasKey === false) {
    return (
      <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center p-6 text-center font-heading overflow-y-auto">
        <div className="glass max-w-lg w-full p-8 md:p-12 rounded-[3rem] border-lime-400/30 flex flex-col items-center gap-8 shadow-[0_0_100px_rgba(163,230,53,0.1)] my-auto">
          <div className="relative">
            <div className="absolute inset-0 bg-lime-400/20 blur-2xl rounded-full animate-pulse" />
            <ShieldCheck size={64} className="text-lime-400 relative z-10" />
          </div>
          
          <div className="space-y-3">
            <h2 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter leading-none">Authentication</h2>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed px-4">
              The <span className="text-white font-bold">MycoMuseum</span> engine requires a private Gemini API Key to diversify genomic sequences.
            </p>
          </div>

          <div className="w-full space-y-4">
            <button 
              onClick={handleKeySelection} 
              className="w-full py-5 bg-lime-400 text-black font-black uppercase tracking-widest rounded-2xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(163,230,53,0.3)] group"
            >
              <Search size={20} className="group-hover:rotate-12 transition-transform" /> 
              Select API Key
            </button>
            
            <div className="pt-6 border-t border-white/10 w-full flex flex-col gap-4">
              <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">New to Gemini API?</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <a 
                  href="https://aistudio.google.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-lime-400/40 hover:bg-white/10 transition-all group"
                >
                  <div className="text-left">
                    <p className="text-[10px] font-black text-lime-400 uppercase tracking-widest">Step 1</p>
                    <p className="text-xs text-white/80">Get Free API Key</p>
                  </div>
                  <ExternalLink size={14} className="text-white/20 group-hover:text-white transition-colors" />
                </a>

                <a 
                  href="https://ai.google.dev/gemini-api/docs/billing" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-lime-400/40 hover:bg-white/10 transition-all group"
                >
                  <div className="text-left">
                    <p className="text-[10px] font-black text-lime-400 uppercase tracking-widest">Step 2</p>
                    <p className="text-xs text-white/80">Billing Info</p>
                  </div>
                  <BookOpen size={14} className="text-white/20 group-hover:text-white transition-colors" />
                </a>
              </div>
            </div>
          </div>

          <p className="text-[9px] text-gray-600 uppercase tracking-widest max-w-[280px] leading-relaxed">
            Your genomic data remains private to your project and uses your personal API quota.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-black text-white font-sans overflow-hidden">
      <div className="absolute inset-0 z-0">
        <Canvas gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
          <PerspectiveCamera makeDefault position={[0, 40, 160]} fov={45} />
          <OrbitControls enableDamping autoRotate={!activeTaxon && !isProcessing} autoRotateSpeed={0.3} maxDistance={400} minDistance={20} />
          <Environment preset="night" />
          <ambientLight intensity={0.1} />
          <pointLight position={[0, 0, 0]} intensity={1.5} color="#a3e635" />
          <Suspense fallback={null}>
            <group>
              <mesh>
                <sphereGeometry args={[1.5, 32, 32]} />
                <meshStandardMaterial color="#ffffff" emissive="#a3e635" emissiveIntensity={1} wireframe />
              </mesh>
              {data && <MycelialLines neighbors={data.neighbors} />}
              {data?.neighbors.map((taxon) => (
                <SporeNode key={taxon.id} taxon={taxon} active={activeTaxon?.id === taxon.id} onClick={() => setActiveTaxon(taxon)} />
              ))}
            </group>
          </Suspense>
        </Canvas>
      </div>

      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col p-8">
        <header className="flex justify-between items-start">
          <div className="pointer-events-auto flex items-center gap-4">
            <div className="w-12 h-12 bg-lime-400 rounded-xl flex items-center justify-center text-black shadow-[0_0_20px_rgba(163,230,53,0.3)]">
              <Hexagon size={24} fill="currentColor" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-heading font-black tracking-tighter uppercase italic text-white leading-none text-shadow">MycoMuseum</h1>
                <TooltipIcon text="Visualizes hypothetical phylogenetic neighbors based on sequence divergence." />
              </div>
              <p className="text-[8px] text-lime-400 font-mono tracking-[0.4em] mt-1 uppercase">Navigator v12.21</p>
            </div>
          </div>
          
          <div className="flex gap-2 relative pointer-events-auto">
            <button 
              onClick={() => setIsTerminalOpen(!isTerminalOpen)} 
              className="glass px-5 py-2 rounded-lg text-[9px] font-bold tracking-widest text-white hover:bg-white hover:text-black transition-all border border-white/10 uppercase"
            >
              {isTerminalOpen ? 'Hide Input' : 'Open Buffer'}
            </button>
          </div>
        </header>

        <div className={`mt-auto mb-8 w-full max-w-[420px] transition-all duration-500 pointer-events-auto ${isTerminalOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'}`}>
          <div className="glass p-7 rounded-[2.5rem] border-t border-white/20 shadow-2xl relative overflow-hidden">
            {isProcessing && <div className="absolute top-0 left-0 h-1 bg-lime-400 w-full animate-pulse shadow-[0_0_100px_rgba(163,230,53,0.1)]" />}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2 text-lime-400 font-bold text-[10px] uppercase tracking-widest">
                <Activity size={14} /> Sequence Input
                <TooltipIcon text="Paste DNA in FASTA format. Diversification mapping correlates evolutionary distance to 3D coordinate space." />
              </div>
              {isProcessing && <div className="text-lime-400 text-[10px] font-mono flex items-center gap-1"><Timer size={12} /> {elapsed}s</div>}
            </div>
            <textarea 
              value={dnaInput}
              onChange={(e) => setDnaInput(e.target.value)}
              className="w-full h-32 bg-black/50 border border-white/5 rounded-2xl p-4 font-mono text-[10px] text-lime-200 outline-none focus:border-lime-400/40 transition-all resize-none block placeholder:text-gray-600"
              spellCheck={false}
              placeholder="Paste genomic sequence (FASTA format)..."
            />
            
            {error && (
              <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl animate-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-2 text-red-400 text-[10px] font-black uppercase mb-1">
                  <AlertCircle size={14} /> {String(error.message)}
                </div>
                <p className="text-red-300/80 text-[10px] leading-relaxed">
                  {String(error.detail)}
                </p>
              </div>
            )}

            <button 
              onClick={() => processGenomics(dnaInput)} 
              disabled={isProcessing || !dnaInput.trim()} 
              className={`mt-5 w-full py-4 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all ${isProcessing ? 'bg-white/5 text-white/20 cursor-not-allowed border border-white/5' : 'bg-lime-400 text-black hover:scale-[1.02] shadow-lg shadow-lime-400/20 active:scale-95'}`}
            >
              {isProcessing ? <RefreshCw className="animate-spin" size={16} /> : <Search size={16} />}
              {isProcessing ? "Diversifying..." : "Diversify Clade"}
            </button>
          </div>
        </div>
      </div>
      <DossierModal taxon={activeTaxon} onClose={() => setActiveTaxon(null)} />
    </div>
  );
};

export default App;
