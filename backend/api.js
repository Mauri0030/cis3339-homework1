import { Router } from 'express'
import { HttpError, readFields } from './database.js'

const projection = { _id: 0 }
const byName = { name: 1, id: 1 }
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function createApi({ students, courses, enrollments }) {
  const api = Router()
  // Run relationship changes in order on the single local server. Standalone
  // MongoDB does not support multi-document transactions.
  let pending = Promise.resolve()
  const ordered = (handler) => (req, res) => {
    const operation = pending.then(() => handler(req, res))
    pending = operation.catch(() => {})
    return operation
  }

  api.get('/students', async (req, res) => {
    const query = req.query.q ?? ''
    if (typeof query !== 'string' || query.length > 120) {
      throw new HttpError(400, 'Enter a search term of up to 120 characters.')
    }
    const term = query.trim()
    const match = term ? {
      $or: [{ name: { $regex: escapeRegex(term), $options: 'i' } }, { id: term }],
    } : {}
    res.json(await students.find(match, { projection }).sort(byName).toArray())
  })

  api.get('/courses', async (req, res) => {
    res.json(await courses.find({}, { projection }).sort({ id: 1 }).toArray())
  })

  for (const [kind, collection, enrollmentKey] of [
    ['student', students, 'studentId'],
    ['course', courses, 'courseId'],
  ]) {
    const route = `/${kind}s`
    const label = kind === 'student' ? 'Student' : 'Course'

    api.post(route, ordered(async (req, res) => {
      const record = readFields(`${kind}s`, req.body)
      if (kind === 'course') record.id = record.id.toUpperCase()
      try {
        await collection.insertOne({ ...record })
      } catch (error) {
        if (error.code === 11000) throw new HttpError(409, `${label} ID already exists.`)
        throw error
      }
      res.status(201).json(record)
    }))

    api.delete(`${route}/:id`, ordered(async (req, res) => {
      const id = kind === 'course' ? req.params.id.toUpperCase() : req.params.id
      if (!await collection.findOne({ id })) throw new HttpError(404, `${label} not found.`)
      // Delete dependents first so a failed write cannot leave orphan records.
      const result = await enrollments.deleteMany({ [enrollmentKey]: id })
      await collection.deleteOne({ id })
      res.json({ deletedEnrollments: result.deletedCount })
    }))
  }

  api.post('/enrollments', ordered(async (req, res) => {
    const record = readFields('enrollments', req.body)
    record.courseId = record.courseId.toUpperCase()
    const [student, course] = await Promise.all([
      students.findOne({ id: record.studentId }),
      courses.findOne({ id: record.courseId }),
    ])
    if (!student) throw new HttpError(404, 'Student not found.')
    if (!course) throw new HttpError(404, 'Course not found.')
    try {
      await enrollments.insertOne({ ...record })
    } catch (error) {
      if (error.code === 11000) throw new HttpError(409, 'This student is already enrolled in this course.')
      throw error
    }
    res.status(201).json(record)
  }))

  api.get('/courses/:id/students', ordered(async (req, res) => {
    const courseId = req.params.id.toUpperCase()
    if (!await courses.findOne({ id: courseId })) throw new HttpError(404, 'Course not found.')
    const roster = await enrollments.aggregate([
      { $match: { courseId } },
      { $lookup: { from: 'students', localField: 'studentId', foreignField: 'id', as: 'student' } },
      { $unwind: '$student' },
      { $replaceWith: '$student' },
      { $project: projection },
      { $sort: byName },
    ]).toArray()
    res.json(roster)
  }))

  return api
}
