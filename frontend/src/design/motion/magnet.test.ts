import { describe, expect, it } from "vitest";

import { createMagnet, magnetPull } from "./magnet";
import { createMotionLevel } from "./motionLevel";
import { ManualPointer, placedElement } from "./testPointer";

const box = { left: 100, top: 100, width: 100, height: 40 };

describe("magnetPull", () => {
  it("pulls by 0.16 of the horizontal and 0.28 of the vertical distance from the centre", () => {
    const pull = magnetPull(box, { x: 210, y: 130 });

    expect(pull?.x).toBeCloseTo(60 * 0.16, 5);
    expect(pull?.y).toBeCloseTo(10 * 0.28, 5);
  });

  it("reaches 36 px beyond the edge", () => {
    expect(magnetPull(box, { x: 235, y: 120 })).toBeDefined();
  });

  it("leaves the element at rest farther than 36 px", () => {
    expect(magnetPull(box, { x: 237, y: 120 })).toBeUndefined();
  });

  it("leaves the element at rest without a pointer", () => {
    expect(magnetPull(box, undefined)).toBeUndefined();
  });
});

function setup(level = createMotionLevel(undefined)) {
  const pointer = new ManualPointer();
  const magnet = createMagnet(level, pointer);
  const element = placedElement(box);
  const remove = magnet.add(element);
  return { pointer, element, remove, level, magnet };
}

describe("the magnet", () => {
  it("moves the element towards the pointer with `translate`", () => {
    const { pointer, element } = setup();

    pointer.moveTo({ x: 160, y: 130 });

    expect(element.style.translate).toBe("1.6px 2.8px");
  });

  it("lets the element go back to rest when the pointer goes away", () => {
    const { pointer, element } = setup();
    pointer.moveTo({ x: 160, y: 130 });

    pointer.moveTo({ x: 600, y: 600 });

    expect(element.style.translate).toBe("");
  });

  it("measures from the place at rest, not from where the pull moved it", () => {
    const { pointer, element } = setup();
    pointer.moveTo({ x: 160, y: 130 });
    // The box as the browser reports it once the element has moved.
    element.getBoundingClientRect = () =>
      DOMRect.fromRect({ x: 101.6, y: 102.8, width: 100, height: 40 });

    pointer.moveTo({ x: 160, y: 130 });

    expect(element.style.translate).toBe("1.6px 2.8px");
  });

  it("does not move anything with «Fermo»", () => {
    const level = createMotionLevel(undefined);
    level.setPreference(true);
    const { pointer, element } = setup(level);

    pointer.moveTo({ x: 160, y: 130 });

    expect(element.style.translate).toBe("");
  });

  it("puts the element back at rest when it stops being magnetic", () => {
    const { pointer, element, remove } = setup();
    pointer.moveTo({ x: 160, y: 130 });

    remove();

    expect(element.style.translate).toBe("");
  });

  it("stops following the pointer without elements", () => {
    const { pointer, remove } = setup();

    remove();

    expect(pointer.subscribers()).toBe(0);
  });

  it("goes back to rest when the level turns to «Fermo», with the pointer still", () => {
    const { pointer, element, level } = setup();
    pointer.moveTo({ x: 160, y: 130 });

    level.setPreference(true);

    expect(element.style.translate).toBe("");
  });
});
