<script setup>
defineProps({
  rows: { type: Array, required: true },
  columns: { type: Array, required: true },
  label: { type: String, required: true },
  empty: { type: String, required: true },
})
</script>

<template>
  <div v-if="rows.length" class="table-wrap" tabindex="0" role="region" :aria-label="label">
    <table>
      <caption class="visually-hidden">{{ label }}</caption>
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col">{{ column.label }}</th>
          <th v-if="$slots.actions" class="actions" scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td v-for="column in columns" :key="column.key">{{ row[column.key] }}</td>
          <td v-if="$slots.actions" class="actions"><slot name="actions" :row="row" /></td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else class="empty" role="status">{{ empty }}</p>
</template>
