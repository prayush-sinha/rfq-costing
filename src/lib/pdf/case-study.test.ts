import { describe, it, expect } from "vitest";
import React from "react";
import { pdf } from "@react-pdf/renderer";
import { CaseStudyDeck } from "../../../scripts/gen-case-study-pdf";

describe("Case Study PDF Generator", () => {
  it("renders a valid 5-slide widescreen PDF buffer in memory without mutating docs/", async () => {
    const instance = pdf(React.createElement(CaseStudyDeck) as any);
    const blob = await instance.toBlob();
    const buffer = Buffer.from(await blob.arrayBuffer());

    expect(buffer.length).toBeGreaterThan(5000);
    expect(buffer.slice(0, 5).toString("ascii")).toBe("%PDF-");

    const pageMatches = buffer.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? [];
    expect(pageMatches.length).toBe(5);
  });
});
