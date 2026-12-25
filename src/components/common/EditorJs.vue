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

/** @editorjs/list 2.x 自带 Checklist 入口，与独立的 @editorjs/checklist 重复；此处只保留无序/有序列表。 */
class ListTools extends List {
  static get toolbox() {
    return super.toolbox.filter((item) => item.title !== 'Checklist')
  }
}

const holderEl = ref(null)
let editor = null
let ready = false
let disposed = false
let saveTimer = null
let saveChain = Promise.resolve()
let popoverObserver = null
let lastSerialized = ''
let isRendering = false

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

function hasContent(node) {
  if (typeof node === 'string') return !!node.replace(/<[^>]*>/g, '').trim()
  if (!node || typeof node !== 'object') return false
  return hasContent(node.text) || hasContent(node.content) ||
    (Array.isArray(node.items) && node.items.some(hasContent))
}

function isEmptyOutput(output) {
  if (!output || !Array.isArray(output.blocks)) return true
  return output.blocks.every((b) => !hasContent(b.data))
}

/**
 * Editor.js 每次 save() 都会生成新的 time 时间戳，直接 JSON.stringify 会导致
 * 「编辑器输出 → v-model 回传 → 误判为外部变更 → editor.render() 重建 DOM」的死循环。
 * 只序列化 blocks，使内容比较稳定。
 */
function serialize(output) {
  if (!output || !Array.isArray(output.blocks) || isEmptyOutput(output)) return ''
  return JSON.stringify({ blocks: output.blocks })
}

/** 将外部传入的 v-model（Editor.js JSON 或旧版纯文本）规范化为可比较的值。 */
function normalize(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  if (s.startsWith('{')) {
    try {
      const parsed = JSON.parse(s)
      if (parsed && Array.isArray(parsed.blocks)) return serialize(parsed)
    } catch { /* 非 JSON 按纯文本处理 */ }
  }
  return s
}

/** 串行读取当前内容，保证 onChange 保存、表单提交、外部同步不会并发调用 editor.save()。 */
function readCurrent() {
  if (!editor || !ready || disposed) return Promise.resolve(lastSerialized)
  saveChain = saveChain.then(() => editor.save()).catch(() => null)
  return saveChain.then(serialize)
}

function saveNow() {
  if (!editor || !ready || disposed) return Promise.resolve(props.modelValue)
  return readCurrent().then((json) => {
    if (disposed) return props.modelValue
    if (normalize(props.modelValue) !== json) {
      lastSerialized = json
      emit('update:modelValue', json)
    } else {
      lastSerialized = json
    }
    return json
  })
}

function scheduleSave() {
  if (!ready || disposed || isRendering) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(saveNow, 260)
}

/** 找到最近的 fixed 包含块（contain: layout / transform 等会改变 fixed 的参考系）。 */
function fixedContainingBlock(el) {
  let p = el.parentElement
  while (p && p !== document.documentElement) {
    const s = getComputedStyle(p)
    if (
      s.transform !== 'none' ||
      s.filter !== 'none' ||
      s.perspective !== 'none' ||
      /layout|paint|strict|content/.test(s.contain) ||
      /transform|perspective|filter/.test(s.willChange || '')
    ) return p
    p = p.parentElement
  }
  return document.body
}

/**
 * Editor.js 的块菜单（加号/设置）默认用 absolute 定位，会被弹窗卡片的 overflow 裁切。
 * 打开时改为 fixed 定位，按触发按钮的视口坐标摆放，并在空间不足时自动向上/靠左翻转。
 */
function placePopover(pop) {
  if (!pop.classList.contains('ce-popover--opened') || pop.classList.contains('ce-popover--nested')) return
  const container = pop.querySelector('.ce-popover__container')
  const actions = pop.closest('.ce-toolbar__actions')
  const trigger = actions?.querySelector('.ce-toolbar__plus, .ce-toolbar__settings-btn') || actions
  if (!container || !trigger) return

  const tr = trigger.getBoundingClientRect()
  const width = container.offsetWidth || 200
  const height = parseFloat(pop.style.getPropertyValue('--popover-height')) || container.getBoundingClientRect().height || 270
  const margin = 8
  const gap = 8
  const vw = window.innerWidth
  const vh = window.innerHeight

  const spaceAbove = tr.top - gap - margin
  const spaceBelow = vh - margin - (tr.bottom + gap)
  let top
  if (spaceAbove >= height) top = tr.top - gap - height
  else if (spaceBelow >= height) top = tr.bottom + gap
  else top = spaceAbove >= spaceBelow ? margin : Math.max(margin, vh - margin - height)
  const left = Math.min(Math.max(margin, tr.left), Math.max(margin, vw - width - margin))
  const maxHeight = Math.min(height, Math.max(120, vh - top - margin))

  const cb = fixedContainingBlock(pop)
  const cbr = cb.getBoundingClientRect()
  pop.style.setProperty('--pop-fixed-left', `${Math.round(left - cbr.left)}px`)
  pop.style.setProperty('--pop-fixed-top', `${Math.round(top - cbr.top)}px`)
  pop.style.setProperty('--pop-fixed-max-h', `${Math.round(maxHeight)}px`)
  pop.classList.add('editor-popover-fixed')
}

function repositionOpenPopovers() {
  if (!holderEl.value) return
  holderEl.value.querySelectorAll('.ce-popover--opened').forEach((pop) => {
    pop.classList.remove('editor-popover-fixed')
    requestAnimationFrame(() => placePopover(pop))
  })
}

onMounted(() => {
  popoverObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.target.classList?.contains('ce-popover')) {
        requestAnimationFrame(() => placePopover(m.target))
      }
    }
  })
  popoverObserver.observe(holderEl.value, { subtree: true, attributes: true, attributeFilter: ['class'] })

  lastSerialized = normalize(props.modelValue)
  editor = new EditorJS({
    holder: holderEl.value,
    placeholder: props.placeholder,
    data: parseData(props.modelValue),
    tools: {
      header: { class: Header, inlineToolbar: true, config: { placeholder: '标题' } },
      list: { class: ListTools, inlineToolbar: true },
      checklist: { class: Checklist, inlineToolbar: true },
    },
    onChange: scheduleSave,
  })
  editor.isReady.then(() => { ready = true }).catch(() => {})
  window.addEventListener('resize', repositionOpenPopovers)
  window.addEventListener('scroll', repositionOpenPopovers, true)
})

watch(() => props.modelValue, async (val) => {
  if (!editor || !ready || disposed || isRendering) return
  const next = normalize(val)
  if (next === lastSerialized) return
  clearTimeout(saveTimer)
  const current = await readCurrent()
  if (disposed || next === current) {
    lastSerialized = next
    return
  }
  isRendering = true
  ready = false
  try {
    await editor.render(parseData(val))
    lastSerialized = next
  } catch { /* 渲染失败时保持当前编辑器内容 */ }
  finally {
    ready = true
    isRendering = false
  }
})

onBeforeUnmount(() => {
  disposed = true
  clearTimeout(saveTimer)
  popoverObserver?.disconnect()
  popoverObserver = null
  window.removeEventListener('resize', repositionOpenPopovers)
  window.removeEventListener('scroll', repositionOpenPopovers, true)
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
  overflow: visible;
  transition: border-color 0.15s;
}
.editor-js:focus-within { border-color: #2563eb; }
.editor-holder { padding: 8px 12px; border-radius: 7px; }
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
