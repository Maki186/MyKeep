<template>
  <div class="modal-backdrop">
    <div class="modal" role="dialog" aria-modal="true" :style="{ backgroundColor: local.color }">
      <div class="modal__header">
        <button class="icon-button" type="button" aria-label="Zpět" title="Zpět" @click="goBack">
          <AppIcon name="arrow-left" :size="22" />
        </button>
      </div>

      <div class="modal__inner">
        <input
          v-model="local.title"
          class="note-edit-title"
          placeholder="Nadpis"
          @keyup.stop
        />

        <div class="segmented-control">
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

const initialSnapshot = JSON.stringify(local);

const colors = [
  '#ffffff',
  '#e8eaed',
  '#d7ccc8',
  '#e6c9a8',
  '#ffe0b2',
  '#fbbc04',
  '#fff475',
  '#fff9c4',
  '#e6ee9c',
  '#ccff90',
  '#b7e1cd',
  '#a7ffeb',
  '#cbf0f8',
  '#90caf9',
  '#aecbfa',
  '#c5cae9',
  '#d7aefb',
  '#e1bee7',
  '#fdcfe8',
  '#f8bbd0',
  '#ffab91',
  '#f28b82'
];

const attachedLabels = computed(() => props.allLabels.filter((l) => local.labels.includes(l.id)));
const newLabel = ref('');

function close() {
  emit('close');
}

// Šipka zpět změny neztrácí: pokud se poznámka upravila, uloží ji.
function goBack() {
  if (JSON.stringify(local) === initialSnapshot) {
    close();
  } else {
    save();
  }
}

function save() {
  emit('save', { ...local });
}

// Volá nástěnka při systémovém tlačítku zpět.
defineExpose({ goBack });

function togglePin() {
  emit('toggle-pin', local.id);
  local.isPinned = !local.isPinned;
}

function archive() {
  emit('archive', local.id);
  local.isArchived = true;
  local.isPinned = false;
}

function trash() {
  emit('trash', local.id);
  local.isDeleted = true;
  local.deletedAt = new Date().toISOString();
  local.isArchived = false;
  local.isPinned = false;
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
  local.labels = local.labels.filter((id) => id !== labelId);
}
</script>
