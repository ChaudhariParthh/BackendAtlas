import { describe, expect, it } from "vitest";
import { extractFencedCodeBlocks } from "../../src/lib/technology-code";

describe("technology Markdown code extraction", () => {
  it.each(["\n", "\r\n"])("extracts code with %j line endings", (newline) => {
    const fence = "```";
    const markdown = `Intro${newline}${newline}${fence}python${newline}print("atlas")${newline}${fence}${newline}`;
    expect(extractFencedCodeBlocks(markdown)).toEqual([
      { language: "python", code: 'print("atlas")' },
    ]);
  });
});
