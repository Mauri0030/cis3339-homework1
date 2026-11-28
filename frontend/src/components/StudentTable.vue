<script setup>
import RecordTable from './RecordTable.vue'

defineProps({
  rows: { type: Array, required: true },
  label: { type: String, required: true },
  empty: { type: String, required: true },
})

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'id', label: 'Student ID' },
  { key: 'phone', label: 'Phone' },
  { key: 'zip', label: 'ZIP code' },
]
</script>

<template>
  <RecordTable :rows="rows" :columns="columns" :label="label" :empty="empty">
    <template v-if="$slots.actions" #actions="{ row }">
      <slot name="actions" :row="row" />
    </template>
  </RecordTable>
</template>
