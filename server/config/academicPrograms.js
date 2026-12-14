 // =============================================
// APPLYTRACK — NIT WARANGAL ACADEMIC CATALOGUE
// Academic programme registry for AY 2026–27
// =============================================

// Departments and academic units
const ACADEMIC_UNITS = [
  { code: "CSE", name: "Computer Science and Engineering" },
  { code: "CDS", name: "Computational and Data Science" },
  { code: "EEE", name: "Electrical Engineering" },
  { code: "ECE", name: "Electronics and Communication Engineering" },
  { code: "MECH", name: "Mechanical Engineering" },
  { code: "CIVIL", name: "Civil Engineering" },
  { code: "CHEM", name: "Chemical Engineering" },
  { code: "MME", name: "Metallurgical and Materials Engineering" },
  { code: "BIOTECH", name: "Biotechnology" },
  { code: "MATH", name: "Mathematics" },
  { code: "PHYS", name: "Physics" },
  { code: "CHEMISTRY", name: "Chemistry" },
  { code: "MANAGEMENT", name: "Management Studies" },
  { code: "HSS", name: "Humanities and Social Sciences" },
  { code: "EDUCATION", name: "Education" },

  // Academic centre, not a conventional department
  {
    code: "CMST",
    name: "Centre for Materials Science and Technology",
    unitType: "centre",
  },
];

// Degree categories available for student profiles
const DEGREE_TYPES = [
  { value: "B.Tech", level: "UG" },
  { value: "B.Tech + M.Tech (Dual Degree)", level: "Integrated" },
  { value: "Integrated M.Sc.", level: "Integrated" },
  { value: "B.Sc.-B.Ed.", level: "UG" },
  { value: "M.Tech", level: "PG" },
  { value: "M.Sc.", level: "PG" },
  { value: "M.Sc. (Tech.)", level: "PG" },
  { value: "MBA", level: "PG" },
  { value: "MCA", level: "PG" },
  { value: "M.A.", level: "PG" },
  { value: "Ph.D.", level: "Doctoral" },
];

