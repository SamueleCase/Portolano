import { classNames } from "./classNames";
import styles from "./Toggle.module.css";

/** `normal`: 46 × 26, knob 20 («S4 Preferenze»); `compact`: 42 × 24, knob 18 («S6»). */
export type ToggleSize = "normal" | "compact";

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The accessible name, when no visible label names the switch. */
  label?: string | undefined;
  /** The id of the visible text that names the switch. */
  labelledBy?: string | undefined;
  describedBy?: string | undefined;
  /** "X11 trusted" can be switched on only with X11 on (inventario §4.5). */
  disabled?: boolean | undefined;
  size?: ToggleSize | undefined;
  id?: string | undefined;
}

/** A switch (handoff, «Interruttore»), a `button` with `role="switch"`. */
export function Toggle({
  checked,
  onChange,
  label,
  labelledBy,
  describedBy,
  disabled = false,
  size = "normal",
  id,
}: ToggleProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      className={classNames(styles.toggle, size === "compact" && styles.compact)}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.knob} aria-hidden="true" />
    </button>
  );
}
