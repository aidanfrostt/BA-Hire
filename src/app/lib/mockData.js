// ============================================================
// Mock Data for BA Hiring System POC
// ============================================================

export const behavioralQuestions = [
  {
    id: 1,
    question: "How do you handle a situation where a potential customer shows no interest in the product?",
    options: [
      { text: "Walk away and find someone else", weight: 1 },
      { text: "Try a different angle or topic to engage them", weight: 4 },
      { text: "Keep pushing the product regardless", weight: 2 },
      { text: "Ask open-ended questions to understand their needs first", weight: 5 },
    ],
  },
  {
    id: 2,
    question: "You're at an event and your setup isn't drawing any foot traffic. What do you do?",
    options: [
      { text: "Wait patiently for people to come to you", weight: 1 },
      { text: "Rearrange the display and actively approach passersby", weight: 5 },
      { text: "Call your manager for instructions", weight: 2 },
      { text: "Start packing up early", weight: 0 },
    ],
  },
  {
    id: 3,
    question: "A customer complains about a product you're promoting. How do you respond?",
    options: [
      { text: "Acknowledge their concern and offer to connect them with support", weight: 5 },
      { text: "Tell them they're wrong", weight: 0 },
      { text: "Ignore the complaint and move on to the next person", weight: 1 },
      { text: "Agree with everything they say to avoid conflict", weight: 2 },
    ],
  },
  {
    id: 4,
    question: "How would you describe your experience with social media marketing?",
    options: [
      { text: "I don't use social media", weight: 0 },
      { text: "I use it personally but not professionally", weight: 2 },
      { text: "I've run campaigns and understand analytics", weight: 5 },
      { text: "I post occasionally for brands I like", weight: 3 },
    ],
  },
  {
    id: 5,
    question: "You need to learn about a new product in 30 minutes before an event. What's your approach?",
    options: [
      { text: "Skim the brochure and wing it", weight: 2 },
      { text: "Focus on key selling points and practice a quick pitch", weight: 5 },
      { text: "Memorize every technical specification", weight: 3 },
      { text: "Tell the client you can't do it on such short notice", weight: 0 },
    ],
  },
  {
    id: 6,
    question: "How do you stay motivated during long shifts at promotional events?",
    options: [
      { text: "I set small goals throughout the day", weight: 5 },
      { text: "I take frequent breaks", weight: 2 },
      { text: "I rely on caffeine", weight: 1 },
      { text: "I find it difficult to stay energized", weight: 0 },
    ],
  },
  {
    id: 7,
    question: "A teammate isn't pulling their weight at a group event. What do you do?",
    options: [
      { text: "Complain to the manager immediately", weight: 1 },
      { text: "Pick up the slack without saying anything", weight: 3 },
      { text: "Have a respectful conversation with them about splitting tasks", weight: 5 },
      { text: "Ignore it — it's not your problem", weight: 0 },
    ],
  },
  {
    id: 8,
    question: "What's your biggest strength as a brand ambassador?",
    options: [
      { text: "My ability to connect with people quickly", weight: 5 },
      { text: "My product knowledge", weight: 4 },
      { text: "My appearance", weight: 2 },
      { text: "I'm not sure yet", weight: 1 },
    ],
  },
  {
    id: 9,
    question: "How do you handle working in a new city or unfamiliar location?",
    options: [
      { text: "I research the area and plan logistics in advance", weight: 5 },
      { text: "I figure it out when I get there", weight: 2 },
      { text: "I prefer not to travel", weight: 0 },
      { text: "I ask the team for tips and recommendations", weight: 4 },
    ],
  },
  {
    id: 10,
    question: "Describe your ideal brand ambassador role:",
    options: [
      { text: "High energy events with lots of crowd interaction", weight: 5 },
      { text: "Quiet one-on-one product demos", weight: 3 },
      { text: "Online / social media only", weight: 3 },
      { text: "Anything that pays well", weight: 1 },
    ],
  },
];

