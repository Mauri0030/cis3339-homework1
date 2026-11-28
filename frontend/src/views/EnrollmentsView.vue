<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { request } from '../api'
import { useRegistry } from '../stores/registry'
import { useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Panel from '../components/Panel.vue'
import StudentTable from '../components/StudentTable.vue'

const registry = useRegistry()
const selection = reactive({ studentId: '', courseId: '' })
const rosterCourse = ref('')
const rosterRevision = ref(0)
const roster = ref([])
const rosterState = reactive({ pending: false, error: '' })
const catalog = useAction()
const enrollment = useAction()
const canEnroll = computed(() => registry.students.length > 0 && registry.courses.length > 0)
const catalogBusy = computed(() => catalog.state.pending || !!catalog.state.error)

function loadCatalog() {
  return catalog.run(() => Promise.all([registry.loadStudents(), registry.loadCourses()]))
}

onMounted(loadCatalog)

watch([rosterCourse, rosterRevision], async ([id], previous, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  roster.value = []
  Object.assign(rosterState, { pending: !!id, error: '' })
  if (!id) return
  try {
    const students = await request(`/courses/${encodeURIComponent(id)}/students`)
    if (current) roster.value = students
  } catch (error) {
    if (current) rosterState.error = error.message
  } finally {
    if (current) rosterState.pending = false
  }
})

function enroll() {
  return enrollment.run(async () => {
    const saved = await request('/enrollments', { method: 'POST', body: { ...selection } })
    enrollment.state.success = 'Student enrolled.'
    if (!rosterCourse.value) rosterCourse.value = saved.courseId
    else if (rosterCourse.value === saved.courseId) rosterRevision.value++
  })
}
</script>

<template>
  <div class="page-heading">
    <h1>Enrollments</h1>
    <p>Enroll a student in a course and see who’s on each course roster.</p>
  </div>
  <Feedback :state="catalog.state" loading="Loading students and courses…" />
  <button v-if="catalog.state.error" class="secondary retry" type="button" @click="loadCatalog">
    Retry loading students and courses
  </button>
  <div class="columns">
    <Panel title="Enroll a student">
      <p v-if="!catalogBusy && !canEnroll" class="empty">
        Add at least one <RouterLink to="/students">student</RouterLink> and one
        <RouterLink to="/courses">course</RouterLink> to create an enrollment.
      </p>
      <form class="field-stack" @submit.prevent="enroll">
        <label for="enrollment-student">Student
          <select id="enrollment-student" v-model="selection.studentId" :disabled="catalogBusy || enrollment.state.pending || !canEnroll" required>
            <option disabled value="">Choose a student</option>
            <option v-for="student in registry.students" :key="student.id" :value="student.id">
              {{ student.name }} ({{ student.id }})
            </option>
          </select>
        </label>
        <label for="enrollment-course">Course
          <select id="enrollment-course" v-model="selection.courseId" :disabled="catalogBusy || enrollment.state.pending || !canEnroll" required>
            <option disabled value="">Choose a course</option>
            <option v-for="course in registry.courses" :key="course.id" :value="course.id">
              {{ course.id }} · {{ course.name }}
            </option>
          </select>
        </label>
        <button :disabled="catalogBusy || enrollment.state.pending || !canEnroll" type="submit">Enroll student</button>
      </form>
      <Feedback :state="enrollment.state" />
    </Panel>
    <Panel title="Course roster">
      <label for="roster-course">Course
        <select id="roster-course" v-model="rosterCourse" :disabled="catalogBusy || !registry.courses.length">
          <option value="">Choose a course</option>
          <option v-for="course in registry.courses" :key="course.id" :value="course.id">
            {{ course.id }} · {{ course.name }}
          </option>
        </select>
      </label>
      <Feedback :state="rosterState" loading="Loading roster…" />
      <button v-if="rosterState.error" class="secondary" type="button" @click="rosterRevision++">Retry loading roster</button>
      <StudentTable
        v-if="rosterCourse && !rosterState.pending && !rosterState.error"
        :rows="roster"
        label="Enrolled students"
        empty="No students are enrolled in this course yet."
      />
      <p v-else-if="!rosterCourse && !catalogBusy" class="empty">
        {{ registry.courses.length ? 'Choose a course to see its roster.' : 'Add a course to view its roster.' }}
      </p>
    </Panel>
  </div>
</template>
