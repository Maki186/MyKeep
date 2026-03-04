<template>
  <article
    class="note-card"
    :style="{ backgroundColor: note.color }"
    @click="() => emit('open', note)"
  >
    <div v-if="note.title" class="note-title">
      {{ note.title }}
    </div>
    <div class="note-body-preview">
      <template v-if="note.bodyType === 'text'">
        {{ (note.textBody || '').slice(0, 200) }}
      </template>
      <template v-else>
        <ul style="padding-left: 1rem; margin: 0">
          <li v-for="item in previewChecklist" :key="item.id">
            <span :style="{ textDecoration: item.done ? 'line-through' : 'none', opacity: item.done ? 0.6 : 1 }">
              {{ item.text }}
            </span>
          </li>
        </ul>
      </template>
    </div>
    <div class="note-labels" v-if="note.labels.length">
      <span v-for="label in labels" :key="label.id" class="chip">{{ label.name }}</span>
    </div>
    <div class="note-footer">
      <span class="badge" v-if="note.isPinned">Připnuto</span>
      <span class="badge" v-else-if="note.isArchived">Archiv</span>
      <span />
      <div>
        <button
          class="icon-small"
          type="button"
          @click.stop="emit('toggle-pin', note.id)"
          :title="note.isPinned ? 'Odepnout' : 'Připnout'"
        >
          📌
        </button>
        <button
          class="icon-small"
          type="button"
          @click.stop="emit('archive', note.id)"
          title="Archivovat"
        >
          🗄
        </button>
        <button
          class="icon-small"
          type="button"
          @click.stop="emit('trash', note.id)"
          title="Do koše"
        >
          🗑
        </button>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Note, Label } from '../types';

const props = defineProps<{
  note: Note;
  allLabels: Label[];
}>();

const emit = defineEmits<{
  open: [Note];
  'toggle-pin': [string];
  archive: [string];
  trash: [string];
}>();

const labels = computed(() => props.allLabels.filter((l) => props.note.labels.includes(l.id)));

const previewChecklist = computed(() => (props.note.checklist ?? []).slice(0, 5));
</script>

