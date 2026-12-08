/**
 * "Am I eligible?" checklist content. Uses only facts marked VERIFIED in research/licensing-requirements.md
 * (fact ids in `fact`), each with its official citation. Unresolved items go in PENDING_CONFIRMATION.
 * Update this file whenever the facts register changes.
 */

export type EligibilityItem = {
  id: string;
  /** What the candidate confirms about themselves. */
  label: string;
  /** Short name used in the summary of what is still missing. */
  short: string;
  detail: string;
  citation: string;
  fact: string;
};

export const ELIGIBILITY_ITEMS: EligibilityItem[] = [
  {
    id: "age",
    short: "age 18+",
    label: "I am 18 or older (or will be by the time the license is issued).",
    detail: "You must be 18 to be licensed. NJDOL does not schedule anyone under 17 for the exam.",
    citation: "N.J.A.C. 12:90-8.2(h); form BPVC-003",
    fact: "F-21",
  },
  {
    id: "citizenship",
    short: "U.S. citizenship or declared intent",
    label: "I am a U.S. citizen, or I have declared my intent to become one.",
    detail:
      "Applicants with a declared intent can renew yearly for up to 5 years after the declaration; after that, proof of citizenship is needed.",
    citation: "N.J.S.A. 34:7-2 and 34:7-2.1; N.J.A.C. 12:90-8.2(h)",
    fact: "F-21",
  },
  {
    id: "experience",
    short: "3 months of experience or 30 days of approved training",
    label:
      "I have at least 3 months as a helper, apprentice or assistant to a licensed operator, OR 30 full working days of one-on-one training approved by the Bureau.",
    detail:
      "The training program is set by your employer's responsible management representative and must be approved by the Bureau within 5 days of starting. Only pertinent, full-time experience from the last 7 years counts. NJDOL's advisory AD-18G counts a training day as at least 5 hours of hands-on training while the plant is operating.",
    citation: "N.J.A.C. 12:90-8.2(c), 8.4, 8.5(a); NJDOL Advisory AD-18G",
    fact: "F-5",
  },
  {
    id: "logbook",
    short: "a logbook record",
    label: "My training or experience time is recorded in a logbook, with the required signatures.",
    detail:
      "The application asks for a copy of a valid, properly completed logbook showing hands-on training time. Operator logs must be a hardbound, consecutively numbered book, or an electronic log that can be printed on request.",
    citation: "N.J.A.C. 12:90-3.10(f), 8.5(a); form BPVC-003",
    fact: "F-7",
  },
  {
    id: "application",
    short: "form BPVC-003 with notarized endorsements",
    label:
      "I can complete form BPVC-003 with notarized Applicant and Management Endorsement Verifications.",
    detail:
      "An Engineer's Endorsement is not needed for low pressure applicants unless a licensed engineer trained you. One license classification per application. NJDOL quotes 4 to 6 weeks for processing.",
    citation: "N.J.A.C. 12:90-8.2(b), 8.2(e); form BPVC-003 (Rev. 2.2020)",
    fact: "F-6",
  },
  {
    id: "fee",
    short: "the $200 fee",
    label: "I can pay the $200 application and exam fee by check or money order.",
    detail:
      "The fee is nonrefundable, including if you fail or don't show up. Payable to “Commissioner of LWD”; no cash.",
    citation: "N.J.A.C. 12:90-8.2(k), 8.14(d); form BPVC-003",
    fact: "F-6, F-19",
  },
];

/** Verified facts about what happens after applying. */
export const AFTER_YOU_APPLY: { text: string; citation: string }[] = [
  {
    text: "The exam is a written exam given by an examiner. NJDOL tells you when and where to appear.",
    citation: "N.J.A.C. 12:90-8.14(a), (b), (e)",
  },
  { text: "Bring photo ID to the exam.", citation: "Form BPVC-003" },
  {
    text: "If you fail, you wait at least 3 months to retest. One re-examination within 6 months is included.",
    citation: "N.J.A.C. 12:90-8.16",
  },
  {
    text: "A first license is valid for 1 year. Renewal costs $80 for 1 year or $160 for 3 years.",
    citation: "N.J.A.C. 12:90-8.19; form MI-228",
  },
];

/** Things we could not confirm from official sources. Never state a number for these. */
export const PENDING_CONFIRMATION: string[] = [
  "Number of questions on the exam: no official count is published.",
  "Time limit: not stated in the regulation or on the application.",
  "Passing score: the regulation points to 65%, but NJDOL has not yet confirmed it applies to the low pressure license.",
  "Paper or computer exam, current test sites and schedule.",
  "An official list of exam topics (NJDOL refers to a “Boiler Operator Body of Knowledge” we have not obtained).",
];

export const NJDOL_PROGRAM_URL =
  "https://www.nj.gov/labor/safetyandhealth/programs-services/boiler-pressure-vessel-compliance";
