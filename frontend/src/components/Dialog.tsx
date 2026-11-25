import { type ReactNode, type RefObject, useId, useRef } from "react";
import { createPortal } from "react-dom";

import { classNames } from "./classNames";
import { CornerFrame, type FrameTone } from "./CornerFrame";
import styles from "./Dialog.module.css";
import { useModal } from "./useModal";
import { visibleText } from "./visibleText";

/** The widths of the dialogs (inventario §4.16). */
export type DialogWidth = "small" | "medium" | "wizard" | "preferences" | "selector" | "report";

interface DialogProps {
  open: boolean;
  /** Esc, a click on the veil and the dialog's own "Annulla". */
  onClose: () => void;
  /** The visible title; without it, `label` names the dialog. */
  title?: string | undefined;
  label?: string | undefined;
  /** The monospaced line under the title, such as the path of a node. */
  subtitle?: string | undefined;
  width?: DialogWidth;
  /** Centered text, as the unlock and first-run dialogs. */
  centered?: boolean;
  /** The color of the corner frame (handoff, «S5 Dialoghi»). */
  frame?: FrameTone;
  /** The buttons at the bottom, right aligned. */
  footer?: ReactNode;
  initialFocus?: RefObject<HTMLElement | null>;
  /**
   * The default action, run by Enter in a field or on an option of a radio
   * group (SPEC-UI §5.5): the content becomes a form and the footer button of
   * the default action is `type="submit"`.
   * In the delete confirmation the default action is "Annulla".
   */
  onSubmit?: (() => void) | undefined;
  children?: ReactNode;
}

/**
 * A modal dialog (inventario §4.16): veil at 45% (ambiguity 4), a card of
 * Organic with its corner frame, focus trapped inside, Esc and a click on the
 * veil close it.
 */
export function Dialog({
  open,
  onClose,
  title,
  label,
  subtitle,
  width = "small",
  centered = false,
  frame = "accent",
  footer,
  initialFocus,
  onSubmit,
  children,
}: DialogProps) {
  const surface = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const keyDown = useModal({ open, onClose, container: surface, initialFocus });
  if (!open) return null;
  const body = (
    <>
      {children}
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </>
  );

  return createPortal(
    <div
      className={styles.veil}
      onMouseDown={(event) => {
        // Only a click on the veil itself, not one that started inside the dialog.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={surface}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title || !label ? undefined : visibleText(label)}
        tabIndex={-1}
        className={classNames(styles.dialog, styles[width], centered && styles.centered)}
        onKeyDown={keyDown}
      >
        <CornerFrame tone={frame} />
        {title && (
          <header className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {visibleText(title)}
            </h2>
            {subtitle && <p className={styles.subtitle}>{visibleText(subtitle)}</p>}
          </header>
        )}
        {onSubmit ? (
          <form
            className={styles.form}
            onSubmit={(event) => {
              // The form is only the keyboard of the default action: nothing is sent.
              event.preventDefault();
              // React bubbles a submit up the tree of components, through the
              // portal too: a dialog opened from a form (the editor) would
              // submit that form as well (DEC-040.1).
              event.stopPropagation();
              onSubmit();
            }}
            onKeyDown={(event) => {
              // Fields submit on Enter by themselves; the options of a radio
              // group do not use Enter, so there it is the default action too.
              // The click goes through the button, which ignores it while disabled.
              if (event.key !== "Enter" || event.defaultPrevented) return;
              if (
                !(event.target instanceof HTMLElement) ||
                !event.target.matches("[role='radio']")
              ) {
                return;
              }
              event.preventDefault();
              event.currentTarget
                .querySelector<HTMLButtonElement>("button[type='submit']")
                ?.click();
            }}
          >
            {body}
          </form>
        ) : (
          body
        )}
      </div>
    </div>,
    document.body,
  );
}
