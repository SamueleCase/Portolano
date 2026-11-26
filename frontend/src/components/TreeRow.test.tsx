import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TreeRow } from "./TreeRow";

describe("TreeRow", () => {
  it("is a tree item with its level, selection and expansion", () => {
    render(<TreeRow name="Produzione" kind="folder" depth={0} expanded selected />);

    const row = screen.getByRole("treeitem");
    expect(row).toHaveAttribute("aria-level", "1");
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(row).toHaveAttribute("aria-selected", "true");
  });

  it("has no expansion state for a connection", () => {
    render(<TreeRow name="web01" kind="ssh" depth={1} />);

    expect(screen.getByRole("treeitem")).not.toHaveAttribute("aria-expanded");
  });

  it("leaves the host of a connection to its accessible name", () => {
    render(
      <TreeRow
        name="web01"
        kind="ssh"
        depth={1}
        meta={{ kind: "host", host: "web01.example.com" }}
      />,
    );

    expect(screen.queryByText("web01.example.com")).not.toBeInTheDocument();
  });

  it("counts the descendants of a closed folder (ambiguity 21)", () => {
    render(
      <TreeRow name="Staging" kind="folder" depth={0} meta={{ kind: "descendants", count: 2 }} />,
    );

    expect(screen.getByRole("treeitem")).toHaveTextContent(/^Staging2$/);
  });

  it("hides the count of an open folder", () => {
    render(
      <TreeRow
        name="Staging"
        kind="folder"
        depth={0}
        expanded
        meta={{ kind: "descendants", count: 2 }}
      />,
    );

    expect(screen.getByRole("treeitem")).toHaveTextContent(/^Staging$/);
  });

  it("says vault bloccato for a credential while the vault is locked", () => {
    render(
      <TreeRow
        name="deploy"
        kind="credential"
        depth={1}
        meta={{ kind: "secret", state: "locked", backend: "file" }}
      />,
    );

    expect(screen.getByText("vault bloccato")).toBeInTheDocument();
  });

  it("marks an unsupported node", () => {
    render(<TreeRow name="vnc-legacy" kind="unsupported" depth={0} />);

    expect(screen.getByText("non supportato")).toBeInTheDocument();
  });

  it("names the favorite star", () => {
    render(<TreeRow name="bastion" kind="ssh" depth={1} favorite />);

    expect(screen.getByRole("img", { name: "Preferito" })).toBeInTheDocument();
  });

  it("writes the state of the session in words, not in a color alone", () => {
    render(
      <TreeRow
        name="bastion"
        kind="ssh"
        depth={1}
        session="connected"
        meta={{ kind: "host", host: "bastion.example.com" }}
      />,
    );

    expect(screen.getByText("connesso")).toBeInTheDocument();
  });

  it("writes a failed session in the short word of its badge", () => {
    render(<TreeRow name="db02" kind="ssh" depth={1} session="failed" />);

    expect(screen.getByText("errore")).toBeInTheDocument();
  });

  it("numbers a row of the root level, out of the accessibility tree", () => {
    render(<TreeRow name="Clienti" kind="folder" depth={0} number="01" expanded />);

    expect(screen.getByText("01")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows control characters of the name visibly", () => {
    render(<TreeRow name={"web\u001b[2J01"} kind="ssh" depth={0} />);

    expect(screen.getByRole("treeitem")).toHaveTextContent("web\\u{1b}[2J01");
  });

  it("marks the part of the name that matches the search", () => {
    render(<TreeRow name="bastion" kind="ssh" depth={0} highlight="BAST" />);

    expect(screen.getByText("bast").tagName).toBe("MARK");
  });

  it("draws the color dot only for a plain hex color", () => {
    const { container } = render(
      <TreeRow name="web01" kind="ssh" depth={0} color="red; background: url(x)" />,
    );

    expect(container.querySelector("[style*='background']")).toBeNull();
  });
});
