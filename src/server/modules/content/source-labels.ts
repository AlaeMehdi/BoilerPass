/**
 * Short public names for the references in research/official-references.md.
 * Keep in step with that file when a question cites a new reference.
 */
const LABELS: Record<string, string> = {
  "REF-001": "N.J.A.C. 12:90 (New Jersey boiler regulations)",
  "REF-002": "NJDOL Bureau of Boiler and Pressure Vessel Compliance",
  "REF-003": "NJDOL license application, form BPVC-003",
  "REF-004": "NJDOL Guidelines for Logbooks",
  "REF-006": "NJDOL reprint of N.J.S.A. 34:7 and N.J.A.C. 12:90",
  "REF-007": "NJDOL Advisory AD-18G",
  "REF-008": "NJDOL license renewal form MI-228",
  "REF-011": "47 N.J.R. 3041(a), amendment to N.J.A.C. 12:90",
  "REF-014": "ASME Boiler and Pressure Vessel Code, Section IV",
};

export function sourceLabel(ref: string): string {
  return LABELS[ref] ?? ref;
}
