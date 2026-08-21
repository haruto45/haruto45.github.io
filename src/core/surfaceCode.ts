import type { DataQubit, Stabilizer, GameResult } from './types';

export class SurfaceCodeLattice {
  public distance: number;
  public dataQubits: Map<string, DataQubit> = new Map();
  public stabilizers: Map<string, Stabilizer> = new Map();

  constructor(distance: number = 3) {
    if (distance % 2 === 0 || distance < 3) {
      throw new Error("Code distance d must be an odd integer >= 3");
    }
    this.distance = distance;
    this.buildLattice();
  }

  public getQubitId(row: number, col: number): string {
    return `q_${row}_${col}`;
  }

  public getStabilizerId(row: number, col: number): string {
    return `s_${row}_${col}`;
  }

  private buildLattice() {
    this.dataQubits.clear();
    this.stabilizers.clear();
    const d = this.distance;

    // 1. Create d x d Data Qubits
    for (let r = 0; r < d; r++) {
      for (let c = 0; c < d; c++) {
        const id = this.getQubitId(r, c);
        // Coordinate in [0, 1] space with padding
        const pad = 0.15;
        const span = 1.0 - 2 * pad;
        const x = pad + (c / (d - 1)) * span;
        const y = pad + (r / (d - 1)) * span;

        this.dataQubits.set(id, {
          id,
          row: r,
          col: c,
          x,
          y,
          errorX: false,
          errorZ: false,
          correctionX: false,
          correctionZ: false,
        });
      }
    }

    // 2. Create Stabilizers for Rotated Surface Code
    // Stabilizers sit in between data qubits: plaquette coordinates (r, c) where r in 0..d, c in 0..d
    // In standard rotated code:
    // Plaquette at (r+0.5, c+0.5) has type:
    // If (r + c) % 2 === 0: Z-stabilizer (green/cyan)
    // If (r + c) % 2 === 1: X-stabilizer (blue/indigo)
    for (let r = 0; r < d + 1; r++) {
      for (let c = 0; c < d + 1; c++) {
        // Data qubits around this plaquette:
        // Top-Left: (r-1, c-1), Top-Right: (r-1, c), Bottom-Left: (r, c-1), Bottom-Right: (r, c)
        const candidates = [
          { r: r - 1, c: c - 1 },
          { r: r - 1, c: c },
          { r: r, c: c - 1 },
          { r: r, c: c },
        ];

        const validQubits = candidates.filter(
          p => p.r >= 0 && p.r < d && p.c >= 0 && p.c < d
        );

        // Stabilizer exists if it touches 2 or 4 qubits (boundary or interior)
        if (validQubits.length === 2 || validQubits.length === 4) {
          const isZ = (r + c) % 2 === 0;
          const type = isZ ? 'Z' : 'X';

          // For rotated code standard boundaries:
          // Top & Bottom boundary (r=0 or r=d) are Z-boundaries (touching 2 horizontal qubits)
          // Left & Right boundary (c=0 or c=d) are X-boundaries (touching 2 vertical qubits)
          if (validQubits.length === 2) {
            const [q1, q2] = validQubits;
            const isHorizontal = q1.r === q2.r;
            const isVertical = q1.c === q2.c;

            // Z stabilizers on horizontal boundaries (top/bottom)
            if (type === 'Z' && !isHorizontal) continue;
            // X stabilizers on vertical boundaries (left/right)
            if (type === 'X' && !isVertical) continue;
          }

          // Compute average coordinate for stabilizer center
          let avgX = 0;
          let avgY = 0;
          const qIds: string[] = [];

          validQubits.forEach(p => {
            const q = this.dataQubits.get(this.getQubitId(p.r, p.c))!;
            avgX += q.x;
            avgY += q.y;
            qIds.push(q.id);
          });
          avgX /= validQubits.length;
          avgY /= validQubits.length;

          // If boundary 2-qubit, push center slightly outward for better visual aesthetic
          if (validQubits.length === 2) {
            if (r === 0) avgY -= 0.05;
            else if (r === d) avgY += 0.05;
            else if (c === 0) avgX -= 0.05;
            else if (c === d) avgX += 0.05;
          }

          const id = this.getStabilizerId(r, c);
          this.stabilizers.set(id, {
            id,
            type,
            row: r,
            col: c,
            x: avgX,
            y: avgY,
            dataQubitIds: qIds,
            color: type === 'Z' ? '#10b981' : '#3b82f6', // Z is Green/Emerald, X is Blue
            isDefect: false,
          });
        }
      }
    }

    this.recalculateSyndromes();
  }

