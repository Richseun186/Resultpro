export const curriculumGrades = {
  earlyYears: ["Pre-Nursery", "Nursery 1", "Nursery 2"],
  primary: ["Primary 1", "Primary 2", "Primary 3", "Primary 4", "Primary 5"],
  juniorSecondary: ["JSS 1", "JSS 2", "JSS 3"],
  seniorSecondary: ["SSS 1", "SSS 2", "SSS 3"],
};

export const curriculumLevels = [
  { code: "earlyYears", label: "Early years", grades: curriculumGrades.earlyYears },
  { code: "primary", label: "Primary school", grades: curriculumGrades.primary },
  { code: "juniorSecondary", label: "Junior secondary school", grades: curriculumGrades.juniorSecondary },
  { code: "seniorSecondary", label: "Senior secondary school", grades: curriculumGrades.seniorSecondary },
];

export function getNextGradeForSchool(grade, enabledLevelCodes) {
  const grades = curriculumLevels.flatMap((level) => level.grades);
  const gradeIndex = grades.indexOf(grade);
  if (gradeIndex < 0) return null;
  const nextGrade = grades[gradeIndex + 1];
  if (!nextGrade) return null;

  const nextLevel = curriculumLevels.find((level) => level.grades.includes(nextGrade));
  return nextLevel && enabledLevelCodes.includes(nextLevel.code) ? nextGrade : null;
}

export function normalizeEducationalLevelSelection(levelCodes) {
  const allowedCodes = new Set(curriculumLevels.map((level) => level.code));
  if (!Array.isArray(levelCodes) || levelCodes.length < 1 || levelCodes.length > allowedCodes.size) {
    return null;
  }
  if (new Set(levelCodes).size !== levelCodes.length || levelCodes.some((code) => !allowedCodes.has(code))) {
    return null;
  }
  return levelCodes;
}

export const seniorSecondaryCoreSubjects = [
  "English Language",
  "Mathematics",
  "Civic Education",
  "Computer Studies",
  "Nigerian Language",
];

export const seniorSecondaryStreams = {
  science: [
    "Biology",
    "Chemistry",
    "Physics",
    "Further Mathematics",
    "Agricultural Science",
    "Food and Nutrition",
    "Technical Drawing",
    "Geography",
    "Data Processing",
  ],
  arts: [
    "Literature in English",
    "Government",
    "History",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "Geography",
    "Visual Arts",
    "Music",
    "French",
  ],
  commerce: [
    "Financial Accounting",
    "Commerce",
    "Economics",
    "Government",
    "Office Practice",
    "Data Processing",
  ],
};

const seniorSecondarySubjects = [
  ...new Set([
    ...seniorSecondaryCoreSubjects,
    ...Object.values(seniorSecondaryStreams).flat(),
  ]),
];

export function isSeniorSecondaryGrade(grade) {
  return curriculumGrades.seniorSecondary.includes(grade);
}

export function normalizeSeniorSecondaryStream(value) {
  return typeof value === "string" && Object.hasOwn(seniorSecondaryStreams, value) ? value : null;
}

// Core subjects plus the subjects offered by a stream, used to preset a student's subjects.
export function subjectsForSeniorSecondaryStream(stream) {
  if (!Object.hasOwn(seniorSecondaryStreams, stream)) return null;
  return [...new Set([...seniorSecondaryCoreSubjects, ...seniorSecondaryStreams[stream]])];
}

const subjectsByBand = {
  earlyYears: [
    "English Language",
    "Number Work",
    "Handwriting",
    "Rhymes and Songs",
    "Health Habits",
    "Social Habits",
    "Basic Science",
    "Creative Arts",
    "Physical and Health Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "Computer Studies",
    "French",
  ],
  primary: [
    "English Studies",
    "Mathematics",
    "Nigerian Language",
    "Basic Science and Technology",
    "Physical and Health Education",
    "Social Studies",
    "Civic Education",
    "Cultural and Creative Arts",
    "Agricultural Science",
    "Computer Studies",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
  ],
  juniorSecondary: [
    "English Studies",
    "Mathematics",
    "Nigerian Language",
    "Basic Science",
    "Basic Technology",
    "Business Studies",
    "Social Studies",
    "Civic Education",
    "Physical and Health Education",
    "Cultural and Creative Arts",
    "Agricultural Science",
    "Computer Studies",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
    "Arabic",
  ],
  seniorSecondary: seniorSecondarySubjects,
};

const gradeBands = [
  [curriculumGrades.earlyYears, "earlyYears"],
  [curriculumGrades.primary, "primary"],
  [curriculumGrades.juniorSecondary, "juniorSecondary"],
  [curriculumGrades.seniorSecondary, "seniorSecondary"],
];

export const curriculumByGrade = Object.fromEntries(
  gradeBands.flatMap(([grades, band]) =>
    grades.map((grade) => [grade, subjectsByBand[band]]),
  ),
);

export function normalizeSubjectSelection(grade, subjects) {
  const allowedSubjects = typeof grade === "string" && Object.hasOwn(curriculumByGrade, grade)
    ? curriculumByGrade[grade]
    : null;
  if (!Array.isArray(allowedSubjects) || !Array.isArray(subjects) || subjects.length > allowedSubjects.length) {
    return null;
  }

  const normalized = [...new Set(subjects)];
  if (normalized.length !== subjects.length || normalized.some((subject) => !allowedSubjects.includes(subject))) {
    return null;
  }
  return normalized;
}
