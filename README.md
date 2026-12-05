# Aster

Aster is a single-school results system with a Vite frontend, Express API, Neon Postgres, and Neon Managed Auth. One deployment hosts one school; there is no multi-school or SaaS layer.

## Requirements

- Node.js 22 or newer
- npm

## Configure Neon and authentication

1. Create a project and database in Neon.
2. Copy the pooled connection string from the Neon dashboard.
3. Link the project and production branch with `neon link`, then run `neon deploy` to enable Managed Auth from `neon.ts`.
4. Require verified email addresses with `neon neon-auth config email-password update --enabled --require-email-verification --email-verification-method otp --send-verification-email-on-sign-up`.
5. Add the deployed Vercel origin to Neon Auth's trusted domains with `neon neon-auth domain add https://your-app.vercel.app`.
6. Set `DATABASE_URL` in `.env.local` or `.env`; `neon env pull` can retrieve it after the branch is linked.

Keep `.env` private; it is ignored by Git. Never commit or share the database connection string. Managed Auth is available in this project's AWS region, but cannot be used with Neon IP Allow or Private Networking.

## Run locally

```sh
npm install
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). Vite proxies `/api` requests to the Express API on port `4000`. `neon env pull` writes `NEON_AUTH_BASE_URL` to `.env.local`; Vite uses it as the public auth URL. The API verifies bearer tokens against that branch's Managed Auth JWKS. The API creates school, membership, invitation, subject, class, student, teacher-assignment, attendance, assessment, and mark tables automatically.

The production frontend can be built with `npm run build`; `npm start` serves the built frontend and API on port `4000`. `DATABASE_URL` must be available to the server.

## Deploy the API to Render

1. In Render, choose **New → Blueprint** and connect this repository. Render reads `render.yaml` and creates the `aster-api` web service.
2. Set `DATABASE_URL` to the Neon **pooled** connection string when Render prompts for it.
3. Set `NEON_AUTH_BASE_URL` to the Managed Auth Base URL shown by `neon env pull` (or in the Neon Auth configuration tab).
4. The production frontend at `https://resultpro-ruby.vercel.app` is allowed by default. Set `FRONTEND_ORIGINS` to add any other exact trusted origins (no trailing slash; comma-separated).
5. In Resend, verify a sender domain. Set `RESEND_API_KEY`, `EMAIL_FROM` (for example, `Aster <invites@yourdomain.com>`), and `APP_BASE_URL` to your Vercel origin in the Render service environment.
6. Deploy the service and verify `https://<your-render-service>.onrender.com/api/health` returns `{"status":"ok"}`.

Account welcome, teacher-registration, and student/parent invitation emails are sent by the API through Resend. Keep the Resend API key only in Render or a private local `.env` file; never add it to the frontend or commit it. Until email settings are configured, Aster reports delivery failures in the relevant workflow.

## School account setup

Choose **Create an account**, enter your name, email, and password, then verify the email. Aster emails the account reference and sign-in instructions after verification. The verified email address is the sign-in ID; the password is the one chosen during registration and is never emailed.

The first verified account to sign in is offered the one-time **Set up your school** wizard, where an administrator records the school name, type, contact email, educational levels, and subjects by grade. Completing the wizard creates the single school profile and makes that account its first administrator. Every later account joins the same school only through an invitation from an administrator; there is no self-service school creation and no school switcher.

The school is resolved on the server, and every account is checked against its membership for each API request. There is one school per deployment, so a single workspace URL serves the whole community; visitors must sign in with a verified account that belongs to this school.

The service uses Render's **Free** plan. Free web services sleep after inactivity and can take around a minute to wake when the next request arrives, so this is not an always-on backend. Upgrade the service to a paid plan in Render if you later need it to stay awake. Render and this Neon project are both configured for Oregon.

## Deploy the frontend to Vercel

1. Import the same repository into Vercel; `vercel.json` builds the Vite app to `dist`.
2. Add `VITE_API_URL` with the Render service's base URL, for example `https://aster-api.onrender.com` (no trailing slash).
3. Add `VITE_NEON_AUTH_URL` with the same Neon Managed Auth Base URL used by the API.
4. Deploy or redeploy. These URLs are public frontend configuration, not secrets.