  // Inject initial errors
  public injectError(row: number, col: number, type: 'X' | 'Z' | 'Y') {
    const q = this.dataQubits.get(this.getQubitId(row, col));
    if (!q) return;
    if (type === 'X' || type === 'Y') q.errorX = !q.errorX;
    if (type === 'Z' || type === 'Y') q.errorZ = !q.errorZ;
    this.recalculateSyndromes();
  }

  // Toggle player correction on a data qubit
  public toggleCorrection(row: number, col: number, type: 'X' | 'Z') {
    const q = this.dataQubits.get(this.getQubitId(row, col));
    if (!q || q.isDefective) return;
    if (type === 'X') q.correctionX = !q.correctionX;
    if (type === 'Z') q.correctionZ = !q.correctionZ;
    this.recalculateSyndromes();
  }

  // Clear all player corrections
  public clearCorrections() {
    this.dataQubits.forEach(q => {
      q.correctionX = false;
      q.correctionZ = false;
    });
    this.recalculateSyndromes();
  }

  // Reset entire lattice
  public resetErrorsAndCorrections() {
    this.dataQubits.forEach(q => {
      q.errorX = false;
      q.errorZ = false;
      q.correctionX = false;
      q.correctionZ = false;
    });
    this.recalculateSyndromes();
  }

  // Recalculate syndromes based on net error: E_net = Error ^ Correction
  public recalculateSyndromes(): { newlyResolved: string[]; activeDefects: string[] } {
    const newlyResolved: string[] = [];
    const activeDefects: string[] = [];

    this.stabilizers.forEach(stab => {
      let parity = false;

      stab.dataQubitIds.forEach(qId => {
        const q = this.dataQubits.get(qId);
        if (!q) return;
        // Z-stabilizer detects net X errors
        if (stab.type === 'Z') {
          const netX = q.errorX !== q.correctionX;
          if (netX) parity = !parity;
        }
        // X-stabilizer detects net Z errors
        else if (stab.type === 'X') {
          const netZ = q.errorZ !== q.correctionZ;
          if (netZ) parity = !parity;
        }
      });

      const wasDefect = stab.isDefect;
      stab.isDefect = parity;

      if (wasDefect && !stab.isDefect) {
        newlyResolved.push(stab.id);
      }
      if (stab.isDefect) {
        activeDefects.push(stab.id);
      }
    });

    return { newlyResolved, activeDefects };
  }

  // Evaluate victory / logical error
  public evaluateResult(): GameResult {
    this.recalculateSyndromes();
    const d = this.distance;

    // Check if any syndromes remain active
    let activeDefectsCount = 0;
    this.stabilizers.forEach(s => {
      if (s.isDefect) activeDefectsCount++;
    });

    const syndromesCleared = activeDefectsCount === 0;

    // Count total applied corrections
    let correctionCount = 0;
    this.dataQubits.forEach(q => {
      if (q.correctionX) correctionCount++;
      if (q.correctionZ) correctionCount++;
    });

    // Check Logical X (X_L): Left to Right chain
    // In Rotated code, X_L is a product of X on any vertical or diagonal path connecting left to right.
    // When syndromes are 0, evaluating row 0 (or any row) gives the homology class of X_L.
    let logicalXFlipped = false;
    for (let c = 0; c < d; c++) {
      const q = this.dataQubits.get(this.getQubitId(0, c));
      if (q && (q.errorX !== q.correctionX)) {
        logicalXFlipped = !logicalXFlipped;
      }
    }

    // Check Logical Z (Z_L): Top to Bottom chain
    // When syndromes are 0, evaluating col 0 gives the homology class of Z_L.
    let logicalZFlipped = false;
    for (let r = 0; r < d; r++) {
      const q = this.dataQubits.get(this.getQubitId(r, 0));
      if (q && (q.errorZ !== q.correctionZ)) {
        logicalZFlipped = !logicalZFlipped;
      }
    }

    const hasLogicalError = logicalXFlipped || logicalZFlipped;
    const isCleared = syndromesCleared && !hasLogicalError;

    let message = "";
    if (isCleared) {
      message = "✨ 完璧！ 論理量子ビットの状態を保護してエラーを完全訂正しました。";
    } else if (syndromesCleared && hasLogicalError) {
      message = "⚠️ 論理エラー発生！ シンドロームは消えましたが、誤った境界を結んでエラーが起きてしまいました！";
    } else {
      message = `未解消のシンドロームが ${activeDefectsCount} 個残っています。`;
    }

    return {
      isCleared,
      syndromesCleared,
      hasLogicalError,
      logicalXFlipped,
      logicalZFlipped,
      correctionCount,
      message,
    };
  }
}
