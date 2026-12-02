// What's on people's minds this time of year in India — one short, relatable note per season, shown on the
// home page and the directory (components/global/seasonal-note.js).
//
// Why seasons (2026-12-03): Google Trends India for "psychologist" / "therapist" / "psychiatrist" over
// 5 years dips in Dec–Jan and rises in Apr–May and September (Sep 2026 was the 5-year high for
// "psychologist"). Each note names the real reason people look for help in that stretch and links to the
// matching concern, so the visit lands somewhere useful.
//
// Keep it gentle: no fear, no "act now". September carries a crisis line (Tele-MANAS) because it's
// Suicide Prevention Month.

export const SEASONS = [
  {
    key: "new-year", months: [1],
    eyebrow: "January",
    title: "New year, same heavy feeling?",
    text: "The resolutions are written, the holidays are over, and somehow you still feel low. That's more common than people admit — and it's a good time to talk it through.",
    cta: "Talk to a psychologist", href: "/therapy-for/depression", icon: "feather-sunrise",
  },
  {
    key: "exams", months: [2, 3],
    eyebrow: "Exam season",
    title: "Board exams at home? Everyone feels the pressure.",
    text: "Late nights, blank minds, comparisons with cousins — and parents who worry just as much. A few sessions can help a student sleep, focus and stop spiralling.",
    cta: "Psychologists for exam stress", href: "/therapy-for/stress", icon: "feather-book-open",
  },
  {
    key: "results-appraisals", months: [4, 5],
    eyebrow: "April – May",
    title: "Results, appraisals, a new financial year…",
    text: "Marks you didn't expect, a hike that didn't come, targets reset to zero. If work or results are keeping you up at night, you don't have to sort it out alone.",
    cta: "Talk about work stress", href: "/therapy-for/work-stress-burnout", icon: "feather-briefcase",
  },
  {
    key: "new-beginnings", months: [6, 7],
    eyebrow: "New city, new college, new job",
    title: "Everything is new — and a little lonely.",
    text: "Moving to a hostel, a PG or a new office can feel exciting and isolating at the same time. Homesickness and anxiety in the first months are normal, and talking helps.",
    cta: "Psychologists for anxiety", href: "/therapy-for/anxiety", icon: "feather-map",
  },
  {
    key: "overthinking", months: [8],
    eyebrow: "Monsoon blues",
    title: "Grey skies, racing thoughts?",
    text: "Some weeks the mind just won't switch off. Overthinking, low energy and short tempers have reasons — a psychologist can help you find yours.",
    cta: "Find a psychologist", href: "/view-all-therapist", icon: "feather-cloud-drizzle",
  },
  {
    key: "suicide-prevention", months: [9],
    eyebrow: "September · Suicide Prevention Month",
    title: "If you're struggling, please talk to someone today.",
    text: "Reaching out is not a weakness. Our psychologists listen without judgement, online or in person. If you or someone you know is in danger right now, call Tele-MANAS on 1800-89-14416 (free, 24×7).",
    cta: "Talk to a psychologist", href: "/view-all-therapist", icon: "feather-heart",
    crisis: { label: "Call Tele-MANAS · 1800-89-14416", tel: "18008914416" },
  },
  {
    key: "festive", months: [10, 11],
    eyebrow: "Mental Health Day & festive season",
    title: "Festive season, family time… and family pressure.",
    text: "Lights, guests and endless questions — \"shaadi kab?\", \"job kaisi chal rahi hai?\". Celebrations can bring up old tensions. It's okay to need a space that's just yours.",
    cta: "Psychologists for family & relationships", href: "/therapy-for/relationships", icon: "feather-sun",
  },
  {
    key: "year-end", months: [12],
    eyebrow: "Year end",
    title: "Running on empty before the year ends?",
    text: "Year-end deadlines, parties you don't feel like going to, and a quiet sense that the year slipped by. Burnout is real — start the new year a little lighter.",
    cta: "Talk about burnout", href: "/therapy-for/work-stress-burnout", icon: "feather-battery",
  },
];

// month in India (IST), 1–12
export const istMonth = (now = Date.now()) => new Date(now + 330 * 60000).getUTCMonth() + 1;

export const seasonFor = (now = Date.now()) => {
  const m = istMonth(now);
  return SEASONS.find((s) => s.months.includes(m)) || SEASONS[0];
};
