import { expect, test } from "vitest";
import {
  decodeImage,
  imageKey,
  imagePath,
  isImageId,
  MAX_IMAGE_CHARS,
  validImage,
} from "./questionImages";

const png = "data:image/png;base64,iVBORw0KGgo=";

test("accepts compressed PNG, JPEG and WebP data", () => {
  expect(validImage(png)).toBe(png);
  expect(validImage("data:image/jpeg;base64,/9j/4AAQ")).toBeDefined();
  expect(validImage("data:image/webp;base64,UklGRg==")).toBeDefined();
});

test("refuses other types, scripts and oversized pictures", () => {
  expect(validImage("data:image/svg+xml;base64,PHN2Zz4=")).toBeUndefined();
  expect(validImage("data:text/html;base64,PGgxPg==")).toBeUndefined();
  expect(validImage("https://example.com/a.png")).toBeUndefined();
  expect(validImage(42)).toBeUndefined();
  expect(validImage(`data:image/png;base64,${"A".repeat(MAX_IMAGE_CHARS)}`)).toBeUndefined();
});

test("image ids are UUIDs, so they never clash with participant selfies", () => {
  const id = "3f1c2b8e-9d4a-4c7e-8b1a-2e5f6a7b8c9d";
  expect(isImageId(id)).toBe(true);
  expect(isImageId("../etc")).toBe(false);
  expect(imageKey(id)).toBe(`image-${id}`);
  expect(imagePath("AB12CD", id)).toBe(`/api/games/AB12CD/images/${id}`);
});

test("decodes the stored data back to bytes and a safe type", () => {
  const { mime, data } = decodeImage(png);
  expect(mime).toBe("image/png");
  expect(data.subarray(1, 4).toString()).toBe("PNG");
});
