
import React, { useState } from 'react';
import { MycoTaxon } from '../types';
import { X, ExternalLink, Dna, MapPin, Layers, CheckCircle } from 'lucide-react';

interface DossierModalProps {
  taxon: MycoTaxon | null;
  onClose: () => void;
}

const DossierModal: React.FC<DossierModalProps> = ({ taxon, onClose }) => {
  const [exported, setExported] = useState(false);

  if (!taxon) return null;

  const handleExport = () => {
    const data = `
MYCOMUSEUM GENOMIC DATA SHEET
-----------------------------
SPECIMEN: ${taxon.speciesName}
COMMON NAME: ${taxon.commonName}
REGION: ${taxon.region}
DNA SIMILARITY: ${taxon.dnaSimilarity}%
BIO-NICHE: ${taxon.ecologicalDepth}
CLADE DESCRIPTION: ${taxon.cladeDescription}

COORDINATES: X:${taxon.coordinates.x}, Y:${taxon.coordinates.y}, Z:${taxon.coordinates.z}
SPORE SCALE: ${taxon.sporeScale}
PHENOTYPIC COLOR: ${taxon.hexColor}

TIMESTAMP: ${new Date().toISOString()}
-----------------------------
END OF SEQUENCE DATA
    `.trim();

    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${taxon.speciesName.replace(/\s+/g, '_')}_Samples.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExported(true);
    setTimeout(() => setExported(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end p-8 pointer-events-none overflow-hidden">
      <div 
        className="glass pointer-events-auto w-full max-w-md h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-[2.5rem] p-10 flex flex-col gap-8 shadow-2xl border-l-8 border-lime-400 relative"
        style={{ animation: 'slideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <span className="text-lime-400 font-heading text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">Genomic Dossier</span>
            <h2 className="text-4xl font-heading font-black text-white leading-tight italic tracking-tighter uppercase">
              {taxon.speciesName}
            </h2>
            <p className="text-gray-400 italic text-xl mt-1 opacity-80">{taxon.commonName}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-full hover:bg-white/10 transition-all text-gray-400 hover:text-white"
          >
            <X className="w-7 h-7" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <div className="bg-white/5 rounded-3xl p-5 border border-white/10 flex flex-col gap-2 group hover:border-lime-400/30 transition-colors">
            <div className="flex items-center gap-2 text-lime-400">
              <Dna size={16} />
              <span className="text-[10px] uppercase tracking-widest font-black">DNA Match</span>
            </div>
            <span className="text-3xl font-heading font-black text-white">{taxon.dnaSimilarity}%</span>
          </div>
          <div className="bg-white/5 rounded-3xl p-5 border border-white/10 flex flex-col gap-2 group hover:border-lime-400/30 transition-colors">
            <div className="flex items-center gap-2 text-lime-400">
              <Layers size={16} />
              <span className="text-[10px] uppercase tracking-widest font-black">Bio-Niche</span>
            </div>
            <span className="text-xl font-heading font-black text-white truncate">{taxon.ecologicalDepth}</span>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-start gap-4 text-gray-300">
            <div className="p-2 bg-lime-400/10 rounded-lg">
              <MapPin size={20} className="text-lime-400" />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Regional Origin</p>
              <span className="text-white font-semibold text-lg">{taxon.region}</span>
            </div>
          </div>
          
          <div className="p-6 bg-white/5 rounded-3xl border border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-lime-400 opacity-20" />
            <p className="text-gray-400 text-sm leading-relaxed italic relative z-10">
              "{taxon.cladeDescription}"
            </p>
          </div>
        </div>

        <button 
          onClick={handleExport}
          className={`mt-auto w-full py-5 rounded-2xl flex items-center justify-center gap-3 transition-all uppercase tracking-[0.2em] font-black text-xs shadow-xl ${
            exported 
            ? 'bg-green-500 text-white shadow-green-500/20' 
            : 'bg-lime-400 hover:bg-white text-black shadow-lime-400/20 active:scale-[0.98]'
          }`}
        >
          {exported ? (
            <>Samples Extracted <CheckCircle size={20} /></>
          ) : (
            <>Extract Bio-Samples <ExternalLink size={20} /></>
          )}
        </button>
        
        <style>{`
          @keyframes slideIn {
            from { transform: translateX(50px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}</style>
      </div>
    </div>
  );
};

export default DossierModal;