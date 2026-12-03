// Google may read and reuse what is sent on the free tier, so obvious personal details are
// removed first. This is a safety net, not a guarantee: names and addresses get through.

const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>().,]+/g;
// Bangladeshi passport style: one or two letters and seven digits
const PASSPORT = /\b[A-Za-z]{1,2}\d{7}\b/g;
// Runs of ASCII or Bangla digits, possibly separated by spaces, dots, dashes or brackets
const NUMBER_RUN = /\+?[0-9০-৯](?:[\s().-]{0,2}[0-9০-৯])+/g;

// Phone and ID numbers have 10 or more digits (8 with a leading +). Shorter runs are left
// alone so that dates, years, scores and fees still reach the model.
const isPersonalNumber = (run: string) => {
  const digits = run.replace(/[^0-9০-৯]/g, "").length;
  return digits >= (run.startsWith("+") ? 8 : 10);
};

export const redact = (text: string) =>
  text
    .replace(EMAIL, "[email removed]")
    .replace(PASSPORT, "[ID removed]")
    .replace(NUMBER_RUN, (run) => (isPersonalNumber(run) ? "[number removed]" : run));
