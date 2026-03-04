<template>
  <div class="modal-backdrop" @click.self="close">
    <div class="modal" :style="{ backgroundColor: local.color }">
      <input
        v-model="local.title"
        class="note-edit-title"
        placeholder="Nadpis"
        @keyup.stop
      />

      <div style="margin-bottom: 8px">
        <button
          class="pill-button"
          type="button"
          :class="{ 'badge': local.bodyType === 'text' }"
          @click="setBodyType('text')"
        >
          Text
        </button>
        <button
          class="pill-button"
          type="button"
          :class="{ 'badge': local.bodyType === 'checklist' }"
          @click="setBodyType('checklist')"
        >
          Seznam
        </button>
      </div>

      <textarea
        v-if="local.bodyType === 'text'"
        v-model="local.textBody"
        class="note-edit-body"
        placeholder="Napište poznámku..."
      />
      <CheckboxList v-else v-model="local.checklist" />

      <div class="note-edit-footer">
        <div class="pill-row">
          <div
            v-for="c in colors"
            :key="c"
            class="color-swatch"
            :style="{ backgroundColor: c, borderColor: c === local.color ? '#000' : 'rgba(0,0,0,0.25)' }"
            @click="local.color = c"
          />
        </div>

        <div class="pill-row">
          <div class="note-actions">
            <button class="pill-button" type="button" @click="togglePin">
              {{ local.isPinned ? 'Odepnout' : 'Připnout' }}
            </button>
            <button class="pill-button" type="button" @click="archive">
              Archivovat
            </button>
            <button class="pill-button" type="button" @click="trash">
              Do koše
            </button>
          </div>
        </div>
      </div>

      <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center">
        <div>
          <span v-for="label in attachedLabels" :key="label.id" class="chip">
            {{ label.name }}
            <button class="icon-small" type="button" @click.stop="detachLabel(label.id)">×</button>
          </span>
        </div>
        <div style="display: flex; gap: 4px; align-items: center">
          <input
            v-model="newLabel"
            type="text"
            placeholder="Nový štítek"
            style="padding: 4px 6px; border-radius: 6px; border: 1px solid var(--border-subtle)"
            @keyup.enter="addLabel"
          />
          <button class="pill-button" type="button" @click="addLabel">Přidat</button>
        </div>
      </div>

      <div style="margin-top: 14px; display: flex; justify-content: flex-end; gap: 8px">
        <button class="text-button" type="button" @click="close">Zavřít</button>
        <button class="primary-button" type="button" style="width: auto" @click="save">
          Uložit
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { v4 as uuidv4 } from 'uuid';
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

const colors = ['#fff475', '#fbbc04', '#a7ffeb', '#ccff90', '#cbf0f8', '#aecbfa', '#fdcfe8'];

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
        {
          id: uuidv4(),
          text: '',
          done: false,
          order: 0,
          parentId: null
        }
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

