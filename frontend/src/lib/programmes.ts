import gu from "@/data/gu.json";
import books from "@/data/library.json";
import courses from "@/data/programme-courses.json";

export const programs = [
  { id: "bscs", short: "BSCS", title: "Computer Science", url: gu.url, semesters: 8, credits: 132,
    note: "The department confirms which electives are available. Taleem uses examples for open elective slots.",
    groups: {
      "Data Analytics & AI": ["Machine Learning", "Deep Learning", "Data Mining & Knowledge Discovery", "Big Data Analytics", "Natural Language Processing", "Statistical Modeling & Inference", "Data Visualization & Visual Analytics", "Reinforcement Learning", "Cloud Computing for AI", "AI Ethics & Governance"],
      "AI in Cybersecurity": ["Data & AI Governance", "Cryptography & Applied Security", "Ethical Hacking & Penetration Testing", "Malware Analysis & Reverse Engineering", "AI for Intrusion Detection", "Digital Forensics", "Secure Software Development", "Ethics & Compliance in AI for Cybersecurity", "Cyber Threat Intelligence", "Security Risk Management"],
      FinTech: ["Financial Markets & Instruments", "Financial Data Analysis", "Machine Learning for Finance", "Risk Analytics", "Algorithmic Trading", "Blockchain & Cryptocurrency", "Digital Banking & FinTech Systems", "Payment Systems & Security", "Regulatory Technology (RegTech)", "Smart Contracts & Decentralized Applications"],
      "AI in Healthcare": ["Healthcare Informatics", "Medical Image Analysis", "Bioinformatics", "Clinical Decision Support Systems", "Genomics & Precision Medicine", "Electronic Health Records Systems", "AI Diagnostics & Predictive Modeling", "Healthcare Data Privacy & Ethics", "Wearable & IoT Health Technologies", "Biomedical Signal Processing"],
    } },
  { id: "bba", short: "BBA", title: "Business Administration", url: "https://www.gutech.edu.pk/bachelor-of-business-administration", semesters: 8, credits: 135,
    note: "The two ICT entries carry different credit values. Electives I–IV depend on the current offering.", groups: {} },
  { id: "dsai", short: "MS DSAI", title: "Data Science & AI", url: "https://www.gutech.edu.pk/ms-data-science-and-ai", semesters: 4, credits: 30,
    note: "GU Tech publishes a sample plan. Confirm elective choices and thesis credits with your adviser. Two additional electives may replace the thesis or practicum.",
    groups: {
      "Non-credit preparation for non-computing backgrounds": ["Programming for AI and Data Analytics I", "Programming for AI and Data Analytics II"],
      "Maths & statistics": ["MMAI 750 · Applied Probability", "MMAI 751 · Advanced Linear Algebra", "MMA1 752 · Convex Optimization", "MAI 710 · Information Theory and Machine Learning", "MDS 770 · Introduction to Data Science"],
      "Stream options": ["MDS 771 · Big Data Analytics", "MAI 708 · Deep Learning", "MAI 709 · Computer Vision", "MAI 710 · Digital Image Processing", "Dynamic Programming and Reinforcement Learning", "MAI 712 · Design and Analysis of Algorithms", "Data Mining", "MAI 714 · Intelligent Computing", "Multi Agent Systems", "MDS 772 · Data Analytics for Business", "MDS 773 · Data, Systems, and Sustainability", "MDS 774 · Data to Knowledge Visualization", "MID 730 · Social Network Analysis", "MID 731 · Biological Networks", "MID 732 · Computational Genomics and AI", "MID 733 · System Biology", "MMAI 753 · Introduction to Game Theory", "MDS 775 · Business Analytics", "MID 734 · Human Centered AI Assisted Systems"],
      "Alternate stream": ["AI Strategy Development", "Ethical and Responsible AI for Policy Making", "Agentic Systems", "Data to Knowledge Transformation", "Data and AI Policy Making", "Large Language Model Systems", "Cloud Development for AI Systems", "MLOps and Scalable AI Solutions", "Advanced Computational Data Science", "TinyML and AI for Edge Devices", "Explainable AI", "Applied Probability", "Advanced Linear Algebra", "Convex Optimization"],
    } },
  { id: "ibf", short: "MS IBF", title: "Islamic Banking & Finance", url: "https://www.gutech.edu.pk/ms-islamic-banking-and-finance", semesters: 4, credits: 36,
    note: "The admissions committee determines foundation requirements. Students may choose two additional courses in place of the thesis.",
    groups: {
      "Foundation courses for non-business backgrounds": ["Principles of Accounting", "Principles of Economics & Finance", "Business Communication and Report Writing", "Fundamentals of Islamic Fiqh / Jurisprudence", "Fundamentals of Mathematics and Statistics"],
      "Elective options": ["Advanced Topics in Islamic Jurisprudence & Fiqh", "Takaful Operations", "International Finance", "AAOIFI Shari’ah Standards (Ma’ayeer Al-Shari’ah)", "Mejelle (Majall Tul Ahkam Al-Adaliyya)", "Sharh Al-Qawaid Al-Fiqhiyya", "Bidayat Al-Mujtahid", "Islamic Social Finance", "Business Law", "Islamic Fintech", "Risk Management in IFIs", "Organizational Behavior and Leadership"],
    } },
];

export const programById = (id: string | null) => programs.find(p => p.id === id) ?? programs[0];
export type GuideCourse = typeof courses[number];
export type Edition = typeof books[number];
export const booksFor = (course: string) => books.filter(b => b.subjects.includes(course));
export const workbookFor = (program: string) => books.find(b => b.id === "guide-" + program)!;

// Each workbook starts with a cover and then follows the course order in the library manifest.
export function readBook(book: Edition, course?: string) {
  if (!course) return "/books/" + book.id;
  const page = book.id.startsWith("guide-") ? book.subjects.indexOf(course) + 2 : 0;
  return "/books/" + book.id + "?from=" + encodeURIComponent(course) + (page > 1 ? "&page=" + page : "");
}
export function courseHome(program: string, semester: number) {
  return "/subjects?program=" + program + "&semester=" + semester;
}
export function matches(query: string, text: string) {
  const simplify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
  const haystack = simplify(text);
  return query.trim().split(/\s+/).every(word => !!simplify(word) && haystack.includes(simplify(word)));
}
