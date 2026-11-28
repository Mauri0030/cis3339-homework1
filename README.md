# CIS 3339 Homework 1

A student management application for maintaining student records, a course catalog, and course enrollments. Vue 3, Vue Router, and Pinia power the interface. Express serves the production app and its REST API, and MongoDB stores the records.

The professor's original instructions and grading criteria are in [ASSIGNMENT.md](ASSIGNMENT.md).

## Prerequisites

- Node.js 22.12 or later on the Node 22 release line, or Node.js 24 or later, with npm
- MongoDB Community Edition running locally on port 27017
- A modern browser

On Windows, start the **MongoDB Server** service from the Services app if it was installed as a service. Its default service name is `MongoDB`. You can also run `Start-Service MongoDB` in an elevated PowerShell. On Linux with the official systemd installation, run `sudo systemctl start mongod`. With a Homebrew installation on macOS, run `brew services start` followed by the installed `mongodb-community` formula name.

The root `.env` supplies the local configuration:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/cis3339_homework1
PORT=3000
```

The server initializes its collections, schema validation, and indexes at startup. An empty or nonexistent database is supported with no seed, import, or migration.

## Install, build, and run

From the repository root, run:

```bash
npm install
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000). Express serves the build from `frontend/dist`. The Students, Courses, and Enrollments pages also work when opened or refreshed directly. Use Ctrl+C to stop the server.

## API

| Method and path | Operation |
| --- | --- |
| `GET /api/students` | List students. Add `?q=John` to search by partial name or exact student ID. |
| `POST /api/students` | Add a student with `id`, `name`, `phone`, and `zip`. |
| `DELETE /api/students/:id` | Delete a student and their enrollments. |
| `GET /api/courses` | List courses. |
| `POST /api/courses` | Add a course with `id` and `name`. |
| `DELETE /api/courses/:id` | Delete a course and its enrollments. |
| `POST /api/enrollments` | Enroll a student using `studentId` and `courseId`. |
| `GET /api/courses/:id/students` | List students enrolled in a course. |

Send IDs, phone numbers, and ZIP codes as strings so that leading zeros are preserved. Course IDs are stored in uppercase. Validation errors return 400, unknown records return 404, and duplicate records return 409. The server orders writes that affect enrollments to preserve relationships on one local server process with standalone MongoDB.

## Verify the application

From a fresh database, use the examples in the professor's testing instructions to add John and Jane and two courses. Verify search, duplicate rejection, and rosters. Restart Express and confirm the records remain available. Delete one enrolled student and one course and confirm the related enrollment records disappear. Refresh each routed page in the production build.

If the server reports a database connection error, check that MongoDB is running at `127.0.0.1:27017`. If the browser reports that the build is missing, run `npm run build` from the repository root.
