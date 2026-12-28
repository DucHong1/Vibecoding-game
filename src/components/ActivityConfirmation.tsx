import { createPortal } from "react-dom";
import type { ActivityDefinition } from "../types/activity";
import { ACTIVITY_EFFECT_LABELS, formatActivityDuration, formatActivityEffect } from "../utils/activityFormatting";

interface ActivityConfirmationProps {
  activity: ActivityDefinition;
  processing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ActivityConfirmation({ activity, processing, onCancel, onConfirm }: ActivityConfirmationProps) {
  return createPortal(
    <div className="game-modal-backdrop activity-overlay">
      <section className="activity-dialog" role="dialog" aria-modal="true" aria-labelledby="activity-confirm-title">
        <p className="eyebrow">XÁC NHẬN HOẠT ĐỘNG</p>
        <h2 id="activity-confirm-title">{activity.name}</h2>
        <p className="activity-description">{activity.description}</p>
        <div className="activity-duration-card"><span>THỜI GIAN</span><strong>{formatActivityDuration(activity.durationMinutes)}</strong></div>
        <div className="activity-effects">
          {ACTIVITY_EFFECT_LABELS.map(({ key, label, unit }) => {
            const value = activity.effects[key];
            const tone = value > 0 ? "positive" : value < 0 ? "negative" : "neutral";
            return (
              <div className="activity-effect" key={key}>
                <span>{label}</span>
                <strong className={tone}>{formatActivityEffect(value, unit)}</strong>
              </div>
            );
          })}
        </div>
        <p className="activity-confirm-note">Các thay đổi chỉ được áp dụng sau khi bạn xác nhận.</p>
        <div className="activity-dialog-actions">
          <button type="button" className="button button-outline" disabled={processing} onClick={onCancel}>HỦY</button>
          <button type="button" className="button button-primary" disabled={processing} onClick={onConfirm}>
            {processing ? "ĐANG XỬ LÝ…" : "XÁC NHẬN"}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
