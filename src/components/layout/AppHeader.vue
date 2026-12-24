<template>
  <header class="app-header">
    <div class="d-flex align-center justify-space-between">
      <div class="header-title-wrap">
        <h1 class="app-title">{{ title }}</h1>
        <div class="app-sub">{{ subtitle }}</div>
      </div>
      <div class="d-flex align-center gap-2">
        <slot name="actions" />
        <v-btn
          icon="mdi-download-outline"
          variant="text"
          size="small"
          color="grey-darken-1"
          :title="'导出备份'"
          @click="$emit('export')"
        />
      </div>
    </div>
    <slot />
  </header>
</template>

<script setup>
defineProps({ title: String, subtitle: String })
defineEmits(['export'])
</script>

<style scoped>
.app-header {
  background: #fff;
  padding: 14px 16px 10px;
  border-bottom: 1px solid #e5e7eb;
  flex: none;
}
.app-title {
  font-size: 17px;
  font-weight: 600;
  margin: 0;
  line-height: 1.3;
}
.app-sub {
  font-size: 11px;
  color: #6b7280;
  margin-top: 2px;
}
@media (min-width: 960px) {
  .app-header { padding: 18px 32px; }
  .app-title { font-size: 21px; font-weight: 700; }
  .app-sub { font-size: 12px; margin-top: 3px; }
}
</style>
