const records = {
  students: { id: 40, name: 120, phone: 40, zip: 20 },
  courses: { id: 40, name: 120 },
  enrollments: { studentId: 40, courseId: 40 },
}

export async function initializeDatabase(db) {
  await Promise.all(Object.entries(records).map(async ([name, fields]) => {
    const properties = Object.fromEntries(
      Object.entries(fields).map(([key, maxLength]) => [
        key, { bsonType: 'string', minLength: 1, maxLength },
      ]),
    )
    try {
      await db.createCollection(name, {
        validator: {
          $jsonSchema: { bsonType: 'object', required: Object.keys(fields), properties },
        },
      })
    } catch (error) {
      if (error.code !== 48) throw error // Collection already exists.
    }
  }))

  const students = db.collection('students')
  const courses = db.collection('courses')
  const enrollments = db.collection('enrollments')
  await Promise.all([
    students.createIndex({ id: 1 }, { unique: true }),
    courses.createIndex({ id: 1 }, { unique: true }),
    enrollments.createIndexes([
      { key: { courseId: 1, studentId: 1 }, unique: true },
      { key: { studentId: 1 } },
    ]),
  ])
  return { students, courses, enrollments }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const labels = {
  id: 'ID', name: 'Name', phone: 'Phone number', zip: 'ZIP code',
  studentId: 'Student ID', courseId: 'Course ID',
}

export function readFields(collection, input) {
  return Object.fromEntries(Object.entries(records[collection]).map(([key, max]) => {
    const raw = input?.[key]
    const value = typeof raw === 'string' ? raw.trim() : ''
    if (!value) throw new HttpError(400, `${labels[key]} is required.`)
    if (value.length > max) {
      throw new HttpError(400, `${labels[key]} must be ${max} characters or fewer.`)
    }
    return [key, value]
  }))
}
