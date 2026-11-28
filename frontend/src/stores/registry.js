import { defineStore } from 'pinia'
import { ref } from 'vue'
import { request } from '../api'

export const useRegistry = defineStore('registry', () => {
  const students = ref([])
  const courses = ref([])

  async function loadStudents() {
    students.value = await request('/students')
  }

  async function loadCourses() {
    courses.value = await request('/courses')
  }

  async function addStudent(fields) {
    const student = await request('/students', { method: 'POST', body: fields })
    students.value = [...students.value, student].sort((a, b) => a.name.localeCompare(b.name))
    return student
  }

  async function removeStudent(id) {
    await request(`/students/${encodeURIComponent(id)}`, { method: 'DELETE' })
    students.value = students.value.filter((student) => student.id !== id)
  }

  async function addCourse(fields) {
    const course = await request('/courses', { method: 'POST', body: fields })
    courses.value = [...courses.value, course].sort((a, b) => a.id.localeCompare(b.id))
    return course
  }

  async function removeCourse(id) {
    await request(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' })
    courses.value = courses.value.filter((course) => course.id !== id)
  }

  return {
    students, courses, loadStudents, loadCourses, addStudent, removeStudent, addCourse, removeCourse,
  }
})
