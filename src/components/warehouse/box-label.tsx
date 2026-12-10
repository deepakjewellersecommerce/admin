import { useMemo } from "react";

const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

/** Values for the Code128B character set (ASCII 32–126). */
const code128BValues = (value: string) => {
  const values = [104]; // START B
  for (const char of value) {
    const code = char.charCodeAt(0);
    values.push(code >= 32 && code <= 126 ? code - 32 : 0);
  }
  const checksum =
    values.reduce((sum, current, index) => sum + current * (index === 0 ? 1 : index), 0) % 103;
  values.push(checksum);
  values.push(106); // STOP
  return values;
};

function Code128({ value }: { value: string }) {
  const { bars, width } = useMemo(() => {
    const values = code128BValues(value);
    const modules: boolean[] = [];
    values.forEach((code) => {
      const pattern = CODE128_PATTERNS[code] ?? CODE128_PATTERNS[0];
      let isBar = true;
      for (const digit of pattern) {
        const run = Number(digit);
        for (let i = 0; i < run; i += 1) {
          modules.push(isBar);
        }
        isBar = !isBar;
      }
    });
    // Each symbol starts with a bar; bars are true entries.
    const bars = modules
      .map((isBar, index) => (isBar ? { x: index, w: 1 } : null))
      .filter(Boolean) as Array<{ x: number; w: number }>;
    return { bars, width: modules.length };
  }, [value]);

  const unit = 2;
  const svgWidth = Math.max(120, width * unit);

  return (
    <svg viewBox={`0 0 ${svgWidth} 70`} className="h-16 w-full" role="img" aria-label={`Code128 barcode ${value}`}>
      <rect width={svgWidth} height={70} fill="white" />
      {bars.map((bar, index) => (
        <rect key={index} x={bar.x * unit} y={4} width={bar.w * unit} height={46} fill="black" />
      ))}
      <text x={svgWidth / 2} y={65} textAnchor="middle" fontSize="11" fontFamily="monospace" fill="black">
        {value}
      </text>
    </svg>
  );
}

function pseudoQrModules(value: string, size = 21) {
  let seed = 0;
  for (let i = 0; i < value.length; i += 1) {
    seed = (seed * 31 + value.charCodeAt(i)) >>> 0;
  }
  const modules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const finder = (row: number, col: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        modules[row + r][col + c] = border || center;
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  let state = seed || 1;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder) continue;
      state = (state * 1103515245 + 12345) >>> 0;
      modules[r][c] = ((state >>> 16) & 1) === 1;
    }
  }
  return modules;
}

function QrPreview({ value }: { value: string }) {
  const modules = useMemo(() => pseudoQrModules(value), [value]);
  const size = modules.length;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-24 w-24" role="img" aria-label={`QR code ${value}`}>
      <rect width={size} height={size} fill="white" />
      {modules.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="black" /> : null
        )
      )}
    </svg>
  );
}

type BoxLabelProps = {
  code: string;
  showQr?: boolean;
  compact?: boolean;
};

export function BoxLabel({ code, showQr = true, compact = false }: BoxLabelProps) {
  return (
    <div className={compact ? "flex items-center gap-3 rounded-md border bg-white p-2" : "space-y-2 rounded-lg border bg-white p-4"}>
      {showQr && (
        <div className="shrink-0 rounded border bg-white p-1">
          <QrPreview value={code} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <Code128 value={code} />
      </div>
    </div>
  );
}

export default BoxLabel;
