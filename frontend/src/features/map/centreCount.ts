import { interpolate, plural } from "../../i18n/format";
import { texts } from "../../i18n/it";
import type { MapScene } from "./sceneTypes";

/** The text under the name of the centre: its count, or what the search found (S8). */
export function centreCount(scene: MapScene): string {
  const { results, centre } = scene;
  if (results) {
    return interpolate(plural(results.found, texts.map.results), { total: results.total });
  }
  const forms =
    centre.unit === "elements" ? texts.components.tree.descendants : texts.components.vault.nodes;
  return plural(centre.count, forms);
}
