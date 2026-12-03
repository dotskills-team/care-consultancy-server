// SAMPLE content from the page design. None of it is verified: seedResources.ts creates
// it as drafts only.

export const SAMPLE_BODY = [
  "This is sample text. Replace it with the real article before publishing.",
  "## A section heading",
  "Leave a blank line between paragraphs. Start a line with ## to make a heading.",
  "- Start lines with a dash to make a list\n- Each line becomes one point",
].join("\n\n");

export const demoGuides = [
  { title: "Study in Europe: Step by Step", excerpt: "From choosing a country to landing on campus, the full journey in the order you will actually do it.", icon: "Map", category: "Getting started" },
  { title: "Student Visa Preparation", excerpt: "The documents, bank statements and interview preparation most European student visas ask for.", icon: "ShieldCheck", category: "Visa" },
  { title: "Writing a Strong Statement of Purpose", excerpt: "How to structure your SOP, what admission teams look for and the mistakes to avoid.", icon: "PenLine", category: "Application" },
  { title: "How to Find Scholarships", excerpt: "Where university and government funding is announced, and how to plan around the deadlines.", icon: "Award", category: "Funding" },
  { title: "Budgeting for Your Studies", excerpt: "Tuition, living costs, insurance and travel: how to build a realistic budget before you apply.", icon: "Wallet", category: "Funding" },
  { title: "Before You Fly", excerpt: "Accommodation, packing, money and the first-week tasks to sort out after you arrive.", icon: "PlaneTakeoff", category: "Pre-departure" },
];

// The images are files in the frontend's public/ folder
export const demoPosts = [
  { title: "How to Choose the Right Study Destination for You", excerpt: "Course quality, total cost, language, work rules and life after graduation: a simple way to compare countries before you shortlist universities.", category: "Destinations", image: "/images/hero-2.jpg", isFeatured: true },
  { title: "Do You Always Need IELTS?", excerpt: "When universities may accept other proof of English, and what to check first.", category: "Admissions", image: "/images/form-student.jpg" },
  { title: "5 Application Mistakes to Avoid", excerpt: "Small errors that delay an application, and how to catch them early.", category: "Application", image: "/images/consultant.jpg" },
  { title: "Your First Month Abroad", excerpt: "Settling in, registering locally and finding your community.", category: "Student life", image: "/images/hero-3.jpg" },
];

export const demoIntakes = [
  { title: "Spring 2027 (January)", countries: ["Malta", "Romania"], deadline: "2026-12-10" },
  { title: "Spring 2027 (February)", countries: ["Spain", "Netherlands"], deadline: "2026-12-20" },
  { title: "Autumn 2027 (August)", countries: ["Sweden", "Finland"], deadline: "2027-01-15" },
  { title: "Autumn 2027 (September)", countries: ["Netherlands", "Spain", "Italy"], deadline: "2027-05-01" },
  { title: "Autumn 2027 (October)", countries: ["Italy", "Romania", "Malta"], deadline: "2027-07-15" },
];
