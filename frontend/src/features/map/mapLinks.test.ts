import { describe, expect, it } from "vitest";

import { commands } from "../../bindings";
import { installFakeBackend } from "../../test/fakeBackend";
import { idOf, ok } from "../../test/fakeBackendFixtures";
import { linksOf, NO_LINKS } from "./mapLinks";

async function linksOfNode(name: string) {
  installFakeBackend();
  return linksOf(ok(await commands.nodeDetails(await idOf(name))));
}

describe("the links of a node on the map", () => {
  it("are the jump hosts and the inherited credential of a connection", async () => {
    const links = await linksOfNode("web01");

    expect(links).toEqual({
      ...NO_LINKS,
      jumps: [await idOf("bastion")],
      inheritedCredential: await idOf("Admin ACME"),
    });
  });

  it("leave out a credential of the connection's own", async () => {
    expect(await linksOfNode("db01")).toEqual(NO_LINKS);
  });

  it("are the own credential of a folder", async () => {
    expect((await linksOfNode("ACME")).folderCredential).toBe(await idOf("Admin ACME"));
  });

  it("are who uses a credential, by reference and by inheriting it", async () => {
    const usage = (await linksOfNode("Admin ACME")).usage;

    expect(usage?.direct).toEqual([await idOf("ACME"), await idOf("db01"), await idOf("ts01")]);
    expect(usage?.inherited).toEqual([await idOf("web01"), await idOf("dc01")]);
  });

  it("are none without the detail", () => {
    expect(linksOf(undefined)).toBe(NO_LINKS);
  });
});