The browser calls the Render API directly. The API allows the production frontend origin and any additional origins listed in `FRONTEND_ORIGINS`; update that Render variable if you use another Vercel domain. Local Vite development uses its `/api` proxy instead.

## API

- `GET /api/health` — API health check
- `GET /api/school` — return the single school profile and the signed-in account's role, or `null` before setup
- `POST /api/school` — create the single school profile and make the verified account its first administrator (only while no school exists)
- `GET /api/school/logo` — load the school logo for an authenticated school member
- `PUT` or `DELETE /api/school/logo` — add, replace, or remove a school logo (school administrators only; PNG data up to 64 KB and 512 × 512 pixels)
- `GET /api/school/academic-calendar` — list sessions, current session/term, and configured term dates (school administrators only)
- `GET /api/school/academic-calendar/rollover-preview?sourceAcademicYear=2025/2026&targetAcademicYear=2026/2027` — preview student placements for a year-end rollover (school administrators only)
- `POST /api/school/academic-calendar/rollover` — atomically promote, repeat, or archive students into the next session (school administrators only)
- `POST /api/school/academic-calendar/sessions` — add a consecutive-year session, creating its three terms (school administrators only)
- `PUT /api/school/academic-calendar/current-session` and `/current-term` — set the current session or term (school administrators only)
- `PUT /api/school/academic-calendar/terms` — save non-overlapping start/end date ranges for Term 1–3 (school administrators only)
- `GET /api/school/dashboard` — return role-scoped school metrics and recent activity
- `GET /api/school/subjects` — list saved grade subjects for a school member
- `PUT /api/school/subjects` — replace a grade's subjects (school administrators only)
- `GET /api/school/classes` — list school classes for a member
- `GET /api/school/educational-levels` — read configured school levels (administrators and teachers)
- `PUT /api/school/educational-levels` — configure enabled school levels (school administrators only)
- `GET /api/school/attendance?classId=:classId&date=YYYY-MM-DD` — load the active class roster and saved attendance for a school day
- `GET /api/school/attendance/report?classId=:classId&from=YYYY-MM-DD&to=YYYY-MM-DD` — summarize student attendance counts over a range of up to 366 days
- `PUT /api/school/attendance` — save complete daily attendance for a class (school administrators and assigned teachers)
- `POST /api/school/classes` — create a class using saved grade subjects and an existing academic session (school administrators only)
- `DELETE /api/school/classes/:classId` — delete an empty class without published results (school administrators only)
- `GET /api/school/classes/:classId/subject-enrolment` and `PUT /api/school/classes/:classId/subject-enrolment` — view or save per-student stream/subject selections for senior-secondary classes (school administrators only; other levels take all class subjects)
- `GET /api/school/teaching-assignments` — list all assignments and accepted teachers for admins; teachers only see their own assignments
- `PUT /api/school/classes/:classId/teaching-assignments` — assign or reassign a teacher to a class subject (school administrators only)
- `DELETE /api/school/teaching-assignments/:assignmentId` — remove an assignment (school administrators only)
- `GET /api/school/form-masters` — list class form-master assignments (school administrators only)
- `PUT /api/school/form-masters` and `DELETE /api/school/form-masters/:classId` — assign or remove one form master for a class (school administrators only)
- `GET`, `PUT`, or `DELETE /api/school/my-signature` — manage the signed-in primary administrator’s principal signature or an assigned form master’s own signature
- `GET /api/school/assessments` — list school assessments for admins or the signed-in teacher's assignments
- `POST /api/school/assessments` — create an assessment for an assigned class subject (school administrators only)
- `GET /api/school/result-sheet?classId=:classId&term=Term%201` — calculate the live class result sheet, or return its published snapshot
- `POST /api/school/result-sheet/publish` — freeze an approved class/term result sheet (school administrators only); every assessment for that term must be approved
- `GET /api/school/grading-settings` — read the school’s grade bands and class-position rules (school administrators only)
- `PUT /api/school/grading-settings` — save grade bands and class-position rules for future publications (school administrators only)
- `GET /api/school/my-results` — list only the authenticated student's results or the explicitly linked children’s results for a verified parent account
- `GET /api/school/notifications` and `POST /api/school/notifications/:notificationId/read` — list or mark the signed-in student's result notifications as read
- `GET /api/school/assessments/:assessmentId/marks` — view the assessment's saved roster and marks
- `PUT /api/school/assessments/:assessmentId/marks` — save draft marks for rostered students (assigned teacher only)
- `POST /api/school/assessments/:assessmentId/submit` — submit complete marks for administrator review (assigned teacher only)
- `PATCH /api/school/assessments/:assessmentId/review` — approve submitted marks or return them with a note (school administrators only)
- `GET /api/school/students` — search and page through the student register; administrators see the whole school, while teachers see only students in a class they form or a subject they teach
- `POST /api/school/students` — enrol a student (school administrators only)
- `POST /api/school/students/import` — atomically import 1–200 students into one school class (school administrators only; JSON body: `{ "classId": "<class UUID>", "students": [{ "firstName": "...", "lastName": "...", "admissionNumber": "...", "guardianEmail": "...", "guardianPhone": "..." }] }`)
- `PUT /api/school/students/:studentId` — update a student record (school administrators only)
- `PATCH /api/school/students/:studentId/status` — archive or reactivate a student (school administrators only)
- `POST /api/school/teacher-credentials` — create a teacher profile or issue a student/parent portal login (school administrators only; the plaintext password is returned once)
- `POST /api/auth/teacher-login` — authenticate with a teacher ID and password and issue a teacher session
- `GET /api/auth/session` — restore the authenticated user or teacher session
- `POST /api/auth/teacher-logout` — revoke the active teacher session
- `POST /api/school/invitations` — invite a student or a parent/guardian linked to one specific student record
- `POST /api/account/welcome-email` — send the authenticated, verified account holder their sign-in ID and account reference once
- `GET /api/school/invitations` — list pending and expired invitations for school administrators
- `POST /api/school/invitations/:invitationId/resend` — rotate an invitation token and issue a new seven-day activation link
- `DELETE /api/school/invitations/:invitationId` — revoke an unaccepted invitation
- `POST /api/invitations/accept` — accept an invitation for the signed-in, verified email address

