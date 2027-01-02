import { describe, expect, it } from "vitest";
import { officeDocumentSchema } from "../../modules/office/validation";

describe("Office document validation", () => {
  const valid = {
    kind: "SURAT_MASUK",
    referenceNumber: " 001/ADM ",
    subject: " Administrasi kantor ",
    documentDate: "2028-02-29",
  };

  it("normalizes document metadata", () => {
    expect(officeDocumentSchema.parse(valid)).toMatchObject({
      referenceNumber: "001/ADM",
      subject: "Administrasi kantor",
    });
  });

  it("rejects impossible calendar dates", () => {
    for (const documentDate of ["2027-02-29", "2028-02-30", "invalid"]) {
      expect(officeDocumentSchema.safeParse({ ...valid, documentDate }).success).toBe(false);
    }
  });

  it("rejects unsupported document kinds and empty references", () => {
    expect(officeDocumentSchema.safeParse({ ...valid, kind: "OTHER" }).success).toBe(false);
    expect(officeDocumentSchema.safeParse({ ...valid, referenceNumber: " " }).success).toBe(false);
  });

  it("rejects unexpected fields", () => {
    expect(officeDocumentSchema.safeParse({ ...valid, authorAccountId: "override" }).success).toBe(false);
  });
});
