import { describe, expect, it } from "vitest";

import { createSpotlight, spotlightPoint } from "./spotlight";
import { ManualPointer, placedElement } from "./testPointer";

const box = { left: 50, top: 20, width: 300, height: 200 };

describe("spotlightPoint", () => {
  it("is the pointer from the top-left corner of the card", () => {
    expect(spotlightPoint(box, { x: 80, y: 60 })).toEqual({ x: 30, y: 40 });
  });

  it("is nothing outside the card", () => {
    expect(spotlightPoint(box, { x: 351, y: 60 })).toBeUndefined();
  });
});

function setup() {
  const pointer = new ManualPointer();
  const element = placedElement(box);
  const remove = createSpotlight(pointer).add(element);
  return { pointer, element, remove };
}

describe("the light of the cursor", () => {
  it("puts the centre of the light under the pointer", () => {
    const { pointer, element } = setup();

    pointer.moveTo({ x: 80, y: 60 });

    expect(element.style.getPropertyValue("--spot-x")).toBe("30px");
    expect(element.style.getPropertyValue("--spot-y")).toBe("40px");
  });

  it("switches off when the pointer leaves the card", () => {
    const { pointer, element } = setup();
    pointer.moveTo({ x: 80, y: 60 });

    pointer.moveTo({ x: 10, y: 60 });

    expect(element.style.getPropertyValue("--spot-x")).toBe("");
  });

  it("switches off when the card stops being lit", () => {
    const { pointer, element, remove } = setup();
    pointer.moveTo({ x: 80, y: 60 });

    remove();

    expect(element.style.getPropertyValue("--spot-y")).toBe("");
  });
});
