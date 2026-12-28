import { createPortal } from "react-dom";
import type { ActivityExecutionResult } from "../types/activity";
import { formatGameTime } from "../data/gameTime";
import { ACTIVITY_EFFECT_LABELS, formatActivityEffect } from "../utils/activityFormatting";

interface ActivityResultProps {
  result: ActivityExecutionResult;
  onClose: () => void;
}

export function ActivityResult({ result, onClose }: ActivityResultProps) {
  const effects = result.success ? result.effects : null;
  return createPortal(
    <div className="game-modal-backdrop activity-overlay activity-result-overlay">
      <section className="activity-dialog activity-result-dialog" role="dialog" aria-modal="true" aria-labelledby="activity-result-title">
        <p className="eyebrow">{result.success ? "HOẠT ĐỘNG HOÀN TẤT" : "CHƯA THỂ THỰC HIỆN"}</p>
        <h2 id="activity-result-title">{result.success ? result.activity.name : "Thông báo"}</h2>
        <p className={result.success ? "activity-result-message" : "activity-result-message error"}>{result.message}</p>
        {effects && (
          <div className="activity-effects result-effects">
            {ACTIVITY_EFFECT_LABELS.map(({ key, label, unit }) => {
              const value = effects[key];
              const tone = value > 0 ? "positive" : value < 0 ? "negative" : "neutral";
              return <div className="activity-effect" key={key}><span>{label}</span><strong className={tone}>{formatActivityEffect(value, unit)}</strong></div>;
            })}
          </div>
        )}
        {result.success && (
          <div className="activity-time-result">
            <span>THỜI GIAN</span>
            <strong>{formatGameTime(result.timeBefore)} → {formatGameTime(result.timeAfter)}</strong>
            <small>Ngày {result.timeBefore.day} · {result.timeBefore.weekday} → Ngày {result.timeAfter.day} · {result.timeAfter.weekday}</small>
          </div>
        )}
        <button type="button" className="button button-primary activity-result-close" onClick={onClose}>TIẾP TỤC</button>
      </section>
    </div>,
    document.body,
  );
}
