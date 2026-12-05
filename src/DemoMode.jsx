import React, { useState } from "react";
import AsterLogoMark from "./AsterLogo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import { createDemoData } from "../shared/demo-data.js";
import { defaultGradingSettings, gradeForPercentage } from "../shared/school-data.js";

const demoRoles = [
  ["admin", "School admin"],
  ["formTeacher", "Form teacher"],
  ["subjectTeacher", "Subject teacher"],
  ["student", "Student"],
];
const demoPages = [
  ["overview", "Overview", "▦"],
  ["results", "Results", "▤"],
  ["students", "Students", "♧"],
  ["people", "School team", "♙"],
];
const stageOrder = ["entry", "submitted", "approved", "published"];
const stageMeta = {
  entry: { label: "Draft", step: "Marks entered", tone: "draft" },
  submitted: { label: "Awaiting review", step: "Submitted", tone: "pending" },
  approved: { label: "Approved", step: "Approved", tone: "approved" },
  published: { label: "Published", step: "Published", tone: "approved" },
};

function getInitials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function DemoMode({ onExit, onSignIn, theme = "light", onToggleTheme }) {
  const [demo] = useState(createDemoData);
  const [page, setPage] = useState("results");
  const [activeRole, setActiveRole] = useState("subjectTeacher");
  const [selectedStudentId, setSelectedStudentId] = useState(demo.reportStudent.id);
  const [resultStage, setResultStage] = useState("entry");
  const [enteredMarks, setEnteredMarks] = useState(() => demo.students.map((student) => ({ studentId: student.id, score: "" })));
  const [reviewNote, setReviewNote] = useState("");
  const [stageNote, setStageNote] = useState("");

  const assessment = demo.assessment;
  const maxScore = assessment.maxScore;
  const activePerson = demo.people[activeRole];
  const stage = stageMeta[resultStage];
  const markFor = (studentId) => enteredMarks.find((mark) => mark.studentId === studentId);
  const marksEnteredCount = enteredMarks.filter((mark) => mark.score !== "").length;
  const allMarksEntered = enteredMarks.length > 0 && enteredMarks.every((mark) => mark.score !== "" && Number.isFinite(Number(mark.score)));
  const canEditMarks = activeRole === "subjectTeacher" && resultStage === "entry";

  const reportScoresFor = (student) => {
    const mark = markFor(student.id);
    const raw = mark && mark.score !== "" && Number.isFinite(Number(mark.score)) ? Number(mark.score) : null;
    return student.scores.map((item) => (item.subject === assessment.subject && raw != null
      ? { ...item, score: Math.round((raw / maxScore) * 100) }
      : item));
  };
  const studentsWithResults = demo.students.map((student) => {
    const scores = reportScoresFor(student);
    const average = Math.round(scores.reduce((total, item) => total + item.score, 0) / scores.length);
    return { ...student, reportScores: scores, reportAverage: average, reportGrade: gradeForPercentage(average, defaultGradingSettings.bands) };
  });
  const classAverage = Math.round(studentsWithResults.reduce((total, student) => total + student.reportAverage, 0) / studentsWithResults.length);
  const subjectAverage = Math.round(studentsWithResults.reduce((total, student) => total + student.reportScores.find((item) => item.subject === assessment.subject).score, 0) / studentsWithResults.length);
  const positionOf = (studentId) => studentsWithResults.slice().sort((left, right) => right.reportAverage - left.reportAverage).findIndex((student) => student.id === studentId) + 1;
  const selectedStudent = studentsWithResults.find((student) => student.id === selectedStudentId) || studentsWithResults[0];

  function updateMark(studentId, value) {
    let next = value;
    if (next !== "" && Number.isFinite(Number(next))) {
      const numeric = Number(next);
      if (numeric > maxScore) next = String(maxScore);
      else if (numeric < 0) next = "0";
    }
    setEnteredMarks((previous) => previous.map((mark) => (mark.studentId === studentId ? { ...mark, score: next } : mark)));
    setStageNote("");
  }
  function saveDraft() {
    setStageNote(`Draft saved with ${marksEnteredCount} of ${demo.students.length} marks. You can finish the rest any time.`);
  }
  function submitMarks() {
    if (!allMarksEntered) return;
    setStageNote("");
    setResultStage("submitted");
  }
  function approveMarks() {
    setReviewNote("");
    setStageNote("");
    setResultStage("approved");
  }
  function returnMarks() {
    if (!reviewNote.trim()) return;
    setStageNote(`Returned to ${demo.people.subjectTeacher} with feedback: “${reviewNote.trim()}”`);
    setReviewNote("");
    setResultStage("entry");
  }
  function publishSheet() {
    setStageNote("");
    setResultStage("published");
  }

  const roleDetails = {
    admin: {
      title: "School overview",
      description: "A clear view of your school, people, and academic progress.",
      stats: [
        ["Active students", demo.students.length, `In ${demo.school.grade} ${demo.school.section}`],
        ["Teaching staff", 2, "Form and subject teachers"],
        ["Subjects", demo.subjects.length, "Configured for this class"],
        ["Class average", `${classAverage}%`, "From the sample results"],
      ],
    },
    formTeacher: {
      title: "Form teacher workspace",
      description: `A focused view of ${demo.school.grade} ${demo.school.section} and the learners in your care.`,
      stats: [
        ["My students", demo.students.length, "In your form class"],
        ["My form class", `${demo.school.grade} ${demo.school.section}`, demo.school.academicYear],
        ["Attendance", "94%", "Sample term attendance"],
        ["Class average", `${classAverage}%`, "Published term results"],
      ],
    },
    subjectTeacher: {
      title: "Subject teacher workspace",
      description: `Enter and track ${assessment.subject} marks for ${demo.school.grade} ${demo.school.section}.`,
      stats: [
        ["My subject", assessment.subject, `${assessment.title} · out of ${maxScore}`],
        ["My students", demo.students.length, "In this class"],
        ["Marks entered", `${marksEnteredCount}/${demo.students.length}`, stage.label],
        ["Subject average", `${subjectAverage}%`, "From entered marks"],
      ],
    },
    student: {
      title: "My learning, in focus",
      description: "A student view of published results, progress, and class information.",
      stats: [
        ["My average", `${selectedStudent.reportAverage}%`, "Latest report"],
        ["Class position", `${positionOf(selectedStudent.id)} of ${demo.students.length}`, "In your form class"],
        ["Subjects", demo.subjects.length, "In this term’s report"],
        ["Attendance", "94%", "Sample term attendance"],
      ],
    },
  };
  const currentRole = roleDetails[activeRole];

  return (
    <div className="demo-mode">
      <aside className="demo-sidebar">
        <a className="brand demo-brand" href="/" aria-label="Aster home"><AsterLogoMark /><span className="brand-name">aster<span>.</span></span></a>
        <div className="demo-school-switcher">
          <span className="demo-school-avatar">{demo.school.name[0]}</span>
          <span><strong>{demo.school.name}</strong><small>Sample school workspace</small></span>
        </div>
        <span className="demo-nav-label">DEMO WORKSPACE</span>
        <nav className="demo-navigation" aria-label="Demo pages">
          {demoPages.map(([id, label, icon]) => (
            <button key={id} className={`demo-nav-item${page === id ? " active" : ""}`} type="button" onClick={() => setPage(id)} aria-current={page === id ? "page" : undefined}>
              <span aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </nav>
        <div className="demo-sidebar-note"><span>✳</span><strong>Every role, in sync.</strong><p>One school workspace, with the right view for each member.</p></div>
        <div className="demo-sidebar-person"><span>{getInitials(activePerson)}</span><div><strong>{activePerson}</strong><small>{demoRoles.find(([role]) => role === activeRole)[1]}</small></div></div>
      </aside>

      <main className="demo-main">
        <header className="demo-topbar">
          <span className="demo-breadcrumb">Workspace <b>/</b> {page === "people" ? "School team" : demoPages.find(([id]) => id === page)[1]}</span>
          <div className="demo-topbar-actions"><span className="demo-readonly-badge"><i /> Interactive demo · Sample data</span>{onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} />}<button className="button button-secondary demo-exit-button" type="button" onClick={onExit}>Back to sign in</button></div>
        </header>

        <div className="demo-content">
          <section className="demo-intro">
            <div><div className="demo-eyebrow"><span /> {demo.school.location} · {demo.school.academicYear} · {demo.school.grade} {demo.school.section} · TERM 1</div><h1>{page === "results" ? "Watch a result take shape." : page === "students" ? "Know every learner." : page === "people" ? "One school, every role." : currentRole.title}</h1>
              <p>{page === "results" ? "Enter JSS 1 marks as the subject teacher, review them as an admin, then preview the published report card." : page === "students" ? "Explore the kind of clear, organised student register school admins can maintain." : page === "people" ? "Meet the fictional team behind this sample school workspace." : currentRole.description}</p></div>
            <div className="demo-intro-actions"><span className="demo-label">DEMO MODE</span><button className="button button-primary" type="button" onClick={onSignIn}>Sign in to your school <span aria-hidden="true">→</span></button></div>
          </section>

          <section className="demo-role-switcher" aria-label="Preview a portal role">
            <span>PREVIEW AS</span>
            <div>{demoRoles.map(([role, label]) => <button key={role} type="button" className={activeRole === role ? "active" : ""} onClick={() => setActiveRole(role)} aria-pressed={activeRole === role}>{label}</button>)}</div>
            <small>{activePerson}</small>
          </section>

          {page === "overview" && <>
            <section className="demo-stats" aria-label={`${demoRoles.find(([role]) => role === activeRole)[1]} overview`}>
              {currentRole.stats.map(([label, value, detail], index) => <article className="demo-stat-card" key={label}>
                <div><span>{label}</span><b className={`demo-stat-icon tone-${index}`} aria-hidden="true">{["♧", "♙", "▤", "↗"][index]}</b></div>
                <strong>{value}</strong><small>{detail}</small>
              </article>)}
            </section>
            <div className="demo-content-grid">
              <section className="demo-panel demo-performance-panel">
                <div className="demo-panel-heading"><div><h2>Class performance</h2><p>{demo.school.grade} {demo.school.section} · Term 1 results</p></div><button className="demo-inline-link" type="button" onClick={() => setPage("results")}>View report →</button></div>
                <div className="demo-chart-legend"><span><i /> Average score by subject</span><strong>{classAverage}% class average</strong></div>
                <div className="demo-bars" role="img" aria-label="Sample class average by subject">{demo.subjects.map((subject) => {
                  const average = Math.round(studentsWithResults.reduce((total, student) => total + student.reportScores.find((score) => score.subject === subject).score, 0) / studentsWithResults.length);
                  return <div key={subject}><span>{subject}</span><div><i style={{ width: `${average}%` }} /></div><b>{average}%</b></div>;
                })}</div>
              </section>
              <section className="demo-panel demo-spotlight">
                <div className="demo-panel-heading"><div><h2>Meet the school team</h2><p>Each person sees the right school information.</p></div></div>
                {demoRoles.slice(0, 3).map(([role, label]) => <button className="demo-team-row" key={role} type="button" onClick={() => setActiveRole(role)}><span className={`demo-team-avatar ${role}`}>{getInitials(demo.people[role])}</span><span><strong>{demo.people[role]}</strong><small>{label}</small></span><i aria-hidden="true">→</i></button>)}
                <button className="demo-panel-footer" type="button" onClick={() => setPage("people")}>Explore roles and access <span>→</span></button>
              </section>
            </div>
            <section className="demo-panel demo-student-snapshot">
              <div className="demo-panel-heading"><div><h2>Student progress snapshot</h2><p>A quick look at learners in {demo.school.grade} {demo.school.section}.</p></div><button className="demo-inline-link" type="button" onClick={() => setPage("students")}>Student register →</button></div>
              <div className="demo-student-chips">{studentsWithResults.slice(0, 5).map((student) => <button key={student.id} type="button" onClick={() => { setSelectedStudentId(student.id); setPage("results"); }}><span>{getInitials(student.name)}</span><strong>{student.name}</strong><small>{student.reportAverage}% · Grade {student.reportGrade}</small></button>)}</div>
            </section>
          </>}

          {page === "results" && <>
            <section className="demo-panel demo-workflow-panel">
              <div className="demo-panel-heading">
                <div><h2>{assessment.title} · {assessment.subject}</h2><p>{demo.school.grade} {demo.school.section} · {assessment.term} · Maximum {maxScore} marks · Entered by {demo.people.subjectTeacher}</p></div>
                <span className={`status-pill ${stage.tone}`}><i />{stage.label}</span>
              </div>
              <div className="demo-workflow-steps">
                {stageOrder.map((key, index) => <span key={key} className={index <= stageOrder.indexOf(resultStage) ? "done" : ""}><i />{stageMeta[key].step}</span>)}
              </div>
              <div className="demo-workflow-actions">
                {canEditMarks && <>
                  <button className="button button-secondary button-small" type="button" onClick={saveDraft}>Save draft</button>
                  <button className="button button-primary button-small" type="button" onClick={submitMarks} disabled={!allMarksEntered}>{allMarksEntered ? "Submit for review" : "Enter all marks to submit"}</button>
                </>}
                {resultStage === "entry" && activeRole === "formTeacher" && <p className="demo-stage-hint">Only the subject teacher, {demo.people.subjectTeacher}, can edit {assessment.subject} marks.</p>}
                {resultStage === "entry" && activeRole === "admin" && <p className="demo-stage-hint">{demo.people.subjectTeacher} is entering marks. Switch to the subject teacher role to try it.</p>}
                {resultStage === "entry" && activeRole === "student" && <p className="demo-stage-hint">Your {assessment.subject} marks are still being prepared.</p>}
                {resultStage === "submitted" && activeRole === "subjectTeacher" && <p className="demo-stage-hint">Submitted · waiting for the school admin to review your marks.</p>}
                {resultStage === "submitted" && activeRole === "admin" && <>
                  <label className="demo-review-note"><span>Review note <small>Required to return marks</small></span><textarea className="text-input" rows="2" maxLength="200" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder="Explain any change the teacher needs to make." /></label>
                  <div className="demo-workflow-buttons">
                    <button className="button button-secondary button-small" type="button" onClick={returnMarks} disabled={!reviewNote.trim()}>Return to teacher</button>
                    <button className="button button-primary button-small" type="button" onClick={approveMarks}>Approve marks</button>
                  </div>
                </>}
                {resultStage === "submitted" && activeRole !== "admin" && activeRole !== "subjectTeacher" && <p className="demo-stage-hint">Marks submitted · awaiting administrator review.</p>}
                {resultStage === "approved" && activeRole === "admin" && <>
                  <p className="demo-stage-hint">Marks approved. Publish the result sheet to release reports.</p>
                  <button className="button button-primary button-small" type="button" onClick={publishSheet}>Publish result sheet</button>
                </>}
                {resultStage === "approved" && activeRole !== "admin" && <p className="demo-stage-hint">Marks approved · the school admin will publish the result sheet.</p>}
                {resultStage === "published" && <p className="demo-stage-hint">Published · students and families can now view this report card.</p>}
              </div>
              {stageNote && <p className="demo-stage-note">{stageNote}</p>}
              <div className="demo-table-wrap"><table className="demo-marks-table">
                <thead><tr><th>STUDENT</th><th>ADMISSION NO.</th><th>MARK / {maxScore}</th><th>SUBJECT SCORE</th></tr></thead>
                <tbody>{demo.students.map((student) => {
                  const mark = markFor(student.id);
                  const entered = mark && mark.score !== "" && Number.isFinite(Number(mark.score));
                  const percentage = entered ? Math.round((Number(mark.score) / maxScore) * 100) : null;
                  return <tr key={student.id}>
                    <td>{student.name}</td>
                    <td>{student.admissionNumber}</td>
                    <td>{canEditMarks ? <input className="text-input assessment-score-input" type="number" min="0" max={maxScore} step="1" value={mark?.score ?? ""} aria-label={`Mark for ${student.name}`} onFocus={(event) => event.target.select()} onChange={(event) => updateMark(student.id, event.target.value)} /> : entered ? mark.score : "—"}</td>
                    <td>{percentage == null ? "—" : <><b>{percentage}%</b> <span className="demo-grade-badge">{gradeForPercentage(percentage, defaultGradingSettings.bands)}</span></>}</td>
                  </tr>;
                })}</tbody>
              </table></div>
              <p className="demo-workflow-hint">Each mark is entered out of {maxScore} and capped at the maximum. Aster scales it to a subject score for the published report.</p>
            </section>

            <section className="demo-result-layout">
              <div className="demo-result-intro">
                <span className="demo-label">PUBLISHED REPORT PREVIEW</span><h2>Every subject, one clear picture.</h2><p>Choose a fictional student to preview the report card. The {assessment.subject} row reflects the marks entered above; the other subjects are already approved.</p>
                <label htmlFor="demo-student-select">Student</label><select id="demo-student-select" value={selectedStudent.id} onChange={(event) => setSelectedStudentId(event.target.value)}>{demo.students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select>
                <div className="demo-result-note"><span>✓</span><p>{resultStage === "published" ? "Published reports give students and families a simple, read-only view of school-approved results." : "This report card is a live preview. Publish the result sheet to release it to students."}</p></div>
              </div>
              <article className="demo-report-card">
                <div className="demo-report-top"><div className="demo-report-logo"><AsterLogoMark /></div><span><strong>{demo.school.name}</strong><small>{demo.school.location}</small></span><i>{resultStage === "published" ? "PUBLISHED" : "DRAFT PREVIEW"}</i></div>
                <div className="demo-report-title"><span>STUDENT REPORT CARD</span><h2>Term 1 Results</h2><p>{demo.school.academicYear} academic year</p></div>
                <div className="demo-report-student"><div><small>STUDENT</small><strong>{selectedStudent.name}</strong></div><div><small>CLASS</small><strong>{demo.school.grade} {demo.school.section}</strong></div><div><small>ADMISSION NO.</small><strong>{selectedStudent.admissionNumber}</strong></div></div>
                <div className="demo-report-summary"><div><small>OVERALL AVERAGE</small><strong>{selectedStudent.reportAverage}%</strong><span>Across {selectedStudent.reportScores.length} subjects</span></div><div><small>OVERALL GRADE</small><strong>{selectedStudent.reportGrade}</strong><span>Class position {positionOf(selectedStudent.id)} of {demo.students.length}</span></div></div>
                <div className="demo-report-table-wrap"><table className="demo-report-table"><thead><tr><th>SUBJECT</th><th>SCORE</th><th>GRADE</th><th>COMMENT</th></tr></thead><tbody>{selectedStudent.reportScores.map((item) => <tr key={item.subject}><td>{item.subject}</td><td>{item.score}%</td><td><span>{gradeForPercentage(item.score, defaultGradingSettings.bands)}</span></td><td>{item.score >= 80 ? "Excellent" : item.score >= 60 ? "Good progress" : "Keep practising"}</td></tr>)}</tbody></table></div>
                <div className="demo-report-signatures"><span><i /><b>Form teacher</b><small>{demo.people.formTeacher}</small></span><span><i /><b>Principal</b><small>{demo.people.admin}</small></span><span><i /><b>Parent / guardian</b><small>Signature</small></span></div>
                <p className="demo-report-disclaimer">Fictional sample report · Not an official school record</p>
              </article>
            </section>
          </>}

          {page === "students" && <section className="demo-panel demo-register-panel">
            <div className="demo-panel-heading"><div><h2>{demo.school.grade} {demo.school.section} student register</h2><p>Sample records with class placement and the latest published average.</p></div><span className="demo-label">{demo.students.length} SAMPLE STUDENTS</span></div>
            <div className="demo-table-wrap"><table className="demo-register-table"><thead><tr><th>STUDENT</th><th>ADMISSION NO.</th><th>CLASS</th><th>AVERAGE</th><th>GRADE</th><th>PROGRESS</th></tr></thead><tbody>{studentsWithResults.map((student) => <tr key={student.id}><td><span className="demo-register-avatar">{getInitials(student.name)}</span><strong>{student.name}</strong></td><td>{student.admissionNumber}</td><td>{demo.school.grade} {demo.school.section}</td><td><b>{student.reportAverage}%</b></td><td><span className="demo-grade-badge">{student.reportGrade}</span></td><td><div className="demo-register-progress"><i style={{ width: `${student.reportAverage}%` }} /></div></td></tr>)}</tbody></table></div>
          </section>}

          {page === "people" && <section className="demo-people-grid">
            {demoRoles.map(([role, label]) => <article className="demo-panel demo-person-card" key={role}><span className={`demo-team-avatar ${role}`}>{getInitials(demo.people[role])}</span><span className="demo-label">{label}</span><h2>{demo.people[role]}</h2><p>{role === "admin" ? "Manages the school profile, academic setup, staff, and published results." : role === "formTeacher" ? `Supports ${demo.school.grade} ${demo.school.section}, its student records, and class progress.` : role === "subjectTeacher" ? `Prepares ${assessment.subject} assessments and submits marks for review.` : "Checks published results and tracks personal learning progress."}</p><button className="demo-person-view" type="button" onClick={() => { setActiveRole(role); setPage("overview"); }}>Preview this workspace <span>→</span></button></article>)}
          </section>}

          <footer className="demo-footer"><span>Demo data is fictional, generated in your browser, and never saved to Aster.</span><button type="button" onClick={onSignIn}>Have school access? <b>Sign in →</b></button></footer>
        </div>
      </main>
    </div>
  );
}

export default DemoMode;
