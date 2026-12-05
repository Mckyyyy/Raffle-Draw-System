import { useEffect, useMemo } from 'react';
import lguLogo from '../assets/LGU_LOGO.png';
import { LGU_NAME } from './Brand.jsx';

const SAME_DRAW_GAP_MS = 3000; // fallback grouping for rows recorded before pick_index existed

/**
 * Group the flat winners list (ordered by draw_order) into the draws they were
 * produced by. Every press of "Start Draw" is one draw of 1–10 names: its rows
 * carry pick_index 0..n-1, so a new draw starts at every pick_index 0. Rows
 * without pick_index (older scheme) are grouped by time proximity instead.
 */
export function groupByDraw(winners) {
  const draws = [];
  let prev = null;
  for (const w of winners) {
    const t = new Date(w.drawn_at).getTime();
    const startsNew = w.pick_index == null
      ? !prev || Math.abs(t - new Date(prev.drawn_at).getTime()) > SAME_DRAW_GAP_MS
      : w.pick_index === 0 || !prev;
    if (startsNew) draws.push({ no: draws.length + 1, at: w.drawn_at, winners: [] });
    draws[draws.length - 1].winners.push(w);
    prev = w;
  }
  return draws;
}

/** Modal listing every winner, grouped by the draw that produced them. */
export default function WinnersListModal({ open, winners, onClose, onPresent, paused = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape' && !paused) onClose(); };   // paused: a presentation is open on top
    window.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => { window.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open'); };
  }, [open, onClose, paused]);

  const draws = useMemo(() => groupByDraw(winners), [winners]);
  if (!open) return null;

  const fmt = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="lm-overlay" role="dialog" aria-modal="true" aria-label="List of winners" onClick={onClose}>
      <div className="lm-card" onClick={(e) => e.stopPropagation()}>
        <header className="lm-head">
          <img src={lguLogo} alt="" className="lm-seal" />
          <div className="lm-head-text">
            <div className="lm-lgu">{LGU_NAME}</div>
            <h2 className="lm-title">List of Winners</h2>
            <div className="lm-sub">{winners.length} winner{winners.length === 1 ? '' : 's'} · {draws.length} draw{draws.length === 1 ? '' : 's'}</div>
          </div>
          <button className="lm-close" onClick={onClose} aria-label="Close">×</button>
        </header>

        <div className="lm-body">
          {draws.length === 0 ? (
            <p className="pg-empty">No winners yet — the list fills in as names are drawn.</p>
          ) : (
            draws.map((d) => (
              <section className="lm-draw" key={d.no} aria-label={`Draw ${d.no}`}>
                <div className="lm-draw-head">
                  <span className="lm-draw-no">Draw {d.no}</span>
                  <span className="lm-draw-meta">{fmt(d.at)} · {d.winners.length} winner{d.winners.length === 1 ? '' : 's'}</span>
                  {onPresent && (
                    <button className="lm-present" onClick={() => onPresent(d)} title="Show this draw's winners on the big winner screen">
                      <span aria-hidden="true">🎉</span> Present
                    </button>
                  )}
                </div>
                <ol className="lm-names">
                  {d.winners.map((w) => (
                    <li className="lm-name" key={w.draw_id}>
                      <span className="lm-trophy" aria-hidden="true">🏆</span>
                      <span className="lm-name-text">{w.full_name}</span>
                      <span className="lm-name-no">No. {w.draw_order}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))
          )}
        </div>

        <footer className="lm-foot">
          <button className="btn-primary lm-btn" onClick={() => window.print()}>Print</button>
          <button className="lm-btn lm-btn-ghost" onClick={onClose}>Close</button>
        </footer>
      </div>
    </div>
  );
}