Printed student report cards and exported result sheets identify the school by name and its unique reference; each print/export uses that school's result data. A school administrator can upload or remove the school logo from **Profile**. Aster optimizes PNG/JPEG/WebP uploads to a PNG (up to 512 × 512 pixels and 64 KB) stored with that school's database record; the logo appears on individual report cards and printed class result sheets. School administrators explicitly assign one form master per class from the **Teachers** page. The school’s primary administrator and assigned form masters upload their own PNG/JPEG/WebP signature in **Results**; Aster optimizes the image to a private PNG, limited to 64 KB and 1600 × 600 pixels, and stores it in the school database. Only the assigned form master’s signature for that class and the principal signature appear on published reports shared with that school’s linked students and parents.

School membership is checked on the server for every school API request; CORS is not an authorization boundary. School administrators register teachers by name and email on the **Teachers** page. Aster immediately creates the teacher profile and generates a permanent staff ID and password. The administrator sees both once in the app and receives them by email so they can share the credentials with the teacher through a private channel. Only a salted password hash is stored. Teachers sign in directly with the assigned ID and password; they do not create an account or verify an email. Their profile is available immediately for class and duty assignments. Teacher sessions are stored as hashes, expire after seven days, and are revoked when an administrator reissues the password by registering the same email again; the teacher ID stays the same. Existing teachers without a staff credential can be provisioned by registering them on the **Teachers** page. Student invitations are created from the corresponding student register row; accepting one atomically connects the verified account to exactly one student record in that school. Parent invitations are also created from the student register, but only to that student’s saved guardian email. After the invited address is verified and the invitation accepted, the parent can view published reports only for explicitly linked children. If a school changes a child’s guardian email, the previous parent link is removed. A parent invitation does not link or replace the student’s own portal account.

Administrators can optionally upload a teacher photo while registering staff and a student photo while enrolling or editing a student. PNG, JPEG, and WebP files are optimized to a small PNG thumbnail (up to 128 × 128 pixels and 16 KB), stored within that school’s records, and shown in the teacher and student registers. A teacher photo can be replaced by registering the same email again with a new photo.

