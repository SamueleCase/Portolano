import { useEffect, useState } from "react";

import { Card } from "../components/Card";
import { GlassPanel } from "../components/GlassPanel";
import { GroupHeader } from "../components/GroupHeader";
import { Tag } from "../components/Tag";
import { BackgroundCanvas } from "../design/background/BackgroundCanvas";
import { DrawnLine } from "../design/motion/DrawnLine";
import { bindMotionLevel, motionLevel } from "../design/motion/motionLevel";
import { Orbit, type OrbitPeriod } from "../design/motion/Orbit";
import { entrance } from "../design/motion/sequence";
import { MOTION } from "../design/tokens";
import { gallery } from "../i18n/gallery";
import { texts } from "../i18n/it";
import { motionSample, sample } from "./fixtures";
import styles from "./GlassPerformance.module.css";
import { GALLERY_SEED } from "./galleryOptions";

/** Three orbits around one centre, next ones turning in opposite directions. */
const ORBITS: ReadonlyArray<{ radius: number; period: OrbitPeriod; reverse: boolean }> = [
  { radius: 110, period: "short", reverse: true },
  { radius: 180, period: "medium", reverse: false },
  { radius: 250, period: "long", reverse: true },
];
const CENTRE = 260;

/**
 * The entrances play again as soon as the last one has ended and as long
 * again has passed, so that some are always moving during the measurement.
 */
const ENTRANCE_ROUND_MS =
  MOTION.entranceDelayMs +
  (motionSample.entrance.length - 1) * MOTION.entranceStepMs +
  2 * MOTION.entranceMs;

function Entrances() {
  const [round, setRound] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRound((current) => current + 1);
    }, ENTRANCE_ROUND_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  return (
    <ul key={round} className={styles.entrances}>
      {motionSample.entrance.map((name, index) => (
        <li key={name} {...entrance(index)}>
          <Tag name={name} variant="detail" />
        </li>
      ))}
    </ul>
  );
}

/**
 * The page of the glass measurement (DEC-028.6, DEC-051.8, `npm run
 * perf:glass`): the worst case of the restyle at the level «Scenografico»,
 * whatever the system asks. The constellation linked to the cursor under the
 * card of the menu blurred by 10 px, three orbits that turn, the lines of a
 * route, a card with the light of the cursor and entrances in sequence that
 * keep playing.
 */
export function GlassPerformance() {
  useEffect(() => bindMotionLevel(document.documentElement), []);
  useEffect(() => {
    motionLevel.force("full");
    return () => {
      motionLevel.force(undefined);
    };
  }, []);

  return (
    <>
      <BackgroundCanvas seed={GALLERY_SEED} />
      <div className={styles.window}>
        <GlassPanel as="header" className={styles.toolbar}>
          {gallery.glass.toolbar}
        </GlassPanel>
        <GlassPanel as="aside" variant="menu" spotlight className={styles.panel}>
          {gallery.glass.sidebar}
          <Entrances />
        </GlassPanel>
        <main className={styles.map}>
          <svg
            viewBox={`0 0 ${String(2 * CENTRE)} ${String(2 * CENTRE)}`}
            className={styles.orbits}
            aria-hidden="true"
          >
            {ORBITS.map(({ radius, period, reverse }) => (
              <Orbit key={radius} cx={CENTRE} cy={CENTRE} period={period} reverse={reverse}>
                <circle cx={CENTRE} cy={CENTRE} r={radius} className={styles.orbit} />
                <circle cx={CENTRE + radius} cy={CENTRE} r={8} className={styles.node} />
              </Orbit>
            ))}
            <DrawnLine
              d={`M${String(CENTRE)} ${String(CENTRE)} L 400 120`}
              className={styles.route}
            />
            <DrawnLine
              d={`M60 420 L ${String(CENTRE)} ${String(CENTRE)}`}
              delay={400}
              className={styles.route}
            />
          </svg>
        </main>
        <Card spotlight frame="accent" large className={styles.detail}>
          <h1 className={styles.title}>{gallery.glass.title}</h1>
          <GroupHeader number={1}>{texts.components.route.label}</GroupHeader>
          {sample.inherited}
        </Card>
      </div>
    </>
  );
}
