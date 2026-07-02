<template>
  <div class="checkbox-list">
    <div
      v-for="(item, index) in ordered"
      :key="item.id"
      class="checkbox-item"
      :class="{ 'checkbox-item--child': item.parentId }"
      draggable="true"
      @dragstart="onDragStart(index)"
      @dragover.prevent
      @drop="onDrop(index)"
      @pointerdown="onPointerDown(index, $event)"
      @pointerup="onPointerUp(index, $event)"
    >
      <span class="drag-handle"><AppIcon name="grip" :size="16" /></span>
      <input type="checkbox" v-model="localItems[index].done" @change="emitChange" />
      <input
        type="text"
        enterkeyhint="done"
        :ref="(el) => setInputRef(el, index)"
        v-model="localItems[index].text"
        :class="{ 'line-through': localItems[index].done }"
        @change="emitChange"
        @keyup.enter.prevent="onEnter(index)"
        @keydown.enter.prevent
      />
      <button class="delete-button" type="button" aria-label="Smazat položku" @click="removeItem(index)">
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
import { computed, nextTick, ref, watch } from 'vue';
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

const inputRefs = ref<(HTMLInputElement | null)[]>([]);

function setInputRef(el: unknown, index: number) {
  inputRefs.value[index] = el as HTMLInputElement | null;
}

function emitChange() {
  emit('update:modelValue', [...localItems.value]);
}

function addItem() {
  const nextOrder = (localItems.value.at(-1)?.order ?? 0) + 1;
  localItems.value.push({
    id: uuidv4(),
    text: '',
    done: false,
    order: nextOrder,
    parentId: null
  });
  emitChange();
  nextTick(() => {
    inputRefs.value[localItems.value.length - 1]?.focus();
  });
}

function onEnter(index: number) {
  const items = [...localItems.value];
  const current = items[index];
  const newItem: ChecklistItem = {
    id: uuidv4(),
    text: '',
    done: false,
    order: current.order + 0.5,
    parentId: current.parentId ?? null
  };
  items.splice(index + 1, 0, newItem);
  items
    .sort((a, b) => a.order - b.order)
    .forEach((item, idx) => {
      item.order = idx;
    });
  localItems.value = items;
  emitChange();
  nextTick(() => {
    inputRefs.value[index + 1]?.focus();
  });
}

function removeItem(index: number) {
  localItems.value.splice(index, 1);
  localItems.value.forEach((item, idx) => {
    item.order = idx;
  });
  emitChange();
}

const dragIndex = ref<number | null>(null);

function onDragStart(index: number) {
  dragIndex.value = index;
}

function onDrop(targetIndex: number) {
  if (dragIndex.value === null || dragIndex.value === targetIndex) return;
  const items = [...localItems.value];
  const [moved] = items.splice(dragIndex.value, 1);
  items.splice(targetIndex, 0, moved);
  items.forEach((item, idx) => {
    item.order = idx;
  });
  localItems.value = items;
  dragIndex.value = null;
  emitChange();
}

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
    const items = [...localItems.value];
    const current = items[index];
    const parent = items[index - 1];
    if (parent) {
      current.parentId = parent.id;
      emitChange();
    }
  }
}
</script>
