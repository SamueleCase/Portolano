import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useId, useRef } from "react";
import { createPortal } from "react-dom";

import { Card } from "../../components/Card";
import { classNames } from "../../components/classNames";
import type { FrameTone } from "../../components/CornerFrame";
import { GroupHeader } from "../../components/GroupHeader";
import type { Segment } from "../../components/SegmentedControl";
import { entrance } from "../../design/motion/sequence";
import { texts } from "../../i18n/it";
import { appStatusQuery } from "../../ipc/queries";
import { AppearanceSettings } from "./AppearanceSettings";
import { ChoiceSetting } from "./ChoiceSetting";
import { PathSetting } from "./PathSetting";
import styles from "./Preferences.module.css";
import { usePreferencesSlot } from "./preferencesRequest";
import { TerminalCommandSetting } from "./TerminalCommandSetting";
import { useConfigSettings } from "./useConfigSettings";
import { usePageFocus } from "./usePageFocus";

interface PreferencesPageProps {
  /** «Chiudi» of the bar and Esc. */
  onClose: () => void;
}

/** The values of the choices of `config.toml` (SPEC §9), in the order shown. */
const BACKENDS = ["keychain", "file"] as const;
const TERMINALS = ["terminal", "iterm", "ghostty", "custom"] as const;
const CLIENTS = ["auto", "freerdp", "windows-app"] as const;
const CERTS = ["tofu", "ignore", "deny"] as const;

/** The segments of `values`, labelled by `labels`. */
function segments<T extends string>(
  values: readonly T[],
  labels: Readonly<Record<T, string>>,
): Segment<T>[] {
  return values.map((value) => ({ value, label: labels[value] }));
}

/** `value` if it is one of `values`, else `fallback` (the default of SPEC §9). */
function oneOf<T extends string>(
  value: string | undefined,
  values: readonly T[],
  fallback: NoInfer<T>,
): T {
  return values.find((option) => option === value) ?? fallback;
}

interface GroupProps {
  number: number;
  title: string;
  /** The second column of S4 is numbered in sage. */
  tone?: FrameTone | undefined;
  children: ReactNode;
}

/** A numbered section of the card, as the six of S4. */
function Group({ number, title, tone = "accent", children }: GroupProps) {
  return (
    <div className={styles.group}>
      <GroupHeader number={number} tone={tone}>
        {title}
      </GroupHeader>
      {children}
    </div>
  );
}

/**
 * The preferences (inventario §5.16, «S4 Preferenze», DEC-051.12): a page in
 * place of the index and the work area, with «Chiudi» in the bar. The keys
 * of `config.toml` through `config_set`/`config_reset` and the native file
 * dialogs, the appearance through `ui_prefs_set`. Everything applies at
 * once; the fields that depend on a choice appear only with it.
 */
export function PreferencesPage({ onClose }: PreferencesPageProps) {
  const slot = usePreferencesSlot((state) => state.slot);
  const page = <Page onClose={onClose} />;
  return slot ? createPortal(page, slot) : page;
}

function Page({ onClose }: PreferencesPageProps) {
  const t = texts.preferences;
  const titleId = useId();
  const page = useRef<HTMLElement>(null);
  usePageFocus(page, onClose);
  const settings = useConfigSettings();
  const { data: status } = useQuery(appStatusQuery);
  const backend = oneOf(settings.value("vault.backend"), BACKENDS, "keychain");
  const terminal = oneOf(settings.value("terminal.app"), TERMINALS, "terminal");
  // The title first, then the card (handoff, «Ingresso in sequenza»).
  const heading = entrance(0);
  const card = entrance(1);

  return (
    <section ref={page} tabIndex={-1} aria-labelledby={titleId} className={styles.page}>
      <div className={classNames(styles.heading, heading.className)} style={heading.style}>
        <h2 id={titleId} className={styles.title}>
          {t.title}
        </h2>
        <p className={styles.lead}>{t.hint}</p>
      </div>
      <Card frame="accent" className={classNames(styles.card, card.className)} style={card.style}>
        <div className={styles.columns}>
          <div className={styles.column}>
            <Group number={1} title={t.groups.document}>
              <PathSetting
                settings={settings}
                configKey="default_document"
                label={t.document.label}
                fallback={status?.defaultDocument.path ?? ""}
              />
            </Group>
            <Group number={2} title={t.groups.vault}>
              <ChoiceSetting
                label={t.vault.label}
                options={segments(BACKENDS, t.vault.backends)}
                value={backend}
                onChange={(value) => settings.set("vault.backend", value)}
                error={settings.error("vault.backend")}
              />
              {backend === "file" && (
                <PathSetting
                  settings={settings}
                  configKey="vault.file"
                  label={t.vault.file}
                  fallback={t.vault.fileDefault}
                />
              )}
            </Group>
            <Group number={3} title={t.groups.terminal}>
              <ChoiceSetting
                label={t.terminal.label}
                options={segments(TERMINALS, t.terminal.apps)}
                value={terminal}
                onChange={(value) => settings.set("terminal.app", value)}
                error={settings.error("terminal.app")}
              />
              {terminal === "custom" && <TerminalCommandSetting settings={settings} />}
            </Group>
            <Group number={4} title={t.groups.ssh}>
              <PathSetting
                settings={settings}
                configKey="ssh.program"
                label={t.ssh.label}
                fallback={t.ssh.default}
                hint={t.ssh.hint}
              />
            </Group>
          </div>
          <div className={styles.column}>
            <Group number={5} tone="accent-2" title={t.groups.rdp}>
              <ChoiceSetting
                label={t.rdp.client}
                options={segments(CLIENTS, t.rdp.clients)}
                value={oneOf(settings.value("rdp.client"), CLIENTS, "auto")}
                onChange={(value) => settings.set("rdp.client", value)}
                error={settings.error("rdp.client")}
              />
              <PathSetting
                settings={settings}
                configKey="rdp.freerdp_program"
                label={t.rdp.freerdp}
                fallback={t.rdp.freerdpDefault}
                hint={t.ssh.hint}
              />
              <ChoiceSetting
                label={t.rdp.cert}
                options={segments(CERTS, t.rdp.certs)}
                value={oneOf(settings.value("rdp.cert"), CERTS, "tofu")}
                onChange={(value) => settings.set("rdp.cert", value)}
                error={settings.error("rdp.cert")}
              />
            </Group>
            <Group number={6} tone="accent-2" title={t.groups.appearance}>
              <AppearanceSettings />
            </Group>
          </div>
        </div>
      </Card>
    </section>
  );
}
