import type { ActivityListing, ActivityOption } from "../types/activity";
import type { BuildingId } from "../types/buildings";
import { formatActivityDuration, formatActivityEffect } from "../utils/activityFormatting";

interface ActivityPanelProps {
  buildingId: BuildingId;
  listing: ActivityListing;
  onSelect: (option: ActivityOption) => void;
}

const ACTIVITY_SECTION_TITLES: Partial<Record<BuildingId, string>> = {
  canteen: "CHỌN MÓN",
  dorm: "NGHỈ NGƠI",
  library: "TỰ HỌC",
  hall: "LỚP HỌC HÔM NAY",
  club: "SINH HOẠT CÂU LẠC BỘ",
};

function ActivityIcon({ option }: { option: ActivityOption }) {
  const { activity } = option;
  if (activity.illustration) {
    return <span className={`food-art food-${activity.illustration} activity-card-icon`} aria-hidden="true"><i /></span>;
  }
  return <span className="activity-card-icon activity-simple-icon" aria-hidden="true">{activity.icon ?? "✦"}</span>;
}

export function ActivityPanel({ buildingId, listing, onSelect }: ActivityPanelProps) {
  if (buildingId === "gate") return null;

  return (
    <section className="activity-panel" aria-label="Hoạt động tại địa điểm">
      <h3>{ACTIVITY_SECTION_TITLES[buildingId]}</h3>
      {listing.emptyMessage && <p className="activity-empty-message">{listing.emptyMessage}</p>}
      <div className="activity-option-list">
        {listing.options.map((option) => (
          <article className={`activity-option${option.available ? "" : " unavailable"}`} key={option.activity.id}>
            <ActivityIcon option={option} />
            <div className="activity-option-copy">
              <strong>{option.activity.name}</strong>
              <p>{option.activity.description}</p>
              <span className="activity-duration">{formatActivityDuration(option.activity.durationMinutes)}</span>
              {option.unavailableReason && <span className="activity-unavailable-reason">{option.unavailableReason}</span>}
            </div>
            <button type="button" className="activity-select-button" disabled={!option.available} onClick={() => onSelect(option)}>
              {option.available ? "CHỌN" : "CHƯA THỂ"}
              {option.activity.effects.money < 0 && (
                <small>{formatActivityEffect(option.activity.effects.money, "VND")}</small>
              )}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
