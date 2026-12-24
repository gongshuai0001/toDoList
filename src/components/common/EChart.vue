<template>
  <div ref="el" :style="{ height: height }" />
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import echarts from '@/plugins/echarts.js'

const props = defineProps({ option: { type: Object, required: true }, height: { type: String, default: '220px' } })
const el = ref(null)
let chart = null
let observer = null

function render() {
  if (!chart) return
  chart.resize()
  chart.setOption(props.option, true)
}

onMounted(() => {
  chart = echarts.init(el.value)
  render()
  window.addEventListener('resize', render)
  if ('ResizeObserver' in window) {
    observer = new ResizeObserver(render)
    observer.observe(el.value)
  }
})
watch(() => props.option, render, { deep: true })
onBeforeUnmount(() => {
  window.removeEventListener('resize', render)
  if (observer) observer.disconnect()
  if (chart) chart.dispose()
  chart = null
  observer = null
})
</script>