export const interviewQuestions = [
  "Tell me about a time you successfully persuaded someone to try something new.",
  "Describe a challenging situation you faced while working with a team. How did you handle it?",
  "How do you prepare for representing a brand you're unfamiliar with?",
  "What makes you stand out from other brand ambassadors?",
  "Tell me about a time you received negative feedback. How did you respond?",
];

export const mockRegionalScores = {
  "New York": { avgScore: 72, totalBAs: 234 },
  "Los Angeles": { avgScore: 68, totalBAs: 189 },
  "Chicago": { avgScore: 70, totalBAs: 145 },
  "Miami": { avgScore: 74, totalBAs: 167 },
  "Houston": { avgScore: 66, totalBAs: 112 },
  "Atlanta": { avgScore: 71, totalBAs: 198 },
  "San Francisco": { avgScore: 75, totalBAs: 156 },
  "Dallas": { avgScore: 69, totalBAs: 134 },
};

export const mockJobs = [
  {
    id: 1,
    title: "Nike Pop-Up Event Ambassador",
    brand: "Nike",
    location: "New York, NY",
    pay: "$25/hr",
    type: "Event",
    match: 94,
    description: "Join Nike's team for a 3-day pop-up sneaker launch in SoHo.",
  },
  {
    id: 2,
    title: "Red Bull Street Team",
    brand: "Red Bull",
    location: "Miami, FL",
    pay: "$22/hr",
    type: "Street",
    match: 88,
    description: "Distribute samples and engage with college students across Miami.",
  },
  {
    id: 3,
    title: "Apple Product Demo Specialist",
    brand: "Apple",
    location: "San Francisco, CA",
    pay: "$30/hr",
    type: "In-Store",
    match: 82,
    description: "Demonstrate new Apple products at flagship retail locations.",
  },
  {
    id: 4,
    title: "Sephora Beauty Ambassador",
    brand: "Sephora",
    location: "Los Angeles, CA",
    pay: "$23/hr",
    type: "Retail",
    match: 79,
    description: "Promote new beauty launches and provide personalized consultations.",
  },
  {
    id: 5,
    title: "Monster Energy Festival Rep",
    brand: "Monster Energy",
    location: "Austin, TX",
    pay: "$20/hr",
    type: "Festival",
    match: 75,
    description: "Represent Monster Energy at SXSW and other Austin festivals.",
  },
  {
    id: 6,
    title: "Samsung Galaxy Launch Event",
    brand: "Samsung",
    location: "Chicago, IL",
    pay: "$28/hr",
    type: "Launch Event",
    match: 71,
    description: "Showcase the latest Samsung Galaxy at a product launch event.",
  },
];

export const mockResumeData = {
  name: "Jordan Mitchell",
  email: "jordan.m@example.com",
  experience: [
    {
      title: "Brand Ambassador",
      company: "EventPro Marketing",
      years: "2",
      description: "Represented top consumer brands at events and trade shows across the Northeast.",
    },
    {
      title: "Sales Associate",
      company: "Urban Outfitters",
      years: "1",
      description: "Provided styling recommendations and drove product sales in a fast-paced retail setting.",
    },
  ],
  skills: "Public speaking, Social media marketing, Event coordination, CRM software, Bilingual (English/Spanish)",
  education: "B.A. Communications — NYU, 2023",
  certifications: "Google Digital Marketing Certificate, ServSafe Certified",
};

export const mockDashboardData = {
  stats: {
    applicationsSubmitted: 3,
    hiringScore: 87,
    upcomingEvents: 2,
    profileViews: 42,
  },
  upcomingEvents: [
    { name: "Nike Pop-Up SoHo", date: "Mar 15, 2026", status: "Confirmed" },
    { name: "Red Bull Campus Tour", date: "Mar 22, 2026", status: "Pending" },
  ],
  recentActivity: [
    { text: "Application viewed by Nike", time: "2 hours ago" },
    { text: "Profile score updated", time: "1 day ago" },
    { text: "New job match: Apple Demo Specialist", time: "2 days ago" },
    { text: "Completed onboarding interview", time: "3 days ago" },
  ],
};
