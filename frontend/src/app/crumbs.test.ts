import { describe, expect, it } from "vitest";

import { commands } from "../bindings";
import { indexTree, type TreeIndex } from "../features/tree/treeModel";
import { installFakeBackend } from "../test/fakeBackend";
import { idOf, ok } from "../test/fakeBackendFixtures";
import { crumbsOf } from "./crumbs";

/** The tree of the sample document of the fake backend. */
async function sampleTree(): Promise<TreeIndex> {
  installFakeBackend();
  return indexTree(ok(await commands.tree()));
}

function names(crumbs: { name: string }[]): string[] {
  return crumbs.map((crumb) => crumb.name);
}

describe("the path of the bar", () => {
  it("goes from the document through the folders to the selection", async () => {
    const index = await sampleTree();

    expect(names(crumbsOf("portolano.json", index, await idOf("web01")))).toEqual([
      "portolano.json",
      "Clienti",
      "ACME",
      "web01",
    ]);
  });

  it("is the document alone without a selection", async () => {
    expect(names(crumbsOf("portolano.json", await sampleTree(), null))).toEqual(["portolano.json"]);
  });

  it("is the document alone when the selection left the tree", async () => {
    expect(names(crumbsOf("portolano.json", await sampleTree(), "gone"))).toEqual([
      "portolano.json",
    ]);
  });
});
