<template>
  <div ref="el" :style="{ height: height }" />
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import echarts from '@/plugins/echarts.js'

const props = defineProps({ option: { type: Object, required: true }, height: { type: String, default: '220px' } })
const el = ref(null)
let chart = null

function render() {
  if (!chart) return
  chart.setOption(props.option, true)
}

onMounted(() => {
  chart = echarts.init(el.value)
  render()
  window.addEventListener('resize', render)
})
watch(() => props.option, render, { deep: true })
onBeforeUnmount(() => {
  window.removeEventListener('resize', render)
  if (chart) chart.dispose()
  chart = null
})
</script>
