import { type FocusEvent, useMemo, useRef } from "react";

import { centreCount } from "./centreCount";
import { layoutMap } from "./layout";
import type { MapLayout } from "./layoutTypes";
import { MapDrawing } from "./MapDrawing";
import { MapLegend } from "./MapLegend";
import { CentreDisc, NodeDot, type OptionContext, SystemCircle } from "./MapNodes";
import styles from "./MapView.module.css";
import type { MapScene } from "./sceneTypes";
import { useBoxSize } from "./useBoxSize";
import { useMapKeyboard } from "./useMapKeyboard";

/** The controls of the map in the order of the arrows: the centre, then around, in sequence. */
function optionOrder(layout: MapLayout): string[] {
  const around = [
    ...layout.systems.map((placed) => ({ id: placed.system.id, order: placed.order })),
    ...layout.nodes
      .filter((placed) => placed.role !== "dot" && !placed.node.ghost)
      .map((placed) => ({ id: placed.node.id, order: placed.order })),
  ].sort((a, b) => a.order - b.order);
  return [...(layout.centre.id === null ? [] : [layout.centre.id]), ...around.map(({ id }) => id)];
}

export interface MapViewProps {
  scene: MapScene;
  /** The accessible name of node `id`, as its row in the index has it. */
  nameOf: (id: string) => string;
  /** A click, Enter or Space on node `id`. */
  onSelect: (id: string) => void;
  /** The name of the list of the nodes. */
  label: string;
}

/**
 * The orbit map of `scene` (handoff, «La carta a orbite»), filling its box:
 * the drawing under, the nodes over it as options of a list, one stop of Tab
 * with the arrows among them, and the legend. It never listens to the
 * pointer: hover is the stylesheet's.
 */
export function MapView({ scene, nameOf, onSelect, label }: MapViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const size = useBoxSize(box);
  const count = centreCount(scene);
  const layout = useMemo(
    () => (size ? layoutMap(scene, size.width, size.height, count) : null),
    [scene, size, count],
  );
  const order = useMemo(() => (layout ? optionOrder(layout) : []), [layout]);
  const keyboard = useMapKeyboard(order, scene.selectedId, onSelect);
  const faded = scene.faded;
  const context: OptionContext = {
    nameOf,
    selectedId: scene.selectedId,
    stop: keyboard.stop,
    fadedOf: (id) => (faded?.ids.has(id) ? faded.reason : undefined),
    register: keyboard.register,
    onSelect,
    onFocus: keyboard.onFocus,
    onBlur: (event: FocusEvent<HTMLElement>) => {
      keyboard.onBlur(event);
    },
  };

  return (
    <div ref={box} className={styles.map} data-mode={scene.mode}>
      {layout && (
        <>
          <MapDrawing layout={layout} fadedOf={context.fadedOf} />
          <div
            role={order.length > 0 ? "listbox" : undefined}
            aria-label={order.length > 0 ? label : undefined}
            className={styles.layer}
            onKeyDown={keyboard.onKeyDown}
          >
            <CentreDisc
              centre={layout.centre}
              scene={scene.centre}
              count={count}
              context={context}
            />
            {layout.systems.map((placed) => (
              <SystemCircle key={placed.system.id} placed={placed} context={context} />
            ))}
            {layout.nodes
              .filter((placed) => placed.role !== "dot")
              .map((placed) => (
                <NodeDot key={placed.node.id} placed={placed} context={context} />
              ))}
            {layout.lines.map(
              (line) =>
                line.caption && (
                  <span
                    key={line.key}
                    className={styles.caption}
                    aria-hidden="true"
                    style={{
                      left: `${line.caption.box.x}px`,
                      top: `${line.caption.box.y}px`,
                      width: `${line.caption.box.width}px`,
                    }}
                  >
                    {line.caption.text}
                  </span>
                ),
            )}
          </div>
          <MapLegend entries={scene.legend} row={scene.mode === "systems"} />
        </>
      )}
    </div>
  );
}
