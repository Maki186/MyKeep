<template>
  <div class="modal-backdrop" @click.self="close">
    <div class="modal" :style="{ backgroundColor: local.color }">
      <div class="modal__inner">
        <input
          v-model="local.title"
          class="note-edit-title"
          placeholder="Nadpis"
          @keyup.stop
        />

        <div class="segmented-control" style="margin-bottom: 16px">
          <button
            class="segmented-control__btn"
            :class="{ 'segmented-control__btn--active': local.bodyType === 'text' }"
            type="button"
            @click="setBodyType('text')"
          >
            Text
          </button>
          <button
            class="segmented-control__btn"
            :class="{ 'segmented-control__btn--active': local.bodyType === 'checklist' }"
            type="button"
            @click="setBodyType('checklist')"
          >
            Seznam
          </button>
        </div>

        <textarea
          v-if="local.bodyType === 'text'"
          v-model="local.textBody"
          class="note-edit-body"
          placeholder="Napište poznámku…"
        />
        <CheckboxList v-else v-model="local.checklist" />
      </div>

      <div class="modal__labels">
        <span v-for="label in attachedLabels" :key="label.id" class="chip chip--removable">
          {{ label.name }}
          <button class="chip__remove" type="button" @click.stop="detachLabel(label.id)">
            <AppIcon name="close" :size="12" />
          </button>
        </span>
        <input
          v-model="newLabel"
          class="modal__label-input"
          type="text"
          placeholder="Přidat štítek…"
          @keyup.enter="addLabel"
        />
        <button class="text-button" type="button" @click="addLabel">Přidat</button>
      </div>

      <div class="modal__toolbar">
        <div class="color-picker">
          <button
            v-for="c in colors"
            :key="c"
            type="button"
            class="color-swatch"
            :class="{ 'color-swatch--active': c === local.color }"
            :style="{ backgroundColor: c }"
            :aria-label="`Barva ${c}`"
            @click="local.color = c"
          />
        </div>

        <div class="modal__toolbar-group">
          <button
            class="toolbar-btn"
            :class="{ 'toolbar-btn--active': local.isPinned }"
            type="button"
            @click="togglePin"
          >
            <AppIcon name="pin" :size="16" />
            {{ local.isPinned ? 'Odepnout' : 'Připnout' }}
          </button>
          <button class="toolbar-btn" type="button" @click="archive">
            <AppIcon name="archive" :size="16" />
            Archiv
          </button>
          <button class="toolbar-btn toolbar-btn--danger" type="button" @click="trash">
            <AppIcon name="trash" :size="16" />
            Koš
          </button>
        </div>
      </div>

      <div class="modal__footer">
        <button class="secondary-button" type="button" @click="close">Zavřít</button>
        <button class="primary-button" type="button" @click="save">Uložit</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import AppIcon from './AppIcon.vue';
import CheckboxList from './CheckboxList.vue';
import type { Label, Note } from '../types';

const props = defineProps<{
  note: Note;
  allLabels: Label[];
}>();

const emit = defineEmits<{
  save: [Note];
  close: [];
  'toggle-pin': [string];
  archive: [string];
  trash: [string];
  'attach-label': [noteId: string, labelName: string];
  'detach-label': [noteId: string, labelId: string];
}>();

const local = reactive<Note>({ ...props.note });

watch(
  () => props.note,
  (n) => {
    Object.assign(local, n);
  }
);

const colors = ['#fff475', '#fbbc04', '#a7ffeb', '#ccff90', '#cbf0f8', '#aecbfa', '#fdcfe8', '#ffffff'];

const attachedLabels = computed(() => props.allLabels.filter((l) => local.labels.includes(l.id)));
const newLabel = ref('');

function close() {
  emit('close');
}

function save() {
  emit('save', { ...local });
}

function togglePin() {
  emit('toggle-pin', local.id);
  local.isPinned = !local.isPinned;
}

function archive() {
  emit('archive', local.id);
}

function trash() {
  emit('trash', local.id);
}

function setBodyType(type: 'text' | 'checklist') {
  if (type === local.bodyType) return;

  if (type === 'checklist' && local.bodyType === 'text') {
    const lines = (local.textBody ?? '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length) {
      local.checklist = lines.map((text, idx) => ({
        id: uuidv4(),
        text,
        done: false,
        order: idx,
        parentId: null
      }));
    } else if (!local.checklist || !local.checklist.length) {
      local.checklist = [
        { id: uuidv4(), text: '', done: false, order: 0, parentId: null }
      ];
    }
  }

  if (type === 'text' && local.bodyType === 'checklist') {
    local.textBody = (local.checklist ?? []).map((i) => i.text).join('\n');
  }

  local.bodyType = type;
}

function addLabel() {
  if (!newLabel.value.trim()) return;
  emit('attach-label', local.id, newLabel.value.trim());
  newLabel.value = '';
}

function detachLabel(labelId: string) {
  emit('detach-label', local.id, labelId);
}
</script>
