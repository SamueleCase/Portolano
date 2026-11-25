import { useState } from "react";

import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { GlassPanel } from "../../components/GlassPanel";
import { GroupHeader } from "../../components/GroupHeader";
import { Tag } from "../../components/Tag";
import { DrawnLine } from "../../design/motion/DrawnLine";
import { useMotionLevel } from "../../design/motion/motionLevel";
import { Orbit } from "../../design/motion/Orbit";
import { ProgressCounter } from "../../design/motion/ProgressCounter";
import { entrance } from "../../design/motion/sequence";
import { TracedPath } from "../../design/motion/TracedPath";
import { gallery } from "../../i18n/gallery";
import { texts } from "../../i18n/it";
import { motionSample, sample } from "../fixtures";
import styles from "../Gallery.module.css";
import { GallerySection, Specimen } from "../GallerySection";
import motion from "./MotionSection.module.css";

const { orbits, progressSteps } = motionSample;

/** The loading counter and the P of the mark, moved on by «Avanti». */
function Loading() {
  const [step, setStep] = useState(2);
  const value = progressSteps[step] ?? 0;
  return (
    <div className={motion.loading}>
      <svg viewBox="0 0 64 64" className={motion.mark} aria-hidden="true">
        <path d={motionSample.mark} className={motion.trace} />
        <TracedPath d={motionSample.mark} value={value} className={motion.traced} />
      </svg>
      <ProgressCounter value={value} className={motion.counter} data-testid="motion-counter" />
      <Button
        onClick={() => {
          setStep((current) => (current + 1) % progressSteps.length);
        }}
      >
        {texts.editor.next}
      </Button>
    </div>
  );
}

/** Two orbits next to each other, turning in opposite directions. */
function Orbits() {
  const { centre, outer, inner } = orbits;
  return (
    <svg viewBox="0 0 240 240" className={motion.figure} aria-hidden="true">
      <Orbit cx={centre} cy={centre} period="long">
        <circle
          cx={centre}
          cy={centre}
          r={outer}
          className={motion.orbit}
          data-testid="motion-orbit"
        />
        <circle cx={centre + outer} cy={centre} r={6} className={motion.nodeSsh} />
      </Orbit>
      <Orbit cx={centre} cy={centre} period="short" reverse>
        <circle cx={centre} cy={centre} r={inner} className={motion.orbit} />
        <circle cx={centre} cy={centre + inner} r={5} className={motion.nodeRdp} />
      </Orbit>
      <circle cx={centre} cy={centre} r={inner / 2} className={motion.centre} />
    </svg>
  );
}

/**
 * The motion of the restyle (handoff, «Movimento»): every primitive, with
 * the level chosen by "Riduci movimento" in the header. A change of level
 * plays the entrances and the lines again, as the tables do.
 */
export function MotionSection() {
  const level = useMotionLevel();
  // No caption of the gallery names these primitives yet: they are new
  // strings, empty until confirmed; the section borrows the nearest title.
  return (
    <GallerySection id="motion" title={texts.preferences.groups.appearance}>
      <div key={level} className={styles.grid}>
        <Specimen label="">
          <ul className={styles.column}>
            {motionSample.entrance.map((name, index) => (
              <li key={name} {...entrance(index)} data-testid={`motion-entrance-${String(index)}`}>
                <Tag name={name} variant="detail" />
              </li>
            ))}
          </ul>
        </Specimen>
        <Specimen label={texts.components.route.label}>
          <svg viewBox="0 0 240 160" className={motion.figure} aria-hidden="true">
            <DrawnLine d={motionSample.route} className={motion.route} data-testid="motion-line" />
            <DrawnLine d={motionSample.inherit} delay={400} className={motion.inherit} />
          </svg>
        </Specimen>
        <Specimen label="">
          <Orbits />
        </Specimen>
        <Specimen label={gallery.caption.progress}>
          <Loading />
        </Specimen>
        <Specimen label="">
          <div className={styles.column}>
            <Button variant="primary" size="hero" arrow magnetic>
              {texts.details.actions.connect}
            </Button>
            <Button variant="primary" size="wide" magnetic>
              {texts.editor.save}
            </Button>
          </div>
        </Specimen>
        <Specimen label={gallery.caption.cards}>
          <div className={styles.column}>
            <Card spotlight frame="accent" large className={motion.card} data-testid="motion-card">
              <GroupHeader number={1}>{texts.components.route.label}</GroupHeader>
              {sample.inherited}
            </Card>
            <GlassPanel variant="menu" spotlight>
              <GroupHeader number={2} tone="accent-2">
                {texts.details.credential.heading}
              </GroupHeader>
            </GlassPanel>
          </div>
        </Specimen>
      </div>
    </GallerySection>
  );
}
