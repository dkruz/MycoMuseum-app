
import React from 'react';
import { MycoTaxon } from '../types';

interface HotspotProps {
  taxon: MycoTaxon;
  onClick: (taxon: MycoTaxon) => void;
}

const Hotspot: React.FC<HotspotProps> = ({ taxon, onClick }) => {
  const position = `${taxon.coordinates.x}m ${taxon.coordinates.y}m ${taxon.coordinates.z}m`;
  
  return (
    <button
      className="hotspot pulse-active"
      slot={`hotspot-${taxon.id}`}
      data-position={position}
      data-normal="0m 1m 0m"
      onDoubleClick={() => onClick(taxon)}
    >
      <div className="hotspot-annotation font-heading uppercase tracking-widest">
        {taxon.speciesName}
      </div>
    </button>
  );
};

export default Hotspot;
