import type { CSSProperties } from "react";

import { classNames } from "../../components/classNames";
import { Logo } from "../../components/Logo";
import { Spinner } from "../../components/Spinner";
import { DrawnLine } from "../../design/motion/DrawnLine";
import { useMagnet } from "../../design/motion/magnet";
import { Orbit } from "../../design/motion/Orbit";
import { entrance } from "../../design/motion/sequence";
import { texts } from "../../i18n/it";
import styles from "./FirstRun.module.css";
import type { DocumentBusy } from "./useDocumentActions";

/**
 * The drawing of «2a Primo avvio», in the units of a square of 640 around
 * the mark: the table measured from its centre (700, 378). The square takes
 * `--size-first-run-scene`, so the orbits shrink with the window while the
 * cards keep their size, hung on the same points.
 */
const SIDE = 640;
const CENTRE = SIDE / 2;
const ORBIT = { outer: 300, inner: 170, disc: 62 } as const;
/** The corner of each card nearest the mark, from the centre: create above left, open below right. */
const CREATE_CORNER = { x: -120, y: -68 } as const;
const OPEN_CORNER = { x: 120, y: 84 } as const;
/** The lines from the mark into the cards, which cover their ends. */
const CREATE_LINE = "M320 320 C260 242 220 192 180 178";
const OPEN_LINE = "M320 320 C380 402 420 442 460 454";

/** A distance from the centre of the square as a share of its side, past its middle. */
function fromMiddle(units: number): string {
  return `${50 + (Math.abs(units) / SIDE) * 100}%`;
}

interface ChoiceProps {
  number: number;
  title: string;
  text: string;
  busy: boolean;
  tone: "create" | "open";
  /** Where the card hangs: its corner nearest the mark. */
  place: CSSProperties;
  /** Its turn in the entrance of the screen. */
  order: number;
  onChoose: () => void;
}

/** A choice of the first run: a card on the orbits, drawn towards the pointer. */
function Choice({ number, title, text, busy, tone, place, order, onChoose }: ChoiceProps) {
  const magnet = useMagnet<HTMLButtonElement>();
  const motion = entrance(order);
  return (
    <button
      ref={magnet}
      type="button"
      className={classNames(styles.choice, styles[tone], motion.className)}
      style={{ ...place, ...motion.style }}
      aria-busy={busy || undefined}
      onClick={onChoose}
    >
      <span className={styles.number} aria-hidden="true">
        {String(number).padStart(2, "0")}
      </span>
      <span className={styles.choiceTitle}>
        {title} {busy && <Spinner />}
      </span>
      <span className={styles.choiceText}>{text}</span>
    </button>
  );
}

interface FirstRunSceneProps {
  busy: DocumentBusy;
  onCreate: () => void;
  onOpen: () => void;
}

/**
 * The mark in the middle of two orbits that turn in opposite directions, and
 * the two choices on them, joined to it by a line that draws itself: the
 * accent to «Crea un nuovo documento», sage to «Apri un documento esistente».
 */
export function FirstRunScene({ busy, onCreate, onOpen }: FirstRunSceneProps) {
  const t = texts.firstRun;
  return (
    <div className={styles.scene}>
      <svg viewBox={`0 0 ${SIDE} ${SIDE}`} className={styles.orbits} aria-hidden="true">
        <Orbit cx={CENTRE} cy={CENTRE} period="long">
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={ORBIT.outer}
            className={styles.orbit}
            strokeDasharray="1 14"
          />
          <circle cx={CENTRE + ORBIT.outer} cy={CENTRE} r={6} className={styles.sageDot} />
        </Orbit>
        <Orbit cx={CENTRE} cy={CENTRE} period="medium" reverse>
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={ORBIT.inner}
            className={styles.orbit}
            strokeDasharray="1 11"
          />
          <circle cx={CENTRE} cy={CENTRE - ORBIT.inner} r={5} className={styles.accentDot} />
        </Orbit>
        <DrawnLine d={CREATE_LINE} delay={500} className={styles.createLine} />
        <DrawnLine d={OPEN_LINE} delay={800} className={styles.openLine} />
        <circle cx={CENTRE} cy={CENTRE} r={ORBIT.disc} className={styles.disc} />
      </svg>
      <span className={styles.mark}>
        <Logo size="first-run" wordmark={false} />
      </span>
      <Choice
        number={1}
        title={t.create.title}
        text={t.create.text}
        busy={busy === "new"}
        tone="create"
        place={{ right: fromMiddle(CREATE_CORNER.x), bottom: fromMiddle(CREATE_CORNER.y) }}
        order={3}
        onChoose={onCreate}
      />
      <Choice
        number={2}
        title={t.open.title}
        text={t.open.text}
        busy={busy === "open"}
        tone="open"
        place={{ left: fromMiddle(OPEN_CORNER.x), top: fromMiddle(OPEN_CORNER.y) }}
        order={5}
        onChoose={onOpen}
      />
    </div>
  );
}
