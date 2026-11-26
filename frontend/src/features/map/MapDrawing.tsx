import { MOTION } from "../../design/tokens";
import { DrawnLine } from "../../design/motion/DrawnLine";
import { FadingLine } from "../../design/motion/FadingLine";
import { Orbit } from "../../design/motion/Orbit";
import { entrance } from "../../design/motion/sequence";
import { classNames } from "../../components/classNames";
import type { Circle } from "./geometry";
import type { MapLayout, PlacedLine, PlacedNode } from "./layoutTypes";
import styles from "./MapView.module.css";

/** The delay of a line: 300 ms for the first (2a), 400 ms more for each next one. */
function delayOf(line: PlacedLine): number {
  return Math.min(MOTION.drawOwnDelayMaxMs, 300 + line.order * 400);
}

function Line({ line }: { line: PlacedLine }) {
  const props = {
    d: line.d,
    className: styles.line,
    "data-kind": line.kind,
    "data-tone": line.tone,
    delay: delayOf(line),
  };
  return line.dashed ? <FadingLine {...props} data-dashed="" /> : <DrawnLine {...props} />;
}

/** A dashed circle that turns on itself: a node not supported (S11), the place of the first one (S9). */
function Ring({ circle, className }: { circle: Circle; className: string | undefined }) {
  return (
    <Orbit cx={circle.x} cy={circle.y} period="ring">
      <circle cx={circle.x} cy={circle.y} r={circle.r} className={className} />
    </Orbit>
  );
}

/** A node the map draws without a control: a dot of a closed system, a node of a preview. */
function Mark({ node, faded }: { node: PlacedNode; faded: string | undefined }) {
  const motion = entrance(node.order);
  return (
    <circle
      cx={node.x}
      cy={node.y}
      r={node.r}
      className={classNames(node.node.ghost ? styles.ghost : styles.dot, motion.className)}
      style={{ ...motion.style, ...(node.node.color ? { fill: node.node.color } : {}) }}
      data-kind={node.node.kind}
      data-faded={faded}
    />
  );
}

/**
 * The drawing under the nodes, hidden from the screen readers (the nodes
 * and the index say it in words): the dotted orbits turning in opposite
 * directions, the lines drawing themselves, the dots of the closed systems
 * and the dashed circles.
 */
export function MapDrawing({
  layout,
  fadedOf,
}: {
  layout: MapLayout;
  fadedOf: (id: string) => string | undefined;
}) {
  const { centre, placeholder } = layout;
  return (
    <svg
      className={styles.drawing}
      width={layout.width}
      height={layout.height}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      aria-hidden="true"
    >
      {layout.orbits.map((orbit) => (
        <Orbit
          key={orbit.dash}
          cx={centre.x}
          cy={centre.y}
          period={orbit.period}
          reverse={orbit.reverse}
        >
          <circle
            cx={centre.x}
            cy={centre.y}
            r={orbit.r}
            className={styles.orbit}
            data-dash={orbit.dash}
          />
          {orbit.rider && (
            <circle
              cx={centre.x + orbit.r * Math.cos((orbit.rider.degrees * Math.PI) / 180)}
              cy={centre.y + orbit.r * Math.sin((orbit.rider.degrees * Math.PI) / 180)}
              r={orbit.rider.r}
              className={styles.rider}
              data-tone={orbit.rider.tone}
            />
          )}
        </Orbit>
      ))}
      {layout.lines.map((line) => (
        <Line key={line.key} line={line} />
      ))}
      {placeholder && (
        <>
          <DrawnLine
            d={`M${centre.x} ${centre.y} L${placeholder.x} ${placeholder.y}`}
            className={styles.line}
            data-kind="route"
            delay={600}
          />
          <Ring circle={placeholder} className={styles.placeholder} />
          <path
            className={styles.plus}
            d={`M${placeholder.x} ${placeholder.y - placeholder.r * 0.4}v${placeholder.r * 0.8}M${placeholder.x - placeholder.r * 0.4} ${placeholder.y}h${placeholder.r * 0.8}`}
          />
        </>
      )}
      {layout.nodes.map((node) => {
        if (node.role === "unsupported") {
          return <Ring key={node.node.id} circle={node} className={styles.unsupported} />;
        }
        return node.role === "dot" || node.node.ghost ? (
          <Mark key={node.node.id} node={node} faded={fadedOf(node.node.id)} />
        ) : null;
      })}
    </svg>
  );
}
