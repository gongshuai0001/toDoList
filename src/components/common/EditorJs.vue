<template>
  <div class="editor-js" :style="{ minHeight }">
    <div ref="holderEl" class="editor-holder" />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import EditorJS from '@editorjs/editorjs'
import Header from '@editorjs/header'
import List from '@editorjs/list'
import Checklist from '@editorjs/checklist'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '输入内容…' },
  minHeight: { type: String, default: '130px' },
})
const emit = defineEmits(['update:modelValue'])

const holderEl = ref(null)
let editor = null
let ready = false
let disposed = false
let saveTimer = null
let saveChain = Promise.resolve()

/** 兼容旧版纯文本与 Editor.js JSON 数据，统一转换为 Editor.js 初始数据。 */
function parseData(raw) {
  const s = String(raw || '').trim()
  if (s.startsWith('{')) {
    try {
      const parsed = JSON.parse(s)
      if (parsed && Array.isArray(parsed.blocks)) {
        return parsed.blocks.length ? parsed : { blocks: [{ type: 'paragraph', data: { text: '' } }] }
      }
    } catch { /* 非 JSON 按纯文本处理 */ }
  }
  const lines = s.split(/\r?\n/)
  return {
    blocks: lines.map((text) => ({ type: 'paragraph', data: { text } })),
  }
}

function isEmptyOutput(output) {
  if (!output || !Array.isArray(output.blocks)) return true
  return output.blocks.every((b) => {
    const d = b.data || {}
    if (typeof d.text === 'string') return !d.text.replace(/<[^>]*>/g, '').trim()
    if (Array.isArray(d.items)) return d.items.every((i) => !String(i?.text || '').replace(/<[^>]*>/g, '').trim())
    return true
  })
}

/** 串行保存，避免 onChange 与表单提交时并发调用 editor.save()。 */
function saveNow() {
  if (!editor || !ready || disposed) return Promise.resolve(props.modelValue)
  saveChain = saveChain.then(() => editor.save()).catch(() => null)
  return saveChain.then((output) => {
    if (!output || disposed) return props.modelValue
    const json = isEmptyOutput(output) ? '' : JSON.stringify(output)
    if (json !== props.modelValue) emit('update:modelValue', json)
    return json
  })
}

function scheduleSave() {
  if (!ready || disposed) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(saveNow, 260)
}

onMounted(() => {
  editor = new EditorJS({
    holder: holderEl.value,
    placeholder: props.placeholder,
    data: parseData(props.modelValue),
    tools: {
      header: { class: Header, inlineToolbar: true, config: { placeholder: '标题' } },
      list: { class: List, inlineToolbar: true },
      checklist: { class: Checklist, inlineToolbar: true },
    },
    onChange: scheduleSave,
  })
  editor.isReady.then(() => { ready = true }).catch(() => {})
})

watch(() => props.modelValue, async (val) => {
  if (!editor || !ready || disposed) return
  let current = ''
  try {
    const output = await editor.save()
    current = isEmptyOutput(output) ? '' : JSON.stringify(output)
  } catch { return }
  if ((val || '') === current) return
  ready = false
  try {
    await editor.render(parseData(val))
  } finally {
    ready = true
  }
})

onBeforeUnmount(() => {
  disposed = true
  clearTimeout(saveTimer)
  if (editor) {
    try { editor.destroy() } catch { /* 忽略未就绪时的销毁异常 */ }
    editor = null
  }
})

defineExpose({ save: saveNow })
</script>

<style scoped>
.editor-js {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  overflow: hidden;
  transition: border-color 0.15s;
}
.editor-js:focus-within { border-color: #2563eb; }
.editor-holder { padding: 8px 12px; }
.editor-js :deep(.codex-editor__redactor) { padding-bottom: 12px !important; }
.editor-js :deep(.ce-block__content),
.editor-js :deep(.ce-toolbar__content) { max-width: none; }
.editor-js :deep(.cdx-block) { font-size: 14px; line-height: 1.6; }
.editor-js :deep(.cdx-placeholder) { color: #94a3b8; }
.editor-js :deep(.ce-header) { font-size: 16px; font-weight: 600; }
.editor-js :deep(.cdx-checklist__item-text) { font-size: 14px; }
.editor-js :deep(.ce-toolbar__plus),
.editor-js :deep(.ce-toolbar__settings-btn) { color: #64748b; }
.editor-js :deep(.cdx-internal-toolbar) { box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12); }
</style>
