import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable, { Td } from '../components/DataTable';
import FormulaCard from '../components/FormulaCard';
import Icon from '../components/Icon';
import MatrixTable from '../components/MatrixTable';
import MathText from '../components/MathText';
import { EmptyResult, StaleBanner, WarningBanner } from '../components/Notices';
import { useCalculation } from '../context/CalculationContext';
import { fmt, fmtRaw, sub } from '../utils/format';
import { panel, tabActive, tabIdle } from '../utils/styles';

const TABS = [
  { id: 'pij', label: 'Proporsi (Pᵢⱼ)' },
  { id: 'plog', label: 'Logaritma (Pᵢⱼ × ln Pᵢⱼ)' },
  { id: 'orig', label: 'Matriks Awal (Xᵢⱼ)' },
];

export default function Entropy() {
  const { result, stale, validation, loading, error, runCalculation } = useCalculation();
  const [tab, setTab] = useState('pij');

  const dominant = useMemo(() => {
    if (!result) return -1;
    const w = result.entropy.weights;
    return w.indexOf(Math.max(...w));
  }, [result]);

  if (!result) return <EmptyResult canCalculate={validation.ok} loading={loading} error={error} onCalculate={runCalculation} />;

  const { entropy: ent, input, criteria_weights: cw } = result;
  const alts = input.alternatives;
  const crits = input.criteria;
  const colMax = ent.proportion_matrix[0].map((_, j) => Math.max(...ent.proportion_matrix.map((r) => r[j])));
  const domHead = (j) => (j === dominant ? 'text-cyan-accent' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant');
  const domCell = (j) => (j === dominant ? 'text-cyan-accent' : '');

  return (
    <main className="flex-1 p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">Perhitungan Bobot Metode Entropy</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <MathText>
              {`Penentuan bobot kriteria objektif ($W_j$) berdasarkan tingkat dispersi informasi pada matriks keputusan ($m = ${ent.m}, k = 1/\\ln(${ent.m}) = ${fmt(ent.k)}$).`}
            </MathText>
          </p>
        </div>
        <Link
          to="/topsis"
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded-DEFAULT bg-electric text-light-on-primary shadow-lg shadow-electric/30 hover:scale-[1.02] transition-transform self-start md:self-auto"
        >
          <span className="font-label text-label-lg">Lanjut ke TOPSIS</span>
          <Icon name="arrow_forward" className="text-title-md" />
        </Link>
      </div>

      {stale && <StaleBanner />}
      {result.warnings.map((w) => (
        <WarningBanner key={w}>{w}</WarningBanner>
      ))}

      {/* Formula Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
        <FormulaCard
          title="1. Normalisasi Proporsi (Pᵢⱼ)"
          accent="text-cyan-accent"
          tex={'P_{ij} = \\frac{X_{ij}}{\\sum_{i=1}^{m} X_{ij}}'}
          description="Mengubah setiap elemen matriks menjadi proporsi kolom."
        />
        <FormulaCard
          title="2. Nilai Entropi (Eⱼ)"
          accent="text-violet-accent"
          tex={'E_j = -k \\sum_{i=1}^{m} P_{ij} \\ln(P_{ij})'}
          description="Konstanta $k = 1 / \ln(m)$ menjaga $0 \le E_j \le 1$."
        />
        <FormulaCard
          title="3. Dispersi & Bobot (Dⱼ, Wⱼ)"
          accent="text-benefit"
          tex={'W_j = \\frac{1 - E_j}{\\sum_{j=1}^{n} (1 - E_j)}'}
          description="Variasi data lebih besar menghasilkan bobot $W_j$ lebih tinggi."
        />
      </section>

      {/* Final Weights Summary (Ej, Dj, Wj) */}
      <section className={`p-gutter-lg rounded-xl ${panel} et-surface-in`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Hasil Nilai Entropi (Eⱼ), Dispersi (Dⱼ) &amp; Bobot Akhir (Wⱼ)</h2>
          <span className="font-mono text-label-md text-benefit">∑ Wⱼ = {fmt(ent.weights_sum)}</span>
        </div>
        <DataTable
          caption="Entropy, dispersi, dan bobot per kriteria"
          head={[
            { content: 'Parameter', className: 'text-light-on-surface-variant dark:text-dark-on-surface-variant' },
            ...crits.map((c, j) => ({ content: c.name, className: `text-right ${domHead(j)}` })),
          ]}
        >
          <tr>
            <Td className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Entropy (Eⱼ)</Td>
            {ent.entropy.map((v, j) => (
              <Td key={j} className={`text-right ${domCell(j)}`}>{fmt(v)}</Td>
            ))}
          </tr>
          <tr>
            <Td className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Dispersi (Dⱼ = 1 - Eⱼ)</Td>
            {ent.diversification.map((v, j) => (
              <Td key={j} className={`text-right ${domCell(j)}`}>{fmt(v)}</Td>
            ))}
          </tr>
          <tr className="bg-cyan-accent/10">
            <Td className="font-body font-bold text-body-md text-light-on-surface dark:text-dark-on-surface">Bobot Akhir (Wⱼ)</Td>
            {ent.weights.map((v, j) => (
              <Td key={j} className={`text-right font-bold ${domCell(j)}`}>{fmt(v)}</Td>
            ))}
          </tr>
        </DataTable>
        <p className="mt-gutter-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Bobot ditampilkan 4 desimal; nilai bobot sangat kecil (mis. kriteria homogen) tampil sebagai 0.0000 namun nilai sebenarnya tetap dipakai pada TOPSIS.
        </p>
      </section>

      {/* Interactive Matrix Stage Tabs */}
      <section className={`rounded-xl ${panel} overflow-hidden`}>
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Matriks Tahapan Entropy</h2>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih Matriks Entropy">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={tab === t.id ? tabActive : tabIdle}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'pij' && (
          <MatrixTable
            caption="Matriks proporsi"
            rowLabels={alts}
            colHeads={crits.map((c, j) => `${c.name} (Pᵢ${sub(j + 1)})`)}
            rows={ent.proportion_matrix}
            highlight={(i, j) => (ent.proportion_matrix[i][j] === colMax[j] ? 'text-cyan-accent' : '')}
          />
        )}
        {tab === 'plog' && <MatrixTable caption="Matriks pij ln pij" rowLabels={alts} colHeads={crits.map((c) => c.name)} rows={ent.plogp_matrix} />}
        {tab === 'orig' && <MatrixTable caption="Matriks keputusan awal" rowLabels={alts} colHeads={crits.map((c) => c.name)} rows={ent.decision_matrix} format={fmtRaw} />}
      </section>
    </main>
  );
}
