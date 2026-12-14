import type { CSSProperties, FocusEvent, ReactNode } from "react";

import { classNames } from "../../components/classNames";
import { visibleText } from "../../components/visibleText";
import { entrance } from "../../design/motion/sequence";
import type { PlacedCentre, PlacedLabel, PlacedNode, PlacedSystem } from "./layoutTypes";
import styles from "./MapView.module.css";
import type { MapCentre } from "./sceneTypes";

/** What every control of the map gets from the map: its name, its state, its keys. */
export interface OptionContext {
  nameOf: (id: string) => string;
  selectedId: string | null;
  stop: string | null;
  fadedOf: (id: string) => string | undefined;
  register: (id: string) => (element: HTMLElement | null) => void;
  onSelect: (id: string) => void;
  onFocus: (id: string) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

type Style = CSSProperties & Record<`--${string}`, string>;

/** The box of a circle, as the style of an element placed on the map. */
function circleStyle(circle: { x: number; y: number; r: number }, order: number): Style {
  const motion = entrance(order);
  return {
    ...motion.style,
    left: `${circle.x - circle.r}px`,
    top: `${circle.y - circle.r}px`,
    width: `${circle.r * 2}px`,
    height: `${circle.r * 2}px`,
  };
}

/** One control of the map: a node, a system, the folder at the centre (an option of the list). */
function Option({
  id,
  context,
  className,
  style,
  children,
  ...data
}: {
  id: string;
  context: OptionContext;
  className: string | undefined;
  style: Style;
  children?: ReactNode;
} & Record<`data-${string}`, string | undefined>) {
  return (
    <div
      ref={context.register(id)}
      role="option"
      aria-selected={context.selectedId === id}
      aria-label={context.nameOf(id)}
      tabIndex={context.stop === id ? 0 : -1}
      className={classNames(className, entrance(0).className)}
      style={style}
      data-faded={context.fadedOf(id)}
      onClick={() => {
        context.onSelect(id);
      }}
      onFocus={() => {
        context.onFocus(id);
      }}
      onBlur={context.onBlur}
      {...data}
    >
      {children}
    </div>
  );
}

/** The label of a node, placed in the box its node gives it. */
function Label({
  label,
  node,
  hidden,
}: {
  label: PlacedLabel;
  node: PlacedNode;
  hidden?: boolean;
}) {
  const origin = { x: node.x - node.r, y: node.y - node.r };
  return (
    <span
      className={styles.label}
      data-side={label.anchor.side}
      data-large={label.large ? "" : undefined}
      data-compact={label.compact ? "" : undefined}
      aria-hidden={hidden ? "true" : undefined}
      style={{
        left: `${label.box.x - origin.x}px`,
        top: `${label.box.y - origin.y}px`,
        width: `${label.box.width}px`,
      }}
    >
      {visibleText(node.node.name)}
    </span>
  );
}

/** The disc at the centre: the folder, a control (S7), or the document, only a text. */
export function CentreDisc({
  centre,
  scene,
  count,
  context,
}: {
  centre: PlacedCentre;
  scene: MapCentre;
  count: string;
  context: OptionContext;
}) {
  const style: Style = {
    ...circleStyle(centre, 1),
    ...(centre.halo === null ? {} : { "--halo": `${centre.halo - centre.r}px` }),
  };
  // The document has its count for title (S11); a folder its name over its count.
  const text =
    centre.id === null ? (
      <span className={styles.centreName} data-root="">
        {count}
      </span>
    ) : (
      <>
        <span className={styles.centreName}>{visibleText(scene.name)}</span>
        <span className={styles.centreCount}>{count}</span>
      </>
    );
  return centre.id === null ? (
    // The document is no node to select: its name and count are said by the index.
    <div
      className={classNames(styles.centre, entrance(0).className)}
      style={style}
      aria-hidden="true"
    >
      {text}
    </div>
  ) : (
    <Option id={centre.id} context={context} className={styles.centre} style={style}>
      {text}
    </Option>
  );
}

/** A subfolder on the orbit (3b): its name and count in its dotted circle. */
export function SystemCircle({
  placed,
  context,
}: {
  placed: PlacedSystem;
  context: OptionContext;
}) {
  const { system } = placed;
  return (
    <Option
      id={system.id}
      context={context}
      className={styles.system}
      style={circleStyle(placed, placed.order)}
      data-open={system.open ? "" : undefined}
    >
      <span className={styles.systemName}>{visibleText(system.name)}</span>
      <span className={styles.systemCount}>{system.count}</span>
    </Option>
  );
}

/** A node of an orbit or of the open system, or a node not supported, with its label. */
export function NodeDot({ placed, context }: { placed: PlacedNode; context: OptionContext }) {
  const { node } = placed;
  const style: Style = {
    ...circleStyle(placed, placed.order),
    ...(node.color ? { "--node-color": node.color } : {}),
    ...(placed.halo === null ? {} : { "--halo": `${placed.halo - placed.r}px` }),
  };
  const label = placed.label && <Label label={placed.label} node={placed} />;
  if (node.ghost) {
    // A node of a preview is not there yet: only its name, the circle is drawn dashed.
    return (
      <div className={styles.ghostBox} style={style} aria-hidden="true">
        {label}
      </div>
    );
  }
  return (
    <Option
      id={node.id}
      context={context}
      className={styles.node}
      style={style}
      data-kind={node.kind}
    >
      {label}
    </Option>
  );
}
