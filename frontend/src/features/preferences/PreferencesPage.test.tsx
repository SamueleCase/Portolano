import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { commands } from "../../bindings";

import { texts } from "../../i18n/it";
import { createQueryClient } from "../../ipc/queryClient";
import { initialFakeState, installFakeBackend } from "../../test/fakeBackend";
import { renderWithQueries } from "../../test/render";
import { PreferencesPage } from "./PreferencesPage";
import { PreferencesSlot } from "./PreferencesSlot";
import { useConfigSettings } from "./useConfigSettings";

const t = texts.preferences;

function open(state = initialFakeState()) {
  installFakeBackend(state);
  renderWithQueries(<PreferencesPage onClose={() => undefined} />);
  return state;
}

async function choose(group: string, option: string) {
  const radios = await screen.findByRole("radiogroup", { name: group });
  await userEvent.click(within(radios).getByRole("radio", { name: option }));
}

/** The row of the path field `label`, with its buttons. */
async function pathRow(label: string) {
  const field = await screen.findByLabelText(label);
  const row = field.parentElement?.parentElement;
  if (!row) throw new Error(`campo ${label} senza riga`);
  return { field, row: within(row) };
}

describe("PreferencesPage", () => {
  it("sets a key of the configuration at once", async () => {
    const state = open();

    await choose(t.rdp.cert, t.rdp.certs.deny);

    await waitFor(() => expect(state.config["rdp.cert"]).toBe("deny"));
  });

  it("shows the file of the vault only with the file vault", async () => {
    const state = initialFakeState();
    state.config = { "vault.backend": "keychain" };
    open(state);
    await screen.findByRole("radiogroup", { name: t.vault.label });
    expect(screen.queryByLabelText(t.vault.file)).not.toBeInTheDocument();

    await choose(t.vault.label, t.vault.backends.file);

    expect(await screen.findByLabelText(t.vault.file)).toBeInTheDocument();
    expect(state.config["vault.backend"]).toBe("file");
  });

  it("chooses a program with the native dialog and puts it back to its default", async () => {
    const state = initialFakeState();
    state.dialogs.configFiles["ssh.program"] = "/opt/prova/bin/ssh";
    open(state);
    const { field, row } = await pathRow(t.ssh.label);

    await userEvent.click(row.getByRole("button", { name: t.browse }));
    await waitFor(() => expect(field).toHaveValue("/opt/prova/bin/ssh"));
    await userEvent.click(row.getByRole("button", { name: t.reset }));

    await waitFor(() => expect(field).toHaveValue(""));
    expect(state.config["ssh.program"]).toBeUndefined();
  });

  it("saves the command of a custom terminal when the field is left", async () => {
    const state = initialFakeState();
    state.config["terminal.app"] = "custom";
    open(state);

    await userEvent.type(await screen.findByLabelText(t.terminal.command), "kitty -e {{cmd}");
    await userEvent.tab();

    await waitFor(() => expect(state.config["terminal.command"]).toBe("kitty -e {cmd}"));
  });

  it("sends the command once with Enter and then leaving the field", async () => {
    const state = initialFakeState();
    state.config["terminal.app"] = "custom";
    open(state);
    const configSet = vi.spyOn(commands, "configSet");

    await userEvent.type(
      await screen.findByLabelText(t.terminal.command),
      "kitty -e {{cmd}{Enter}",
    );
    await userEvent.tab();

    await waitFor(() => expect(state.config["terminal.command"]).toBe("kitty -e {cmd}"));
    expect(configSet).toHaveBeenCalledOnce();
    configSet.mockRestore();
  });

  it("saves the appearance in the preferences of the interface", async () => {
    const state = open();

    await choose(t.appearance.density, t.appearance.densities.compact);
    await userEvent.click(screen.getByRole("switch", { name: t.appearance.reduceMotion }));

    await waitFor(() =>
      expect(state.preferences).toMatchObject({ density: "compact", reduceMotion: true }),
    );
  });
});

/** The page opened from a button that has the focus, as from «Preferenze» of the index. */
function openFromButton(onClose: () => void = () => undefined) {
  installFakeBackend();
  const client = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const window = (open: boolean) => (
    <>
      <button type="button">{t.title}</button>
      {open && <PreferencesPage onClose={onClose} />}
    </>
  );
  const view = render(window(false), { wrapper });
  const opener = screen.getByRole("button", { name: t.title });
  opener.focus();
  view.rerender(window(true));
  return { opener, close: () => view.rerender(window(false)) };
}

describe("the page of the preferences", () => {
  it("takes the focus when it opens and gives it back when it closes", () => {
    const { opener, close } = openFromButton();

    expect(screen.getByRole("region", { name: t.title })).toHaveFocus();
    close();

    expect(opener).toHaveFocus();
  });

  it("closes with Esc", async () => {
    const onClose = vi.fn();
    openFromButton(onClose);

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("goes in the place the window gives it", () => {
    installFakeBackend();
    renderWithQueries(
      <>
        <PreferencesSlot className="place" />
        <PreferencesPage onClose={() => undefined} />
      </>,
    );

    expect(screen.getByRole("region", { name: t.title }).parentElement).toHaveClass("place");
  });
});

describe("useConfigSettings", () => {
  it("keeps the message of a refused change for its key", async () => {
    installFakeBackend();
    const client = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useConfigSettings(), { wrapper });

    // A program is a file: the backend refuses it typed.
    act(() => result.current.set("ssh.program", "/usr/bin/ssh"));

    await waitFor(() => expect(result.current.error("ssh.program")).toContain("Scegli"));
    expect(result.current.error("rdp.cert")).toBeUndefined();
  });
});
