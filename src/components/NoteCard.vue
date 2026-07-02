<template>
  <article
    class="note-card"
    :style="{ backgroundColor: note.color }"
    @click="() => emit('open', note)"
  >
    <div v-if="note.isPinned" class="note-card__pin" aria-label="Připnuto">
      <AppIcon name="pin" :size="14" />
    </div>

    <div v-if="note.title" class="note-title">{{ note.title }}</div>

    <div class="note-body-preview">
      <template v-if="note.bodyType === 'text'">
        {{ previewText }}
      </template>
      <ul v-else class="note-checklist-preview">
        <li v-for="item in previewChecklist" :key="item.id">
          <span
            class="note-checklist-preview__box"
            :class="{ 'note-checklist-preview__box--done': item.done }"
          />
          <span :class="{ 'note-checklist-preview__text--done': item.done }">
            {{ item.text }}
          </span>
        </li>
      </ul>
    </div>

    <div v-if="note.labels.length" class="note-labels">
      <span v-for="label in labels" :key="label.id" class="chip">{{ label.name }}</span>
    </div>

    <div class="note-card__actions" @click.stop>
      <button
        class="note-card__action"
        :class="{ 'note-card__action--active': note.isPinned }"
        type="button"
        :title="note.isPinned ? 'Odepnout' : 'Připnout'"
        @click="emit('toggle-pin', note.id)"
      >
        <AppIcon name="pin" :size="16" />
      </button>
      <button
        class="note-card__action"
        type="button"
        title="Archivovat"
        @click="emit('archive', note.id)"
      >
        <AppIcon name="archive" :size="16" />
      </button>
      <button
        class="note-card__action"
        type="button"
        title="Do koše"
        @click="emit('trash', note.id)"
      >
        <AppIcon name="trash" :size="16" />
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import type { Label, Note } from '../types';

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
const previewText = computed(() => (props.note.textBody || '').slice(0, 200));
const previewChecklist = computed(() => (props.note.checklist ?? []).slice(0, 5));
</script>
