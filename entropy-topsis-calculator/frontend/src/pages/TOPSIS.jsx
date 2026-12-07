import { useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable, { Td } from '../components/DataTable';
import Icon from '../components/Icon';
import MatrixTable from '../components/MatrixTable';
import MathText from '../components/MathText';
import { EmptyResult, StaleBanner } from '../components/Notices';
import { useCalculation } from '../context/CalculationContext';
import { fmt, shortName, sub } from '../utils/format';
import { panel, tabActive, tabIdle } from '../utils/styles';

const TABS = [
  { id: 'weighted', label: 'Matriks Terbobot (Yᵢⱼ)' },
  { id: 'norm', label: 'Normalisasi Vektor (Rᵢⱼ)' },
];

const IDEAL_CELL =
  'p-2 rounded-DEFAULT bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-lowest/80 border';

function IdealCard({ tone, title, rule, names, values }) {
  const cls =
    tone === 'benefit'
      ? { card: 'bg-benefit/10 border-benefit/40', text: 'text-benefit', cell: 'border-benefit/30' }
      : { card: 'bg-cost/10 border-cost/40', text: 'text-cost', cell: 'border-cost/30' };
  return (
    <article className={`p-gutter-lg rounded-xl ${cls.card} border backdrop-blur-xl flex flex-col gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className={`font-title text-title-lg ${cls.text}`}>{title}</h2>
        <span className={`font-mono text-label-md ${cls.text}`}>{rule}</span>
      </div>
      <div className="grid gap-2 font-mono text-mono-md tabular-nums text-center" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(5.5rem, 1fr))' }}>
        {values.map((v, j) => (
          <div key={j} className={`${IDEAL_CELL} ${cls.cell}`} title={names[j]}>
            <span className="block text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{shortName(names[j])}</span>
            {fmt(v)}
          </div>
        ))}
      </div>
    </article>
  );
}

export default function TOPSIS() {
  const { result, stale, validation, loading, error, runCalculation } = useCalculation();
  const [tab, setTab] = useState('weighted');

  if (!result) return <EmptyResult canCalculate={validation.ok} loading={loading} error={error} onCalculate={runCalculation} />;

  const { topsis: top, input } = result;
  const alts = input.alternatives;
  const crits = input.criteria;
  const names = crits.map((c) => c.name);
  const bestIdx = result.best_alternative.alternative_index;
  const yMin = top.weighted_matrix[0].map((_, j) => Math.min(...top.weighted_matrix.map((r) => r[j])));

  return (
    <main className="flex-1 p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">Perhitungan Metode TOPSIS</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <MathText>
              Normalisasi vektor Euclidean, pembobotan dengan $W_j$ dari Entropy, penentuan solusi ideal ($A^+, A^-$), jarak ($D^+, D^-$), dan nilai preferensi ($V_i$).
            </MathText>
          </p>
        </div>
        <Link
          to="/results"
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded-DEFAULT bg-electric text-light-on-primary shadow-lg shadow-electric/30 hover:scale-[1.02] transition-transform self-start md:self-auto"
        >
          <span className="font-label text-label-lg">Lihat Peringkat Akhir</span>
          <Icon name="arrow_forward" className="text-title-md" />
        </Link>
      </div>

      {stale && <StaleBanner />}

      {/* Ideal Solutions A+ and A- Highlight */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md et-surface-in">
        <IdealCard tone="benefit" title="Solusi Ideal Positif (A⁺)" rule="Max(Benefit) / Min(Cost)" names={names} values={top.ideal_positive} />
        <IdealCard tone="cost" title="Solusi Ideal Negatif (A⁻)" rule="Min(Benefit) / Max(Cost)" names={names} values={top.ideal_negative} />
      </section>

      {/* Distances D+, D- and Preference Value Vi */}
      <section className={`p-gutter-lg rounded-xl ${panel}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Jarak Ideal (D⁺, D⁻) &amp; Nilai Preferensi (Vᵢ)</h2>
          <span className="font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface">
            <MathText>{'$V_i = \\frac{D_i^-}{D_i^+ + D_i^-}$'}</MathText>
          </span>
        </div>
        <DataTable
          caption="Jarak ke solusi ideal dan nilai preferensi"
          head={[
            { content: 'Alternatif' },
            { content: 'Jarak Positif (D⁺)', className: 'text-right text-benefit' },
            { content: 'Jarak Negatif (D⁻)', className: 'text-right text-cost' },
            { content: 'Preferensi (Vᵢ)', className: 'text-right text-cyan-accent' },
          ]}
        >
          {alts.map((a, i) => {
            const best = i === bestIdx;
            return (
              <tr key={a + i} className={best ? 'bg-benefit/10' : ''}>
                <Td className={`font-body ${best ? 'font-bold text-benefit' : ''}`}>{a}</Td>
                <Td className={`text-right ${best ? 'text-benefit' : ''}`}>{fmt(top.distance_positive[i])}</Td>
                <Td className={`text-right ${best ? 'text-benefit' : ''}`}>{fmt(top.distance_negative[i])}</Td>
                <Td className={`text-right font-bold ${best ? 'text-benefit' : ''}`}>{fmt(top.preference[i])}</Td>
              </tr>
            );
          })}
        </DataTable>
      </section>

      {/* Interactive Stage Tabs: R_ij vs Y_ij */}
      <section className={`rounded-xl ${panel} overflow-hidden`}>
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Matriks Normalisasi &amp; Terbobot</h2>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih Matriks TOPSIS">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={tab === t.id ? tabActive : tabIdle}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'weighted' ? (
          <MatrixTable
            caption="Matriks ternormalisasi terbobot"
            rowLabels={alts}
            colHeads={names.map((n, j) => `${n} (Yᵢ${sub(j + 1)})`)}
            rows={top.weighted_matrix}
            highlight={(i, j) => (top.weighted_matrix[i][j] === yMin[j] ? 'text-cyan-accent' : '')}
          />
        ) : (
          <MatrixTable caption="Matriks ternormalisasi vektor" rowLabels={alts} colHeads={names.map((n, j) => `${n} (Rᵢ${sub(j + 1)})`)} rows={top.normalized_matrix} />
        )}
      </section>
    </main>
  );
}
