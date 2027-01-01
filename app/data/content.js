export const profile = {
  name: "Chao Sunly",
  role: "Mobile & Web Developer",
  location: "Phnom Penh",
  blurb:
    "I build thoughtful web and mobile products — from POS systems to tourism apps — with a focus on clean interfaces and real-world usefulness.",
  email: "sonlychao169@gmail.com",
  resume: "/Chao-Sunly-Resume.pdf",
  socials: [
    {
      label: "GitHub",
      href: "https://github.com/Sunly24",
    },
    {
      label: "Instagram",
      href: "https://www.instagram.com/smxxth_ly",
    },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/sunly-chao-12a10226b",
    },
    {
      label: "Twitter",
      href: "https://x.com/smxxthly",
    },
  ],
};

export const portraits = [
  {
    src: "/portrait.jpg",
    alt: "Chao Sunly",
    position: "center 58%",
  },
  {
    src: "/photos/crown.jpg",
    alt: "A glass tower crowned in gold light, Phnom Penh",
    position: "center 62%",
  },
  {
    src: "/photos/rain.jpg",
    alt: "Red flowers in the rain",
    position: "center 55%",
  },
  {
    src: "/photos/night.jpg",
    alt: "A night street in Phnom Penh",
    position: "center 45%",
  },
  {
    src: "/photos/sunset.jpg",
    alt: "Sunset over the rooftops",
    position: "center 40%",
  },
  {
    src: "/photos/street.jpg",
    alt: "An evening street under a heavy sky",
    position: "center 35%",
  },
];

export const navLinks = [
  { label: "About", href: "#about" },
  { label: "Experience", href: "#experience" },
  { label: "Work", href: "#work" },
  { label: "Contact", href: "#contact" },
];

export const about = {
  paragraphs: [
    "Motivated and detail-oriented web and mobile development student applying academic knowledge to real-world projects. Passionate about learning and contributing to innovative applications that make daily work simpler.",
    "I enjoy solving problems end-to-end — shaping the interface, wiring the backend, and shipping something people can actually use. Strong interest in exploring new technologies to deliver impactful solutions.",
  ],
  skillGroups: [
    {
      label: "Programming",
      items: ["TypeScript", "Python", "Rust"],
    },
    {
      label: "Frameworks",
      items: ["React", "NextJS", "Laravel", "Flutter"],
    },
    {
      label: "Databases",
      items: ["Postgres", "MySQL"],
    },
    {
      label: "Tools",
      items: ["Git", "Docker", "AWS"],
    },
  ],
  additional: [
    {
      label: "Languages",
      value: "English · Khmer",
    },
    {
      label: "Soft Skills",
      value: "Teamwork · Problem Solving · Communication · Proactive",
    },
    {
      label: "Certificates",
      value: "IELTS · Udemy Python Pro Bootcamp",
    },
    {
      label: "Awards",
      value: "Techo Scholarship",
    },
  ],
  education: [
    {
      school: "Cambodia Academy of Digital Technology (CADT)",
      detail: "Bachelor of Computer Science — Software Engineering",
      dates: "Jan 2023 — Jun 2026",
    },
    {
      school: "Australian Centre for Education (ACE)",
      detail: "General English Program (GEP)",
      dates: "Mar 2023 — Jun 2026",
    },
  ],
};

export const experience = [
  {
    dates: "Sep — Dec 2025",
    title: "Full-Stack Developer",
    org: "DERTAM APP",
    type: "Capstone Project",
    bullets: [
      "Integrating essential travel tools into one user-friendly tourism platform.",
      "Providing up-to-date destination info, operating hours, interactive maps, and nearby services.",
    ],
    tech: ["NextJS", "TypeScript", "Flutter", "MySQL", "Laravel"],
  },
  {
    dates: "Apr — Jul 2025",
    title: "Full-Stack Developer",
    org: "JONGBAN STORE",
    type: "Internship Project",
    bullets: [
      "Building a modern Point-of-Sale system to automate daily business operations.",
      "Reducing human error and improving admin control and customer experience.",
    ],
    tech: ["React", "TypeScript", "MySQL", "Laravel"],
  },
  {
    dates: "2025",
    title: "Developer",
    org: "Rexform IAM",
    type: "Project",
    bullets: [
      "Building privacy-first identity and access management on the Ory open-source IAM ecosystem.",
      "Custom permissions, zero-knowledge proxy management, and secure authentication for organizational control.",
    ],
    tech: ["Ory", "TypeScript", "NextJS"],
  },
];

export const projects = [
  {
    title: "Rexform IAM",
    description:
      "Privacy-first digital infrastructure — secure identity and access management designed for organizations that value privacy, ownership, and control.",
    tech: ["Ory", "TypeScript", "NextJS"],
    link: "https://rexform.org",
    image: "/work-rexform.jpg",
    imagePosition: {
      mobile: "100% 50%",
      tablet: "50% 78%",
      desktop: "50% 80%",
    },
    imageZoom: {
      mobile: "2.5",
      tablet: "2.3",
      desktop: "1",
    },
    imageOrigin: {
      mobile: "93% 48%",
      tablet: "92% 48%",
      desktop: "50% 50%",
    },
    tag: "PLATFORM",
    label: "REXFORM",
  },
  {
    title: "DERTAM APP",
    description:
      "Tourism application that packs travel tools, destination info, and nearby services into one platform.",
    tech: ["NextJS", "TypeScript", "Flutter", "MySQL", "Laravel"],
    link: "https://github.com/KhengChamnan/DerTam",
    image: "/work-1.png",
    imagePosition: {
      mobile: "100% 28%",
      tablet: "70% 8%",
      desktop: "50% 16%",
    },
    tag: "MOBILE",
    label: "DERTAM",
  },
  {
    title: "MovieLand",
    description:
      "Web app for searching movies with a clean catalog-style browsing experience.",
    tech: ["React", "TypeScript", "API"],
    link: "https://github.com/Sunly24/Basic_Movie_App",
    image: "/work-2.png",
    imagePosition: {
      mobile: "50% 42%",
      tablet: "50% 42%",
      desktop: "50% 42%",
    },
    tag: "WEB",
    label: "MOVIELAND",
  },
  {
    title: "JONGBAN-STORE",
    description:
      "Point-of-Sale web application built to streamline store operations and customer checkout.",
    tech: ["React", "TypeScript", "MySQL", "Laravel"],
    link: "https://gitlab.com/sonlychao169/phone_shop",
    image: "/work-4.png",
    imagePosition: {
      mobile: "28% 22%",
      tablet: "48% 0%",
      desktop: "50% 22%",
    },
    tag: "WEB",
    label: "JONGBAN",
  },
];
