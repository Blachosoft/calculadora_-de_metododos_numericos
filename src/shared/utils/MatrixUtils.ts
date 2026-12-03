export interface PivotingResult {
    A: number[][];
    b: number[];
    swappedRows: [number, number][]; // [originalIndex, newIndex]
    isDominant: boolean;
}

export class MatrixUtils {
    /**
     * Checks if a matrix is strictly diagonally dominant.
     */
    public static isDiagonallyDominant(A: number[][]): boolean {
        const n = A.length;
        for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let j = 0; j < n; j++) {
                if (i !== j) {
                    sum += Math.abs(A[i][j]);
                }
            }
            if (Math.abs(A[i][i]) <= sum) {
                return false;
            }
        }
        return true;
    }

    /**
     * Attempts to make a matrix diagonally dominant by swapping rows.
     */
    public static makeDiagonallyDominant(matrixA: number[][], vectorB: number[]): PivotingResult {
        const n = matrixA.length;
        const A = matrixA.map(row => [...row]);
        const b = [...vectorB];
        const swappedRows: [number, number][] = [];
        
        const usedRows = new Set<number>();
        const newA: number[][] = Array(n).fill(null);
        const newB: number[] = Array(n).fill(0);
        
        for (let i = 0; i < n; i++) {
            let maxVal = -1;
            let bestCol = -1;
            for (let j = 0; j < n; j++) {
                if (Math.abs(A[i][j]) > maxVal) {
                    maxVal = Math.abs(A[i][j]);
                    bestCol = j;
                }
            }
            
            if (bestCol !== -1 && !usedRows.has(bestCol)) {
                newA[bestCol] = A[i];
                newB[bestCol] = b[i];
                usedRows.add(bestCol);
                if (i !== bestCol) swappedRows.push([i, bestCol]);
            }
        }
        
        for (let i = 0; i < n; i++) {
            if (newA[i] === null) {
                for (let j = 0; j < n; j++) {
                    if (!usedRows.has(j)) {
                        newA[i] = A[j];
                        newB[i] = b[j];
                        usedRows.add(j);
                        break;
                    }
                }
            }
        }

        return {
            A: newA,
            b: newB,
            swappedRows,
            isDominant: this.isDiagonallyDominant(newA)
        };
    }

    public static formatMatrixAsTex(A: number[][], b: number[], highlightDiagonal: boolean = false): string {
        let tex = "\\begin{cases} ";
        const n = A.length;
        for (let i = 0; i < n; i++) {
            let rowTex = "";
            for (let j = 0; j < n; j++) {
                const coeff = A[i][j];
                if (coeff === 0 && j !== i) continue; // Don't skip if it's on diagonal even if zero
                
                const sign = coeff > 0 ? (rowTex === "" ? "" : " + ") : (coeff < 0 ? " - " : (j === i ? (rowTex === "" ? "" : " + ") : ""));
                let val = Math.abs(coeff) === 1 ? "" : Math.abs(coeff).toString();
                if (coeff === 0) val = "0";

                let part = `${val}x_{${j+1}}`;
                if (highlightDiagonal && i === j) {
                    part = `\\color{#7c3aed}{${part}}`;
                }
                rowTex += `${sign}${part}`;
            }
            tex += `${rowTex} &= ${b[i]} \\\\ `;
        }
        tex += "\\end{cases}";
        return tex;
    }

    public static formatIsolationsAsTex(A: number[][], b: number[]): string {
        let tex = "\\begin{aligned} ";
        const n = A.length;
        for (let i = 0; i < n; i++) {
            let numerator = b[i].toString();
            for (let j = 0; j < n; j++) {
                if (i === j) continue;
                const coeff = A[i][j];
                if (coeff === 0) continue;
                const sign = coeff > 0 ? " - " : " + ";
                const val = Math.abs(coeff) === 1 ? "" : Math.abs(coeff).toString();
                numerator += `${sign}${val}x_{${j+1}}`;
            }
            tex += `x_{${i+1}} &= \\frac{${numerator}}{${A[i][i]}} \\\\ `;
        }
        tex += "\\end{aligned}";
        return tex;
    }

    public static formatJacobiIterationAsTex(A: number[][], b: number[], xPrev: number[], i: number): string {
        const n = A.length;
        const fmt = (v: number) => Number(v.toFixed(6)).toString();
        let numerator = b[i].toString();
        let replacedNumerator = b[i].toString();
        
        for (let j = 0; j < n; j++) {
            if (i === j) continue;
            const coeff = A[i][j];
            if (coeff === 0) continue;
            
            const sign = coeff > 0 ? " - " : " + ";
            const val = Math.abs(coeff) === 1 ? "" : Math.abs(coeff).toString();
            numerator += `${sign}${val}x_{${j+1}}^{(k)}`;
            
            const xVal = xPrev[j] < 0 ? `(${fmt(xPrev[j])})` : fmt(xPrev[j]);
            replacedNumerator += `${sign}${val}(${xVal})`;
        }
        
        const result = (b[i] - A[i].reduce((sum, val, idx) => idx !== i ? sum + val * xPrev[idx] : sum, 0)) / A[i][i];
        
        return `x_{${i+1}}^{(k+1)} = \\frac{${numerator}}{${A[i][i]}} = \\frac{${replacedNumerator}}{${A[i][i]}} = ${fmt(result)}`;
    }

    public static formatGaussSeidelIterationAsTex(A: number[][], b: number[], xPrev: number[], xCurr: number[], i: number): string {
        const n = A.length;
        const fmt = (v: number) => Number(v.toFixed(6)).toString();
        let numerator = b[i].toString();
        let replacedNumerator = b[i].toString();
        
        for (let j = 0; j < n; j++) {
            if (i === j) continue;
            const coeff = A[i][j];
            if (coeff === 0) continue;
            
            const sign = coeff > 0 ? " - " : " + ";
            const val = Math.abs(coeff) === 1 ? "" : Math.abs(coeff).toString();
            
            const isUpdated = j < i;
            numerator += `${sign}${val}x_{${j+1}}^{(${isUpdated ? 'k+1' : 'k'})}`;
            
            const xValUsed = isUpdated ? xCurr[j] : xPrev[j];
            const formattedVal = xValUsed < 0 ? `(${fmt(xValUsed)})` : fmt(xValUsed);
            replacedNumerator += `${sign}${val}(${formattedVal})`;
        }
        
        const result = xCurr[i];
        return `x_{${i+1}}^{(k+1)} = \\frac{${numerator}}{${A[i][i]}} = \\frac{${replacedNumerator}}{${A[i][i]}} = ${fmt(result)}`;
    }

}
