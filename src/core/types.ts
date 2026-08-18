// Surface Code Types & Models

export type PauliType = 'I' | 'X' | 'Y' | 'Z';

export interface DataQubit {
  id: string;
  row: number;
  col: number;
  x: number; // Normalized UI coordinate [0, 1]
  y: number; // Normalized UI coordinate [0, 1]
  // Injected initial error
  errorX: boolean;
  errorZ: boolean;
  // Player's applied correction
  correctionX: boolean;
  correctionZ: boolean;
  // Net effective error = error ^ correction
  isDefective?: boolean; // For gimmick levels
}

export type StabilizerType = 'X' | 'Z'; // X-stabilizer detects Z-error; Z-stabilizer detects X-error

export interface Stabilizer {
  id: string;
  type: StabilizerType;
  row: number; // Plaquette coordinate
  col: number;
  x: number;   // Center UI coordinate [0, 1]
  y: number;
  dataQubitIds: string[]; // Neighboring data qubits (up to 4, or 2 on boundary)
  color: string;
  // Current measurement syndrome: true means -1 (Defect / Anyon excited), false means +1 (Ground state)
  isDefect: boolean;
}

export interface QubitEdge {
  id: string;
  qubitAId: string;
  qubitBId: string;
  stabilizerId?: string;
}

export interface GameLevel {
  id: string;
  title: string;
  description: string;
  hint?: string;
  distance: number; // Code distance d (e.g. 3, 5, 7)
  errorTypeAllowed: 'X' | 'Z' | 'BOTH';
  // Pre-configured errors or generator config
  initialErrors?: {
    row: number;
    col: number;
    type: 'X' | 'Z' | 'Y';
  }[];
  randomErrorCount?: number;
  maxMoves?: number;
  defectiveQubits?: { row: number; col: number }[];
}

export interface GameResult {
  isCleared: boolean;
  syndromesCleared: boolean;
  hasLogicalError: boolean;
  logicalXFlipped: boolean;
  logicalZFlipped: boolean;
  correctionCount: number;
  message: string;
}
