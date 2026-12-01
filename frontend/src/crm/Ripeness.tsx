import type { CSSProperties } from "react";

import type { BoardPerson } from "../api";
import {
  RIPENESS_LABEL,
  ripenessOf,
  ripenessProgress,
  ripenessReason,
  type Ripeness,
  type RipenessStage,
} from "../ripeness";

const SKIN = "M12 2.5c-2.6 0-4.2 2.6-4.8 5.6-.4 1.9-1.7 3.4-2.2 5.4-.8 3.9 2.4 8 7 8s7.8-4.1 7-8c-.5-2-1.8-3.5-2.2-5.4C16.2 5.1 14.6 2.5 12 2.5Z";

/** A halved avocado; skin, flesh and pit colors change with ripeness. */
export function AvocadoIcon({ stage, size = 16 }: { stage: RipenessStage; size?: number }) {
  return (
    <svg className={`avocado-icon is-${stage}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path className="avocado-skin" d={SKIN} />
      <path className="avocado-flesh" d={SKIN} transform="translate(12 13.2) scale(.72) translate(-12 -13.2)" />
      <circle className="avocado-pit" cx="12" cy="14.6" r="3.1" />
      {stage === "overripe" ? (
        <>
          <circle className="avocado-spot" cx="8.6" cy="11.4" r=".8" />
          <circle className="avocado-spot" cx="15.6" cy="17.6" r=".7" />
        </>
      ) : null}
    </svg>
  );
}

type RipenessPerson = Pick<BoardPerson, "sequence_state" | "last_contact_at" | "last_contact_direction">;

/** Compact table cell: avocado, stage and days. Text carries the meaning, never color alone. */
export function RipenessPill({ person, ripeness = ripenessOf(person) }: { person: RipenessPerson; ripeness?: Ripeness | null }) {
  if (!ripeness) return null;
  const reason = ripenessReason(ripeness);
  return (
    <span className={`ripeness-pill is-${ripeness.stage}`} title={reason}>
      <AvocadoIcon stage={ripeness.stage} />
      {RIPENESS_LABEL[ripeness.stage]}
      <span className="ripeness-days" aria-hidden="true">· {ripeness.days}d</span>
      <span className="sr-only">. {reason}</span>
    </span>
  );
}

/** Preview header: where this person sits from unripe to overripe, and why. */
export function RipenessMeter({ person }: { person: RipenessPerson }) {
  const ripeness = ripenessOf(person);
  if (!ripeness) return null;
  const progress = ripenessProgress(ripeness);
  return (
    <section className={`ripeness-meter is-${ripeness.stage}`} aria-label="Ripeness">
      <div className="ripeness-meter-head">
        <AvocadoIcon stage={ripeness.stage} size={28} />
        <div>
          <strong>{RIPENESS_LABEL[ripeness.stage]}</strong>
          <p>{ripenessReason(ripeness)}</p>
        </div>
      </div>
      <div className="ripeness-track" aria-hidden="true">
        <span className="ripeness-fill" style={{ "--ripeness": `${progress}%` } as CSSProperties} />
        <span className="ripeness-marker" style={{ "--ripeness": `${progress}%` } as CSSProperties} />
      </div>
      <div className="ripeness-scale" aria-hidden="true">
        <span>Unripe</span>
        <span>Ripe</span>
        <span>Overripe</span>
      </div>
    </section>
  );
}
