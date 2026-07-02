<template>
  <div class="layout-shell">
    <div
      class="sidebar-backdrop"
      :class="{ 'sidebar-backdrop--visible': sidebarOpen }"
      @click="emit('close-sidebar')"
    />

    <aside
      :class="[
        'sidebar',
        {
          'sidebar--collapsed': isSidebarCollapsed && !sidebarOpen,
          'sidebar--open': sidebarOpen
        }
      ]"
    >
      <div class="sidebar-toggle">
        <span v-if="!isSidebarCollapsed" class="sidebar-toggle__label">Navigace</span>
        <button type="button" :aria-label="isSidebarCollapsed ? 'Rozbalit' : 'Sbalit'" @click="toggleSidebar">
          <AppIcon :name="isSidebarCollapsed ? 'chevron-right' : 'chevron-left'" :size="16" />
        </button>
      </div>

      <div class="sidebar-section-title">Pohled</div>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': viewMode === 'grid' }"
        type="button"
        @click="viewMode = 'grid'"
      >
        <span class="sidebar-item__icon"><AppIcon name="grid" :size="18" /></span>
        <span class="sidebar-item__label">Mřížka</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': viewMode === 'list' }"
        type="button"
        @click="viewMode = 'list'"
      >
        <span class="sidebar-item__icon"><AppIcon name="list" :size="18" /></span>
        <span class="sidebar-item__label">Seznam</span>
      </button>

      <div class="sidebar-section-title">Filtry</div>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'all' }"
        type="button"
        @click="setFilter('all')"
      >
        <span class="sidebar-item__icon"><AppIcon name="notes" :size="18" /></span>
        <span class="sidebar-item__label">Vše</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'pinned' }"
        type="button"
        @click="setFilter('pinned')"
      >
        <span class="sidebar-item__icon"><AppIcon name="pin" :size="18" /></span>
        <span class="sidebar-item__label">Připnuté</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'archive' }"
        type="button"
        @click="setFilter('archive')"
      >
        <span class="sidebar-item__icon"><AppIcon name="archive" :size="18" /></span>
        <span class="sidebar-item__label">Archiv</span>
      </button>
      <button
        class="sidebar-item"
        :class="{ 'sidebar-item--active': notesStore.filter === 'trash' }"
        type="button"
        @click="setFilter('trash')"
      >
        <span class="sidebar-item__icon"><AppIcon name="trash" :size="18" /></span>
        <span class="sidebar-item__label">Koš</span>
      </button>

      <div v-if="notesStore.labels.length" class="sidebar-section-title">Štítky</div>
      <button
        v-for="label in notesStore.labels"
        :key="label.id"
        class="sidebar-item"
        :class="{
          'sidebar-item--active':
            typeof notesStore.filter === 'object' && notesStore.filter.labelId === label.id
        }"
        type="button"
        @click="setFilter({ labelId: label.id })"
      >
        <span class="sidebar-item__icon"><AppIcon name="tag" :size="18" /></span>
        <span class="sidebar-item__label">{{ label.name }}</span>
      </button>
    </aside>

    <section class="main-content">
      <template v-if="hasSearchResults">
        <template v-if="pinnedNotes.length && notesStore.filter === 'all'">
          <h2 class="section-heading">
            <AppIcon name="pin" :size="14" />
            Připnuté
          </h2>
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
        </template>

        <h2
          v-if="pinnedNotes.length && notesStore.filter === 'all' && filteredNotes.length"
          class="section-heading"
        >
          Ostatní
        </h2>

        <div v-if="filteredNotes.length" :class="viewModeClass">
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

        <div v-else class="empty-state">
          <div class="empty-state__icon">
            <AppIcon name="search" :size="32" />
          </div>
          <h3 class="empty-state__title">Nic nenalezeno</h3>
          <p class="empty-state__text">Zkuste upravit vyhledávání nebo změnit filtr.</p>
        </div>
      </template>

      <div v-else-if="hasNotesInFilter" class="empty-state">
        <div class="empty-state__icon">
          <AppIcon name="search" :size="32" />
        </div>
        <h3 class="empty-state__title">Nic nenalezeno</h3>
        <p class="empty-state__text">Pro toto vyhledávání nejsou žádné výsledky.</p>
      </div>

      <div v-else class="empty-state">
        <div class="empty-state__icon">
          <AppIcon name="notes" :size="32" />
        </div>
        <h3 class="empty-state__title">{{ emptyTitle }}</h3>
        <p class="empty-state__text">{{ emptyText }}</p>
        <button v-if="notesStore.filter === 'all'" class="primary-button" type="button" @click="createNote">
          <AppIcon name="plus" :size="18" style="margin-right: 6px; vertical-align: -3px" />
          Vytvořit poznámku
        </button>
      </div>

      <button class="fab" type="button" aria-label="Nová poznámka" @click="createNote">
        <AppIcon name="plus" :size="24" />
      </button>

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
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '../components/AppIcon.vue';
import NoteCard from '../components/NoteCard.vue';
import NoteModal from '../components/NoteModal.vue';
import { useAuthStore } from '../stores/auth';
import { useNotesStore } from '../stores/notes';
import type { Note } from '../types';

const props = defineProps<{
  searchQuery: string;
  sidebarOpen?: boolean;
}>();

const emit = defineEmits<{
  'close-sidebar': [];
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
  notesStore.activeNotes
    .filter((n) => !n.isPinned || notesStore.filter !== 'all')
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

const hasSearchResults = computed(
  () => pinnedNotes.value.length > 0 || filteredNotes.value.length > 0
);

const hasNotesInFilter = computed(() => notesStore.activeNotes.length > 0);

const emptyTitle = computed(() => {
  if (notesStore.filter === 'archive') return 'Archiv je prázdný';
  if (notesStore.filter === 'trash') return 'Koš je prázdný';
  if (notesStore.filter === 'pinned') return 'Žádné připnuté poznámky';
  return 'Zatím žádné poznámky';
});

const emptyText = computed(() => {
  if (notesStore.filter === 'all') {
    return 'Klikněte na + a vytvořte svou první poznámku na nástěnce.';
  }
  return 'Poznámky se zde zobrazí, až nějaké přidáte.';
});

function toggleSidebar() {
  if (window.innerWidth <= 768) {
    emit('close-sidebar');
    return;
  }
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
}

function setFilter(filter: Parameters<typeof notesStore.setFilter>[0]) {
  notesStore.setFilter(filter);
  emit('close-sidebar');
}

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
