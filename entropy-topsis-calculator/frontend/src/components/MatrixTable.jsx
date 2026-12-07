import DataTable, { Td } from './DataTable';
import { fmt } from '../utils/format';

/**
 * Tabel matriks (baris = alternatif, kolom = kriteria).
 * colHeads: string[] — rows: number[][] — highlight(i, j) → className tambahan (opsional).
 */
export default function MatrixTable({ rowLabels, colHeads, rows, highlight, caption, format = fmt, firstHead = 'Alternatif' }) {
  const head = [{ content: firstHead }, ...colHeads.map((c) => ({ content: c, className: 'text-right' }))];
  return (
    <DataTable head={head} caption={caption}>
      {rows.map((row, i) => (
        <tr key={rowLabels[i] + i}>
          <Td className="font-body">{rowLabels[i]}</Td>
          {row.map((v, j) => (
            <Td key={j} className={`text-right ${highlight?.(i, j) ?? ''}`}>
              {format(v)}
            </Td>
          ))}
        </tr>
      ))}
    </DataTable>
  );
}
