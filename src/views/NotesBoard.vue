<template>
  <div class="layout-shell">
    <aside :class="['sidebar', { 'sidebar--collapsed': isSidebarCollapsed }]">
      <div class="sidebar-toggle">
        <span v-if="!isSidebarCollapsed" class="sidebar-section-title" style="margin: 0">Menu</span>
        <button type="button" @click="isSidebarCollapsed = !isSidebarCollapsed">
          {{ isSidebarCollapsed ? '›' : '‹' }}
        </button>
      </div>

      <div class="sidebar-section-title">Pohled</div>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': viewMode === 'grid' }"
        type="button"
        @click="viewMode = 'grid'"
      >
        🧱 <span class="label">Mřížka</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': viewMode === 'list' }"
        type="button"
        @click="viewMode = 'list'"
      >
        📋 <span class="label">Seznam</span>
      </button>

      <div class="sidebar-section-title">Filtry</div>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'all' }"
        type="button"
        @click="notesStore.setFilter('all')"
      >
        🏠 <span class="label">Vše</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'pinned' }"
        type="button"
        @click="notesStore.setFilter('pinned')"
      >
        📌 <span class="label">Připnuté</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'archive' }"
        type="button"
        @click="notesStore.setFilter('archive')"
      >
        🗄 <span class="label">Archiv</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'trash' }"
        type="button"
        @click="notesStore.setFilter('trash')"
      >
        🗑 <span class="label">Koš</span>
      </button>

      <div class="sidebar-section-title">Štítky</div>
      <button
        v-for="label in notesStore.labels"
        :key="label.id"
        class="sidebar-item"
        :class="{
          'sidebar-item--active':
            typeof notesStore.filter === 'object' && notesStore.filter.labelId === label.id
        }"
        type="button"
        @click="notesStore.setFilter({ labelId: label.id })"
      >
        🏷 <span class="label">{{ label.name }}</span>
      </button>
    </aside>

    <section class="main-content">
      <div v-if="pinnedNotes.length && notesStore.filter === 'all'" style="margin-bottom: 24px">
        <h3 style="margin: 0 0 8px; font-size: 0.9rem; opacity: 0.7">Připnuté</h3>
        <div :class="viewModeClass">
          <NoteCard
            v-for="note in pinnedNotes"
            :key="note.id"
            :note="note"
            :all-labels="notesStore.labels"
            @open="openNote"
            @toggle-pin="notesStore.togglePin"
            @archive="notesStore.archiveNote"
            @trash="notesStore.moveToTrash"
          />
        </div>
      </div>

      <h3 v-if="pinnedNotes.length && notesStore.filter === 'all'" style="margin: 0 0 8px; font-size: 0.9rem; opacity: 0.7">
        Ostatní
      </h3>

      <div :class="viewModeClass">
        <NoteCard
          v-for="note in filteredNotes"
          :key="note.id"
          :note="note"
          :all-labels="notesStore.labels"
          @open="openNote"
          @toggle-pin="notesStore.togglePin"
          @archive="notesStore.archiveNote"
          @trash="notesStore.moveToTrash"
        />
      </div>

      <button class="fab" type="button" @click="createNote">+</button>

      <NoteModal
        v-if="activeNote"
        :note="activeNote"
        :all-labels="notesStore.labels"
        @close="activeNote = null"
        @save="saveNote"
        @toggle-pin="notesStore.togglePin"
        @archive="notesStore.archiveNote"
        @trash="notesStore.moveToTrash"
        @attach-label="attachLabel"
        @detach-label="detachLabel"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import NoteCard from '../components/NoteCard.vue';
import NoteModal from '../components/NoteModal.vue';
import { useAuthStore } from '../stores/auth';
import { useNotesStore } from '../stores/notes';
import type { Note } from '../types';

const props = defineProps<{
  searchQuery: string;
}>();

const router = useRouter();
const authStore = useAuthStore();
const notesStore = useNotesStore();

const viewMode = ref<'grid' | 'list'>('grid');
const isSidebarCollapsed = ref(false);
const activeNote = ref<Note | null>(null);

onMounted(async () => {
  await authStore.init();
  if (!authStore.isAuthenticated) {
    router.replace('/auth');
    return;
  }
  await notesStore.init();
});

const viewModeClass = computed(() => (viewMode.value === 'grid' ? 'notes-grid' : 'notes-list'));

const searchLower = computed(() => props.searchQuery.toLowerCase());

const filteredNotes = computed(() =>
  notesStore
    .activeNotes.filter((n) => !n.isPinned || notesStore.filter !== 'all')
    .filter((n) => {
      if (!searchLower.value) return true;
      const inTitle = n.title.toLowerCase().includes(searchLower.value);
      const inText = (n.textBody ?? '').toLowerCase().includes(searchLower.value);
      const inChecklist = (n.checklist ?? []).some((i) =>
        i.text.toLowerCase().includes(searchLower.value)
      );
      return inTitle || inText || inChecklist;
    })
);

const pinnedNotes = computed(() =>
  notesStore.activeNotes.filter((n) => n.isPinned && !n.isArchived && !n.isDeleted)
);

watch(
  () => props.searchQuery,
  () => {
    // reactive only
  }
);

function openNote(note: Note) {
  activeNote.value = note;
}

function createNote() {
  const note = notesStore.upsertNote({
    title: '',
    textBody: '',
    bodyType: 'text'
  });
  activeNote.value = note;
}

function saveNote(note: Note) {
  notesStore.upsertNote(note);
  activeNote.value = null;
}

function attachLabel(noteId: string, name: string) {
  const label = notesStore.upsertLabel(name);
  notesStore.attachLabelToNote(noteId, label.id);
}

function detachLabel(noteId: string, labelId: string) {
  notesStore.detachLabelFromNote(noteId, labelId);
}
</script>

