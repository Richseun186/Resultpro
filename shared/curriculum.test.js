import assert from "node:assert/strict";
import { test } from "node:test";
import {
  curriculumByGrade,
  curriculumGrades,
  getNextGradeForSchool,
  normalizeEducationalLevelSelection,
  normalizeSubjectSelection,
  seniorSecondaryCoreSubjects,
  seniorSecondaryStreams,
} from "./curriculum.js";

test("accepts one or more supported educational levels", () => {
  assert.deepEqual(normalizeEducationalLevelSelection(["primary", "seniorSecondary"]), ["primary", "seniorSecondary"]);
  assert.deepEqual(normalizeEducationalLevelSelection(["earlyYears", "primary", "juniorSecondary", "seniorSecondary"]), ["earlyYears", "primary", "juniorSecondary", "seniorSecondary"]);
  assert.deepEqual(normalizeEducationalLevelSelection(["juniorSecondary"]), ["juniorSecondary"]);
});

test("rejects empty, duplicate, or unsupported educational levels", () => {
  assert.equal(normalizeEducationalLevelSelection([]), null);
  assert.equal(normalizeEducationalLevelSelection(["primary", "primary"]), null);
  assert.equal(normalizeEducationalLevelSelection(["Year 10"]), null);
  assert.equal(normalizeEducationalLevelSelection("primary"), null);
});

test("provides subject options for every early years, primary, junior, and senior grade", () => {
  const grades = [
    ...curriculumGrades.earlyYears,
    ...curriculumGrades.primary,
    ...curriculumGrades.juniorSecondary,
    ...curriculumGrades.seniorSecondary,
  ];

  assert.deepEqual(Object.keys(curriculumByGrade).sort(), grades.sort());
  for (const subjects of Object.values(curriculumByGrade)) {
    assert.ok(subjects.length > 0);
    assert.equal(new Set(subjects).size, subjects.length);
  }
});

test("groups the senior secondary subject bank by science, arts, and commerce stream", () => {
  const catalogue = new Set(curriculumByGrade["SSS 1"]);
  for (const subject of seniorSecondaryCoreSubjects) {
    assert.ok(catalogue.has(subject) && curriculumByGrade["SSS 3"].includes(subject));
  }
  assert.deepEqual(Object.keys(seniorSecondaryStreams).sort(), ["arts", "commerce", "science"]);
  for (const subjects of Object.values(seniorSecondaryStreams)) {
    assert.ok(subjects.length > 0);
    assert.equal(new Set(subjects).size, subjects.length);
    for (const subject of subjects) assert.ok(catalogue.has(subject));
  }
  assert.ok(seniorSecondaryStreams.science.includes("Physics"));
  assert.ok(seniorSecondaryStreams.arts.includes("Literature in English"));
  assert.ok(seniorSecondaryStreams.commerce.includes("Financial Accounting"));
});

test("advances students only into the next grade of an enabled school level", () => {
  assert.equal(getNextGradeForSchool("Nursery 2", ["earlyYears"]), null);
  assert.equal(getNextGradeForSchool("Nursery 2", ["earlyYears", "primary"]), "Primary 1");
  assert.equal(getNextGradeForSchool("Primary 5", ["primary"]), null);
  assert.equal(getNextGradeForSchool("Primary 5", ["primary", "juniorSecondary"]), "JSS 1");
  assert.equal(getNextGradeForSchool("Primary 5", ["primary", "seniorSecondary"]), null);
  assert.equal(getNextGradeForSchool("SSS 3", ["seniorSecondary"]), null);
  assert.equal(getNextGradeForSchool("Unknown", ["primary"]), null);
});

test("accepts a unique selection from the selected grade catalogue", () => {
  assert.deepEqual(
    normalizeSubjectSelection("Primary 1", ["English Studies", "Mathematics"]),
    ["English Studies", "Mathematics"],
  );
  assert.deepEqual(normalizeSubjectSelection("JSS 1", []), []);
});

test("rejects unknown grades, unknown subjects, and duplicate selections", () => {
  assert.equal(normalizeSubjectSelection("Year 10", ["Mathematics"]), null);
  assert.equal(normalizeSubjectSelection("__proto__", []), null);
  assert.equal(normalizeSubjectSelection("toString", []), null);
  assert.equal(normalizeSubjectSelection("Primary 1", ["Biology"]), null);
  assert.equal(normalizeSubjectSelection("Primary 1", ["Mathematics", "Mathematics"]), null);
  assert.equal(normalizeSubjectSelection("Primary 1", "Mathematics"), null);
});
