import { useMemo } from "react";

import { useMotionLevel } from "../../design/motion/motionLevel";
import { linksOf, NO_LINKS } from "../../features/map/mapLinks";
import { MapView } from "../../features/map/MapView";
import { buildScene } from "../../features/map/scene";
import type { MapPreview, MapScene } from "../../features/map/sceneTypes";
import { indexTree, type TreeIndex } from "../../features/tree/treeModel";
import { texts } from "../../i18n/it";
import { initialFakeState, seededFakeState } from "../../test/fakeBackend";
import { detailsView } from "../../test/fakeBackendDetails";
import type { FakeBackendState } from "../../test/fakeBackendModel";
import { treeView } from "../../test/fakeBackendViews";
import { GallerySection, Specimen } from "../GallerySection";
import map from "./MapSection.module.css";

/** A document of the fake backend, its tree indexed. */
function documentOf(state: FakeBackendState) {
  const doc = state.document;
  const index = doc ? indexTree(treeView(state, doc)) : indexTree({ name: "", nodes: [] });
  const idOf = (name: string) =>
    [...index.entries.values()].find((entry) => entry.node.name === name)?.node.id ?? null;
  return { state, doc, index, idOf };
}

type Document = ReturnType<typeof documentOf>;

/** The scene of `name` selected in `document`, its links from the detail of the fake. */
function sceneOf(
  document: Document,
  name: string | null,
  options: { found?: string[]; preview?: MapPreview } = {},
): MapScene {
  const { state, doc, index, idOf } = document;
  const selectedId = name === null ? null : idOf(name);
  const details = doc && selectedId !== null ? detailsView(state, doc, selectedId) : undefined;
  const found = options.found?.flatMap((found) => idOf(found) ?? []);
  return buildScene({
    index,
    selectedId,
    links: details ? linksOf(details) : NO_LINKS,
    found: found ? new Set(found) : null,
    documentName: doc ? (doc.path.split("/").pop() ?? "") : "nuovo.json",
    preview: options.preview,
  });
}

/** The states of the map, on the sample and on the large document (tables 2a, 3b, S7–S11). */
function specimens(): [string, MapScene, TreeIndex][] {
  const sample = documentOf(initialFakeState());
  const large = documentOf(seededFakeState({ document: "large" }));
  const empty = documentOf(seededFakeState({ document: "none" }));
  const acme = sample.idOf("ACME");
  const preview: MapPreview = {
    nodes: [{ id: "preview", name: "web02", kind: "ssh", parentId: acme }],
    lines: [
      {
        key: "chain",
        stops: [
          { kind: "you" },
          { kind: "node", id: sample.idOf("bastion") ?? "" },
          { kind: "node", id: "preview" },
        ],
        tone: "accent",
        dashed: true,
      },
    ],
  };
  return [
    ["2a", sceneOf(sample, "web01"), sample.index],
    ["S7", sceneOf(sample, "ACME"), sample.index],
    ["S8", sceneOf(sample, "web01", { found: ["web01"] }), sample.index],
    ["S9", sceneOf(empty, null), empty.index],
    ["S10", sceneOf(sample, "Admin ACME"), sample.index],
    ["S11", sceneOf(sample, "vnc-legacy"), sample.index],
    ["3b", sceneOf(large, "web01"), large.index],
    ["DEC-051.4", sceneOf(large, "Archivio"), large.index],
    ["2a Editor", sceneOf(sample, "ACME", { preview }), sample.index],
  ];
}

/**
 * The orbit map (handoff, «La carta a orbite») in each of its states, on
 * the documents of the fake backend; the captions are the names of the
 * tables. The section has no title of its own yet («Carta», a new string):
 * it borrows the name of the region of the map.
 */
export function MapSection() {
  const level = useMotionLevel();
  const states = useMemo(() => specimens(), []);
  return (
    <GallerySection id="map" title={texts.tree.label}>
      <div key={level} className={map.grid}>
        {states.map(([table, scene, index]) => (
          <Specimen key={table} label={table}>
            <div className={map.box} data-testid={`map-${table}`}>
              <MapView
                scene={scene}
                nameOf={(id) => index.entries.get(id)?.node.name ?? id}
                onSelect={() => undefined}
                label={texts.tree.label}
              />
            </div>
          </Specimen>
        ))}
      </div>
    </GallerySection>
  );
}
