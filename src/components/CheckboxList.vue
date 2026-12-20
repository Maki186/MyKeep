<template>
  <div ref="listEl" class="checkbox-list" :class="{ 'checkbox-list--dragging': drag }">
    <div
      v-for="(item, index) in ordered"
      :key="item.id"
      class="checkbox-item"
      :class="{
        'checkbox-item--child': item.parentId,
        'checkbox-item--dragged': drag?.from === index
      }"
      :style="rowStyle(index)"
      @pointerdown="onPointerDown(index, $event)"
      @pointerup="onPointerUp(index, $event)"
    >
      <span
        class="drag-handle"
        title="Přesunout"
        @pointerdown.stop.prevent="onDragStart(index, $event)"
        @pointermove="onDragMove"
        @pointerup="onDragEnd(true)"
        @pointercancel="onDragEnd(false)"
      >
        <AppIcon name="grip" :size="20" />
      </span>
      <input type="checkbox" v-model="item.done" @change="emitChange" />
      <input
        type="text"
        enterkeyhint="done"
        :ref="(el) => setInputRef(el, item.id)"
        v-model="item.text"
        :class="{ 'line-through': item.done }"
        @change="emitChange"
        @keyup.enter.prevent="onEnter(item)"
        @keydown.enter.prevent
      />
      <button class="delete-button" type="button" aria-label="Smazat položku" @click="removeItem(item)">
        <AppIcon name="close" :size="14" />
      </button>
    </div>
    <button class="add-item-btn" type="button" @click="addItem">
      <AppIcon name="plus" :size="16" />
      Přidat položku
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import AppIcon from './AppIcon.vue';
import type { ChecklistItem } from '../types';

const props = defineProps<{
  modelValue: ChecklistItem[] | undefined;
}>();

const emit = defineEmits<{
  'update:modelValue': [ChecklistItem[]];
}>();

const localItems = ref<ChecklistItem[]>(props.modelValue ? [...props.modelValue] : []);

watch(
  () => props.modelValue,
  (val) => {
    localItems.value = val ? [...val] : [];
  }
);

const ordered = computed(() =>
  [...localItems.value].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.order - b.order;
  })
);

const inputRefs = new Map<string, HTMLInputElement>();

function setInputRef(el: unknown, id: string) {
  if (el) inputRefs.set(id, el as HTMLInputElement);
  else inputRefs.delete(id);
}

function focusItem(id: string) {
  nextTick(() => inputRefs.get(id)?.focus());
}

function emitChange() {
  emit('update:modelValue', [...localItems.value]);
}

function commitOrder(items: ChecklistItem[]) {
  items.forEach((item, idx) => {
    item.order = idx;
  });
  localItems.value = items;
  emitChange();
}

function newItem(parentId: string | null): ChecklistItem {
  return { id: uuidv4(), text: '', done: false, order: 0, parentId };
}

function addItem() {
  const item = newItem(null);
  commitOrder([...ordered.value, item]);
  focusItem(item.id);
}

function onEnter(current: ChecklistItem) {
  const items = [...ordered.value];
  const item = newItem(current.parentId ?? null);
  items.splice(items.findIndex((i) => i.id === current.id) + 1, 0, item);
  commitOrder(items);
  focusItem(item.id);
}

function removeItem(item: ChecklistItem) {
  commitOrder(ordered.value.filter((i) => i.id !== item.id));
}

// Přesouvání přes pointer events, aby fungovalo myší i prstem (HTML5 drag na dotyku nefunguje).
// Pořadí v DOM se mění až po puštění, do té doby se řádky jen posouvají přes transform.
interface DragState {
  from: number;
  to: number;
  offset: number;
  shift: number;
}

const EDGE_SIZE = 72;
const EDGE_SPEED = 10;

const listEl = ref<HTMLElement | null>(null);
const drag = ref<DragState | null>(null);
let rows: { top: number; height: number }[] = [];
let scroller: HTMLElement | null = null;
let startY = 0;
let startScroll = 0;
let pointerY = 0;
let frame = 0;

function onDragStart(index: number, event: PointerEvent) {
  if (event.button !== 0 || drag.value || !listEl.value) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  rows = [...listEl.value.querySelectorAll<HTMLElement>('.checkbox-item')].map((el) => {
    const rect = el.getBoundingClientRect();
    return { top: rect.top, height: rect.height };
  });
  scroller = listEl.value.closest<HTMLElement>('.modal-backdrop');
  startY = pointerY = event.clientY;
  startScroll = scroller?.scrollTop ?? 0;
  const gap = rows.length > 1 ? rows[1].top - rows[0].top - rows[0].height : 0;
  drag.value = { from: index, to: index, offset: 0, shift: rows[index].height + gap };
  frame = requestAnimationFrame(autoScroll);
}

function onDragMove(event: PointerEvent) {
  if (!drag.value) return;
  pointerY = event.clientY;
  updateDrag();
}

function updateDrag() {
  const state = drag.value;
  if (!state) return;
  state.offset = pointerY - startY + (scroller?.scrollTop ?? 0) - startScroll;
  const top = rows[state.from].top + state.offset;
  const bottom = top + rows[state.from].height;
  const done = ordered.value[state.from].done;
  let to = state.from;
  rows.forEach((row, i) => {
    // Hotové položky jsou vždy dole, přesouvat jde jen v rámci stejné skupiny.
    if (ordered.value[i].done !== done) return;
    const center = row.top + row.height / 2;
    if (i > state.from && bottom > center) to++;
    if (i < state.from && top < center) to--;
  });
  state.to = to;
}

function autoScroll() {
  if (!drag.value) return;
  if (scroller) {
    const before = scroller.scrollTop;
    if (pointerY < EDGE_SIZE) scroller.scrollTop -= EDGE_SPEED;
    else if (pointerY > window.innerHeight - EDGE_SIZE) scroller.scrollTop += EDGE_SPEED;
    if (scroller.scrollTop !== before) updateDrag();
  }
  frame = requestAnimationFrame(autoScroll);
}

function onDragEnd(commit: boolean) {
  const state = drag.value;
  if (!state) return;
  cancelAnimationFrame(frame);
  drag.value = null;
  if (!commit || state.from === state.to) return;
  const items = [...ordered.value];
  const [moved] = items.splice(state.from, 1);
  items.splice(state.to, 0, moved);
  commitOrder(items);
}

function rowStyle(index: number) {
  const state = drag.value;
  if (!state) return undefined;
  let y = 0;
  if (index === state.from) y = state.offset;
  else if (index > state.from && index <= state.to) y = -state.shift;
  else if (index < state.from && index >= state.to) y = state.shift;
  return { transform: `translateY(${y}px)` };
}

onBeforeUnmount(() => cancelAnimationFrame(frame));

const swipeStartX = ref<number | null>(null);
const swipeIndex = ref<number | null>(null);

function onPointerDown(index: number, event: PointerEvent) {
  swipeStartX.value = event.clientX;
  swipeIndex.value = index;
}

function onPointerUp(index: number, event: PointerEvent) {
  if (swipeStartX.value === null || swipeIndex.value !== index) {
    swipeStartX.value = null;
    swipeIndex.value = null;
    return;
  }
  const dx = event.clientX - swipeStartX.value;
  swipeStartX.value = null;
  swipeIndex.value = null;

  if (dx > 40 && index > 0) {
    const items = ordered.value;
    const current = items[index];
    const parent = items[index - 1];
    if (parent) {
      current.parentId = parent.id;
      emitChange();
    }
  }
}
</script>
