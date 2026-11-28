<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { request } from '../api'
import { useRegistry } from '../stores/registry'
import { useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Panel from '../components/Panel.vue'
import StudentTable from '../components/StudentTable.vue'

const registry = useRegistry()
const blank = { name: '', id: '', phone: '', zip: '' }
const form = reactive({ ...blank })
const query = ref('')
const activeQuery = ref('')
const matched = ref([])
const load = useAction()
const search = useAction()
const change = useAction()
const removal = useAction()
const busy = computed(() =>
  load.state.pending || search.state.pending || change.state.pending || removal.state.pending,
)
const shownStudents = computed(() => activeQuery.value ? matched.value : registry.students)

onMounted(() => load.run(registry.loadStudents))

function findStudents() {
  return search.run(async () => {
    const term = query.value.trim()
    if (!term) {
      clearSearch()
      return
    }
    matched.value = await request(`/students?q=${encodeURIComponent(term)}`)
    activeQuery.value = term
  })
}

function clearSearch() {
  query.value = ''
  activeQuery.value = ''
  matched.value = []
  search.state.error = ''
}

function addStudent() {
  return change.run(async () => {
    await registry.addStudent({ ...form })
    Object.assign(form, blank)
    clearSearch()
    change.state.success = 'Student added.'
  })
}

function deleteStudent(student) {
  if (!window.confirm(`Delete ${student.name} (${student.id}) and all of their enrollments?`)) return
  return removal.run(async () => {
    await registry.removeStudent(student.id)
    matched.value = matched.value.filter((item) => item.id !== student.id)
    removal.state.success = 'Student and any enrollments deleted.'
  })
}
</script>

<template>
  <div class="page-heading">
    <h1>Students</h1>
    <p>Add students, look up their details, and manage student records.</p>
  </div>
  <div class="columns">
    <Panel title="Add a student">
      <form class="field-stack" @submit.prevent="addStudent">
        <label for="student-name">Name
          <input id="student-name" v-model.trim="form.name" maxlength="120" required>
        </label>
        <label for="student-id">Student ID
          <input id="student-id" v-model.trim="form.id" maxlength="40" required>
        </label>
        <label for="student-phone">Phone number
          <input id="student-phone" v-model.trim="form.phone" type="tel" maxlength="40" required>
        </label>
        <label for="student-zip">ZIP code
          <input id="student-zip" v-model.trim="form.zip" maxlength="20" required>
        </label>
        <button :disabled="busy" type="submit">Add student</button>
      </form>
      <Feedback :state="change.state" />
    </Panel>

    <Panel title="Student directory">
      <form class="search-form" @submit.prevent="findStudents">
        <label for="student-search">Search by name or student ID
          <input id="student-search" v-model="query" type="search" maxlength="120" placeholder="e.g. John or 1001">
        </label>
        <button :disabled="busy || !!load.state.error" type="submit">Search</button>
        <button v-if="activeQuery" :disabled="busy" class="secondary" type="button" @click="clearSearch">
          Clear
        </button>
      </form>
      <Feedback :state="load.state" loading="Loading students…" />
      <Feedback :state="search.state" loading="Searching students…" />
      <Feedback :state="removal.state" loading="Deleting student…" />
      <button v-if="load.state.error" type="button" class="secondary" @click="load.run(registry.loadStudents)">
        Retry loading students
      </button>
      <template v-else-if="!load.state.pending && !search.state.pending">
        <p v-if="activeQuery" class="result-label" role="status">
          Results for “{{ activeQuery }}” ({{ shownStudents.length }})
        </p>
        <StudentTable
          :rows="shownStudents"
          label="Student directory"
          :empty="activeQuery ? 'No students match this search.' : 'No students yet. Add a student to get started.'"
        >
          <template #actions="{ row }">
            <button
              class="danger"
              type="button"
              :disabled="busy"
              :aria-label="`Delete student ${row.name} (${row.id})`"
              @click="deleteStudent(row)"
            >Delete</button>
          </template>
        </StudentTable>
      </template>
    </Panel>
  </div>
</template>
