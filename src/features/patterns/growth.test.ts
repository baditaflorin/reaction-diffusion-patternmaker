import { describe, expect, it, vi } from "vitest";
import { CpuGrayScottEngine } from "./CpuGrayScottEngine";
import { PRESETS } from "./presets";
import { DEFAULT_SETTINGS, applyPresetToSettings } from "./settings";

const SIZE = 128;

function grow(presetIndex: number, steps: number) {
  vi.stubGlobal(
    "ImageData",
    class {
      data: Uint8ClampedArray;
      constructor(width: number, height: number) {
        this.data = new Uint8ClampedArray(width * height * 4);
      }
    },
  );
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({ putImageData: () => undefined }),
  } as unknown as HTMLCanvasElement;
  const preset = PRESETS[presetIndex];
  const engine = new CpuGrayScottEngine(
    canvas,
    // The app offers 256 cells and more; 128 keeps the test short.
    {
      ...applyPresetToSettings(DEFAULT_SETTINGS, preset),
      resolution: SIZE as 256,
    },
    preset,
  );
  engine.step(steps);
  return engine.snapshot();
}

describe("the patterns grow", () => {
  it.each(PRESETS.map((preset, index) => [preset.name, index] as const))(
    "%s is a smooth drawing, not a checkerboard and not empty",
    async (_name, index) => {
      const { state } = await grow(index, 2500);
      let filled = 0;
      let jump = 0;
      for (let y = 0; y < SIZE; y += 1) {
        for (let x = 0; x < SIZE; x += 1) {
          const v = state[(y * SIZE + x) * 2 + 1];
          const right = state[(y * SIZE + ((x + 1) % SIZE)) * 2 + 1];
          if (v > 0.15) filled += 1;
          jump += Math.abs(v - right);
        }
      }
      // A checkerboard jumps by about 0.4 from one cell to the next.
      expect(jump / (SIZE * SIZE)).toBeLessThan(0.05);
      expect(filled / (SIZE * SIZE)).toBeGreaterThan(0.03);
    },
  );
});
