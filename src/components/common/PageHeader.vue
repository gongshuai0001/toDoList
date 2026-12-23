<template>
  <div class="section-head">
    <div class="section-title">
      <span class="dot" :style="{ background: color }" />
      <span>{{ title }}</span>
      <v-chip size="x-small" variant="outlined" class="count-chip">{{ count }}</v-chip>
    </div>
    <slot name="action" />
  </div>
</template>

<script setup>
defineProps({ title: String, color: String, count: { type: Number, default: 0 } })
</script>

<style scoped>
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 2px 8px;
}
.count-chip {
  font-size: 11px;
  height: 18px;
}
</style>
