
export interface MycoTaxon {
  id: string;
  speciesName: string;
  commonName: string;
  region: string;
  dnaSimilarity: number;
  ecologicalDepth: string;
  cladeDescription: string;
  hexColor: string; // Phenotypic cap color
  sporeScale: number; // Based on real-world spore size metrics
  coordinates: {
    x: number;
    y: number;
    z: number;
  };
}

export interface GenomicData {
  primarySequence: string;
  neighbors: MycoTaxon[];
}
