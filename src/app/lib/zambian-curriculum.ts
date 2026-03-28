
/**
 * Standardized Zambian Curriculum Constants
 * Aligned with both the 3-6-6-3 education structure and Higher Education institutions.
 */

export const ZAMBIAN_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Form 1",
  "Form 2",
  "Form 3",
  "Form 4",
  "Form 5",
  "Form 6"
] as const;

export const ZAMBIAN_SUBJECTS = [
  "English Language",
  "Mathematics",
  "Integrated Science",
  "Social Studies",
  "History",
  "Geography",
  "Civics",
  "Biology",
  "Chemistry",
  "Physics",
  "Agricultural Science",
  "Business Studies",
  "Principles of Accounts",
  "Commerce",
  "Computer Studies",
  "Information and Communication Technology (ICT)",
  "Religious Education",
  "Physical Education",
  "Home Economics",
  "Literature in English",
  "Creative and Technology Studies (CTS)",
  "Bemba",
  "Nyanja",
  "Tonga",
  "Lozi",
  "Kaonde",
  "Luvale",
  "Lunda"
] as const;

export const ZAMBIAN_UNIVERSITIES = [
  "University of Zambia (UNZA)",
  "Copperbelt University (CBU)",
  "Mulungushi University",
  "Unicaf University",
  "Evelyn Hone College",
  "Natural Resources Development College (NRDC)",
  "Zambia Open University",
  "Lusaka University",
  "Cavendish University Zambia",
  "Kwame Nkrumah University",
  "Chalimbana University",
  "Mukuba University"
] as const;

export const UNIVERSITY_LEVELS = [
  "First Year",
  "Second Year",
  "Third Year",
  "Fourth Year",
  "Fifth Year",
  "Postgraduate Diploma",
  "Masters Candidate",
  "PhD Candidate"
] as const;

export const UNIVERSITY_FIELDS = [
  "Medicine and Health Sciences",
  "Business and Management",
  "Engineering and Technology",
  "Agriculture and Natural Resources",
  "Social Sciences and Humanities",
  "Education",
  "Hospitality and Tourism",
  "Law",
  "Natural Sciences",
  "Information Technology"
] as const;

export const ALL_ACADEMIC_OPTIONS = [
  ...ZAMBIAN_GRADES,
  ...UNIVERSITY_FIELDS,
  "Nursing",
  "Midwifery",
  "Pharmacy",
  "Public Health",
  "Clinical Medicine",
  "Environmental Health",
  "Social Work",
  "Development Studies",
  "Project Management",
  "Purchasing and Supply",
  "Human Resource Management",
  "Monitoring and Evaluation",
  "Accounting & Finance",
  "Banking and Finance",
  "Criminology and Security Studies",
  "Psychology",
  "International Relations",
  "Mass Communication",
  "Journalism",
  "Early Childhood Education",
  "Primary Education",
  "Secondary Education",
  "Special Education"
] as const;
