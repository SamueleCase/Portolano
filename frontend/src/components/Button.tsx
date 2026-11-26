import { ArrowRight } from "lucide-react";
import type { ButtonHTMLAttributes, MouseEvent, Ref } from "react";

import { useMagnet } from "../design/motion/magnet";
import { useComposedRef } from "../design/motion/refs";
import { texts } from "../i18n/it";
import styles from "./Button.module.css";
import { classNames } from "./classNames";
import iconStyles from "./icons/Icon.module.css";
import { Spinner } from "./Spinner";
import { VisuallyHidden } from "./VisuallyHidden";

/** The variants of inventario §4.1. */
export type ButtonVariant =
  "primary" | "secondary" | "toolbar" | "ghost" | "add" | "danger" | "danger-text" | "small";

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  variant?: ButtonVariant;
  /**
   * `wide`: primary of the toolbar and the editor; `large`: the empty state;
   * `hero`: «Connetti» of the detail card, the whole width at 17 px.
   */
  size?: "normal" | "wide" | "large" | "hero";
  /** An arrow after the label, as «Connetti →» of the detail card. */
  arrow?: boolean;
  /**
   * Shown as in the DS and announced with `aria-disabled` (ambiguity 7): the
   * button stays focusable, so its label can still be read.
   */
  disabled?: boolean;
  /** A command is running: same label, a spinner, and clicks are ignored. */
  loading?: boolean;
  /**
   * Drawn towards the pointer near it (handoff, «Bottone magnetico»): the
   * primaries of «Connetti», «+», «Salva» and of the first run. Not with
   * «Fermo», nor while disabled or loading.
   */
  magnetic?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const variantClass: Record<ButtonVariant, string | undefined> = {
  primary: styles.primary,
  secondary: styles.secondary,
  toolbar: styles.toolbar,
  ghost: styles.ghost,
  add: styles.add,
  danger: styles.danger,
  "danger-text": styles.dangerText,
  small: styles.small,
};

/** A button of the interface. */
export function Button({
  variant = "secondary",
  size = "normal",
  arrow = false,
  disabled = false,
  loading = false,
  magnetic = false,
  type = "button",
  className,
  onClick,
  children,
  ref,
  ...rest
}: ButtonProps) {
  const inert = disabled || loading;
  // A button that does nothing does not reach for the pointer.
  const composedRef = useComposedRef(ref, useMagnet<HTMLButtonElement>(magnetic && !inert));
  const click = (event: MouseEvent<HTMLButtonElement>) => {
    if (inert) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      {...rest}
      ref={composedRef}
      type={type}
      className={classNames(
        styles.button,
        variantClass[variant],
        size !== "normal" && styles[size],
        disabled && styles.disabled,
        className,
      )}
      aria-disabled={disabled || undefined}
      aria-busy={loading || undefined}
      onClick={click}
    >
      {loading && <Spinner />}
      {children}
      {arrow && (
        <ArrowRight aria-hidden="true" className={classNames(iconStyles.icon, styles.arrow)} />
      )}
      {loading && (
        <>
          {" "}
          <VisuallyHidden>{texts.components.busy}</VisuallyHidden>
        </>
      )}
    </button>
  );
}
