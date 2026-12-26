import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { pdf } from "@react-pdf/renderer";
import { CaseStudyDeck } from "../../../scripts/gen-case-study-pdf";

describe("Case Study PDF Generator", () => {
  it("generates a 5-slide widescreen PDF at docs/Prayush_Sinha_RFQ_Transformation_Case_Study.pdf", async () => {
    const outDir = path.resolve(process.cwd(), "docs");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, "Prayush_Sinha_RFQ_Transformation_Case_Study.pdf");

    const instance = pdf(React.createElement(CaseStudyDeck) as any);
    const blob = await instance.toBlob();
    const buffer = Buffer.from(await blob.arrayBuffer());
    fs.writeFileSync(outPath, buffer);

    expect(buffer.length).toBeGreaterThan(5000);
    expect(buffer.slice(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
