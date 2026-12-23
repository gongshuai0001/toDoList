<template>
  <div class="empty">
    <div v-if="title" class="empty-title">{{ title }}</div>
    <div>{{ description }}</div>
  </div>
</template>

<script setup>
defineProps({ title: String, description: String })
</script>

<style scoped>
.empty {
  text-align: center;
  padding: 30px 16px;
  color: #6b7280;
  font-size: 13px;
}
.empty-title {
  font-size: 14px;
  color: #1f2937;
  font-weight: 500;
  margin-bottom: 4px;
}
</style>
