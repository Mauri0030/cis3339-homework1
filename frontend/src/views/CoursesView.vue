<script setup>
import { computed, onMounted, reactive } from 'vue'
import { useRegistry } from '../stores/registry'
import { useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Panel from '../components/Panel.vue'
import RecordTable from '../components/RecordTable.vue'

const registry = useRegistry()
const blank = { id: '', name: '' }
const form = reactive({ ...blank })
const load = useAction()
const change = useAction()
const removal = useAction()
const busy = computed(() => load.state.pending || change.state.pending || removal.state.pending)
const columns = [
  { key: 'id', label: 'Course ID' },
  { key: 'name', label: 'Course name' },
]

onMounted(() => load.run(registry.loadCourses))

function addCourse() {
  return change.run(async () => {
    await registry.addCourse({ ...form })
    Object.assign(form, blank)
    change.state.success = 'Course added.'
  })
}

function deleteCourse(course) {
  if (!window.confirm(`Delete ${course.id} and all of its enrollments?`)) return
  return removal.run(async () => {
    await registry.removeCourse(course.id)
    removal.state.success = 'Course and any enrollments deleted.'
  })
}
</script>

<template>
  <div class="page-heading">
    <h1>Courses</h1>
    <p>Add courses and manage the course catalog.</p>
  </div>
  <div class="columns">
    <Panel title="Add a course">
      <form class="field-stack" @submit.prevent="addCourse">
        <label for="course-id">Course ID
          <input id="course-id" v-model.trim="form.id" maxlength="40" placeholder="e.g. CIS 3339" required>
        </label>
        <label for="course-name">Course name
          <input id="course-name" v-model.trim="form.name" maxlength="120" required>
        </label>
        <button :disabled="busy" type="submit">Add course</button>
      </form>
      <Feedback :state="change.state" />
    </Panel>
    <Panel title="Course catalog">
      <Feedback :state="load.state" loading="Loading courses…" />
      <Feedback :state="removal.state" loading="Deleting course…" />
      <button v-if="load.state.error" class="secondary" type="button" @click="load.run(registry.loadCourses)">
        Retry loading courses
      </button>
      <RecordTable
        v-else-if="!load.state.pending"
        :rows="registry.courses"
        :columns="columns"
        label="Course catalog"
        empty="No courses yet. Add a course to get started."
      >
        <template #actions="{ row }">
          <button
            class="danger"
            type="button"
            :disabled="busy"
            :aria-label="`Delete course ${row.id}`"
            @click="deleteCourse(row)"
          >Delete</button>
        </template>
      </RecordTable>
    </Panel>
  </div>
</template>