Administrators can also import students from the student register using the downloadable CSV template. The required columns are `firstName`, `lastName`, and `admissionNumber`; `guardianEmail` and `guardianPhone` are optional. Header matching ignores capitalization, spaces, underscores, and hyphens. Imports support files under 1 MB and up to 200 student rows, assign the entire batch to one selected class, and show validation errors and a row preview before submission. The API rejects duplicate admission numbers within the file or already registered at the school; the batch is all-or-nothing, so a conflict imports no students.

## Curriculum subjects

During school profile creation, administrators select the educational levels they offer and choose subjects by grade. The selected levels and subjects are saved together with the school profile; administrators can refine the setup later under **Classes & subjects**. Saved subjects belong to the school; teachers can view them but cannot edit them. The built-in catalogue covers early years (Pre-Nursery, Nursery 1–2), primary (Primary 1–5), junior secondary (JSS 1–3), and senior secondary (SSS 1–3), with the senior secondary subject bank grouped into Science, Arts, and Commerce streams. The catalogue is a starting point, not a claim that every optional subject applies to every school. Confirm current grade-specific subjects with the official NERDC curriculum pages and the relevant state education authority:

- [Revised Basic Education Curriculum](https://nerdc.gov.ng/content_manager/new_curriculum_home.html)
- [Revised Senior Secondary Education Curriculum](https://nerdc.gov.ng/content_manager/new_senior_curriculum_home.html)

## Data readiness

The **Academic calendar** page lets administrators add consecutive-year school sessions, set the current session and term, and configure non-overlapping dates for Term 1–3. Existing class years are migrated into the calendar; new classes must use a configured session. Add the first session before creating classes. At year end, administrators can preview a rollover from one session to the next, change individual students to repeating or completing their school level, and then apply the plan once. Missing destination classes are created using the existing grade subject catalogue; teachers and form masters must be assigned to the new classes separately. Earlier classes and published result snapshots remain available, and students archived as completing a level retain access to their portal history.

Login, email verification, school profiles, school memberships, invite-only access, subject selections, classes, student records, student-account links, parent-to-student links, teacher-to-class/subject assignments, daily attendance, assessments, marks, assessment reviews, and published result snapshots are persisted in Neon. Administrators can enrol, search, update, archive, and reactivate student records; class deletion is blocked when student records or published results still reference it. Teacher assignments are visible to the assigned teacher, and teacher class listings, assessments, attendance, and result sheets are limited to their assigned classes and subjects. Each attendance record is scoped to a school, class, date, and active student roster. Each assessment snapshots its active class roster when it is created. Teachers can save incomplete mark drafts, but must enter marks for every student on that snapshot before submission. Administrators can approve submitted marks or return them with a required note. The term result sheet includes approved assessments only and calculates each student-subject percentage as total approved points earned divided by total possible approved points; subjects with no approved marks remain ungraded. Publishing requires every assessment in the selected class and term to be approved, saves an immutable snapshot, and prevents adding further assessments to that term. Linked student accounts can view only their own published snapshots; parent accounts can view only the published snapshots for children explicitly linked through verified, student-specific guardian invitations.

The overview now loads school-scoped counts, published-result averages, and recent assessment or publication activity from saved records. Administrators see school-wide data, teachers see their assigned classes and subjects, students see their own published reports, and parents see reports only for explicitly linked children. Administrators and assigned teachers can save daily attendance for each active student using present, absent, late, or excused statuses and review student totals across a date range. Students can print an individual report card, parents can select and print a linked child’s report, and administrators can print one card per student from a published class snapshot. The school can edit its grade bands, tie rule, and incomplete-results policy under **Grading rules**. The default is an editable A1–F9 template; class positions use competition ranking and wait until all configured subjects are graded. New publications snapshot these rules, subject grades, overall grades, and eligible class positions; changing settings does not alter older reports. Parent portal access requires an administrator to record the guardian’s email and send that guardian a student-specific invitation. Before using real student information, deploy and test the updated API, confirm privacy requirements and backups, and verify school permissions in the production environment.