// Each programme has a permanent ID.
// Store programmeId in student records rather than relying on display names.
const ACADEMIC_PROGRAMMES = [

  // =============================================
  // UNDERGRADUATE — B.TECH
  // =============================================

  {
    id: "BTECH_CSE",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Computer Science and Engineering",
    departmentCode: "CSE",
  },
  {
    id: "BTECH_MNC",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Mathematics and Computing",
    departmentCode: "CDS",
  },
  {
    id: "BTECH_EEE",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Electrical and Electronics Engineering",
    departmentCode: "EEE",
  },
  {
    id: "BTECH_EEE_EM",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Electrical and Electronics Engineering",
    specialisation: "Electric Mobility",
    departmentCode: "EEE",
  },
  {
    id: "BTECH_ECE",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Electronics and Communication Engineering",
    departmentCode: "ECE",
  },
  {
    id: "BTECH_ECE_VLSI",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Electronics and Communication Engineering",
    specialisation: "VLSI Design and Technology",
    departmentCode: "ECE",
  },
  {
    id: "BTECH_AIDS",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Computer Science and Engineering",
    specialisation: "Artificial Intelligence and Data Science",
    departmentCode: "CDS",
  },
  {
    id: "BTECH_CIVIL",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Civil Engineering",
    departmentCode: "CIVIL",
  },
  {
    id: "BTECH_MECH",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Mechanical Engineering",
    departmentCode: "MECH",
  },
  {
    id: "BTECH_CHEM",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Chemical Engineering",
    departmentCode: "CHEM",
  },
  {
    id: "BTECH_BIOTECH",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Biotechnology",
    departmentCode: "BIOTECH",
  },
  {
    id: "BTECH_MME",
    degreeType: "B.Tech",
    level: "UG",
    programmeName: "Metallurgical and Materials Engineering",
    departmentCode: "MME",
  },

  // =============================================
  // UNDERGRADUATE — DUAL DEGREE
  // =============================================

  {
    id: "DUAL_CHEM",
    degreeType: "B.Tech + M.Tech (Dual Degree)",
    level: "Integrated",
    programmeName: "Chemical Engineering",
    departmentCode: "CHEM",
  },
  {
    id: "DUAL_MME",
    degreeType: "B.Tech + M.Tech (Dual Degree)",
    level: "Integrated",
    programmeName: "Metallurgical and Materials Engineering",
    departmentCode: "MME",
  },

  // =============================================
  // UNDERGRADUATE — INTEGRATED M.SC.
  // =============================================

  {
    id: "INT_MSC_MATH",
    degreeType: "Integrated M.Sc.",
    level: "Integrated",
    programmeName: "Mathematics",
    departmentCode: "MATH",
  },
  {
    id: "INT_MSC_PHYS",
    degreeType: "Integrated M.Sc.",
    level: "Integrated",
    programmeName: "Physics",
    departmentCode: "PHYS",
  },
  {
    id: "INT_MSC_CHEM",
    degreeType: "Integrated M.Sc.",
    level: "Integrated",
    programmeName: "Chemistry",
    departmentCode: "CHEMISTRY",
  },

  // =============================================
  // UNDERGRADUATE — B.SC.-B.ED. (ITEP)
  // =============================================

  {
    id: "BSC_BED_MATH",
    degreeType: "B.Sc.-B.Ed.",
    level: "UG",
    programmeName: "Mathematics",
    specialisation: "CSE Minor",
    departmentCode: "EDUCATION",
  },
  {
    id: "BSC_BED_PHYSICAL",
    degreeType: "B.Sc.-B.Ed.",
    level: "UG",
    programmeName: "Physical Sciences",
    specialisation: "Mathematics Minor",
    departmentCode: "EDUCATION",
  },

  // =============================================
  // POSTGRADUATE — M.TECH
  // =============================================

  {
    id: "MTECH_CIVIL_CTM",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Construction Technology and Management",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_CIVIL_STRUCTURES",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Engineering Structures",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_CIVIL_ENV",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Environmental Engineering",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_CIVIL_GEOTECH",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Geotechnical Engineering",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_CIVIL_GEOINFO",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Geoinformatics",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_CIVIL_TRANSPORT",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Transportation Engineering",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_CIVIL_WATER",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Water Resources Engineering",
    departmentCode: "CIVIL",
  },
  {
    id: "MTECH_EEE_PED",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Power Electronics and Drives",
    departmentCode: "EEE",
  },
  {
    id: "MTECH_EEE_POWER",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Power Systems Engineering",
    departmentCode: "EEE",
  },
  {
    id: "MTECH_EEE_GRID",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Smart Electric Grid",
    departmentCode: "EEE",
  },
  {
    id: "MTECH_EEE_CONTROL",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Control and Automation",
    departmentCode: "EEE",
    jointDepartmentCodes: ["CHEM"],
  },
  {
    id: "MTECH_EEE_EV",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Electric Vehicles",
    departmentCode: "EEE",
  },
  {
    id: "MTECH_MECH_THERMAL",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Thermal Engineering",
    departmentCode: "MECH",
  },
  {
    id: "MTECH_MECH_MANUFACTURING",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Manufacturing Engineering",
    departmentCode: "MECH",
  },
  {
    id: "MTECH_MECH_CIM",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Computer Integrated Manufacturing",
    departmentCode: "MECH",
  },
  {
    id: "MTECH_MECH_DESIGN",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Machine Design",
    departmentCode: "MECH",
  },
  {
    id: "MTECH_MECH_AUTO",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Automobile Engineering",
    departmentCode: "MECH",
  },
  {
    id: "MTECH_ECE_COMM",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Advanced Communication Systems",
    departmentCode: "ECE",
  },
  {
    id: "MTECH_ECE_EMLS",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Embedded and Machine Learning Systems",
    departmentCode: "ECE",
  },
  {
    id: "MTECH_ECE_VLSI",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "VLSI System Design",
    departmentCode: "ECE",
  },
  {
    id: "MTECH_CHEM",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Chemical Engineering",
    departmentCode: "CHEM",
  },
  {
    id: "MTECH_CHEM_ENERGY",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Sustainable Energy Generation and Storage Technologies",
    departmentCode: "CHEM",
  },
  {
    id: "MTECH_CSE",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Computer Science and Engineering",
    departmentCode: "CSE",
  },
  {
    id: "MTECH_CSE_SECURITY",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Computer Science and Information Security",
    departmentCode: "CSE",
  },
  {
    id: "MTECH_CSE_AI",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Artificial Intelligence",
    departmentCode: "CSE",
  },
  {
    id: "MTECH_CSE_QUANTUM",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Quantum Technology",
    departmentCode: "CSE",
  },
  {
    id: "MTECH_BIOTECH",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Biotechnology",
    departmentCode: "BIOTECH",
  },
  {
    id: "MTECH_MME_WTNDT",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Welding Technology and Non-Destructive Testing",
    departmentCode: "MME",
  },
  {
    id: "MTECH_CMST",
    degreeType: "M.Tech",
    level: "PG",
    programmeName: "Materials Science and Technology",
    departmentCode: "CMST",
  },

  // =============================================
  // POSTGRADUATE — M.SC. AND M.SC. (TECH.)
  // =============================================

  {
    id: "MSC_APPLIED_MATH",
    degreeType: "M.Sc.",
    level: "PG",
    programmeName: "Applied Mathematics",
    departmentCode: "MATH",
  },
  {
    id: "MSC_MATH_SCI_COMPUTING",
    degreeType: "M.Sc.",
    level: "PG",
    programmeName: "Mathematics and Scientific Computing",
    departmentCode: "MATH",
  },
  {
    id: "MSC_GENERAL_CHEM",
    degreeType: "M.Sc.",
    level: "PG",
    programmeName: "General Chemistry",
    departmentCode: "CHEMISTRY",
  },
  {
    id: "MSC_TECH_ENGINEERING_PHYSICS",
    degreeType: "M.Sc. (Tech.)",
    level: "PG",
    programmeName: "Engineering Physics",
    specialisation: "Electronics, Instrumentation and Photonics",
    departmentCode: "PHYS",
  },

  // =============================================
  // POSTGRADUATE — PROFESSIONAL PROGRAMMES
  // =============================================

  {
    id: "MBA",
    degreeType: "MBA",
    level: "PG",
    programmeName: "Master of Business Administration",
    departmentCode: "MANAGEMENT",
  },
  {
    id: "MCA",
    degreeType: "MCA",
    level: "PG",
    programmeName: "Master of Computer Applications",
    departmentCode: "CDS",
  },
  {
    id: "MA_ENGLISH",
    degreeType: "M.A.",
    level: "PG",
    programmeName: "English Language and Literature",
    departmentCode: "HSS",
  },

  // =============================================
  // DOCTORAL — PH.D.
  // =============================================

  {
    id: "PHD_CIVIL",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Civil Engineering",
    departmentCode: "CIVIL",
  },
  {
    id: "PHD_EEE",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Electrical Engineering",
    departmentCode: "EEE",
  },
  {
    id: "PHD_MECH",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Mechanical Engineering",
    departmentCode: "MECH",
  },
  {
    id: "PHD_ECE",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Electronics and Communication Engineering",
    departmentCode: "ECE",
  },
  {
    id: "PHD_MME",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Metallurgical and Materials Engineering",
    departmentCode: "MME",
  },
  {
    id: "PHD_CHEM",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Chemical Engineering",
    departmentCode: "CHEM",
  },
  {
    id: "PHD_CSE",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Computer Science and Engineering",
    departmentCode: "CSE",
  },
  {
    id: "PHD_CDS",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Computational and Data Science",
    departmentCode: "CDS",
  },
  {
    id: "PHD_BIOTECH",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Biotechnology",
    departmentCode: "BIOTECH",
  },
  {
    id: "PHD_MATH",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Mathematics",
    departmentCode: "MATH",
  },
  {
    id: "PHD_PHYS",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Physics",
    departmentCode: "PHYS",
  },
  {
    id: "PHD_CHEMISTRY",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Chemistry",
    departmentCode: "CHEMISTRY",
  },
  {
    id: "PHD_MANAGEMENT",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Management Studies",
    departmentCode: "MANAGEMENT",
  },
  {
    id: "PHD_HSS",
    degreeType: "Ph.D.",
    level: "Doctoral",
    programmeName: "Humanities and Social Sciences",
    departmentCode: "HSS",
  },
];

// =============================================
// LOOKUP HELPERS
// =============================================

const PROGRAMME_BY_ID = Object.fromEntries(
  ACADEMIC_PROGRAMMES.map((programme) => [
    programme.id,
    programme,
  ])
);

const ACADEMIC_UNIT_BY_CODE = Object.fromEntries(
  ACADEMIC_UNITS.map((unit) => [
    unit.code,
    unit,
  ])
);

function getProgrammeById(programmeId) {
  return PROGRAMME_BY_ID[programmeId] || null;
}

function getProgrammesByDegree(degreeType) {
  return ACADEMIC_PROGRAMMES.filter(
    (programme) => programme.degreeType === degreeType
  );
}

function getAcademicUnitByCode(departmentCode) {
  return ACADEMIC_UNIT_BY_CODE[departmentCode] || null;
}

module.exports = {
  ACADEMIC_UNITS,
  DEGREE_TYPES,
  ACADEMIC_PROGRAMMES,
  getProgrammeById,
  getProgrammesByDegree,
  getAcademicUnitByCode,
};