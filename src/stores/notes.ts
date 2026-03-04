import { defineStore } from 'pinia';
import { v4 as uuidv4 } from 'uuid';
import type { ChecklistItem, Label, Note } from '../types';
import { supabase } from '../supabase';
import { useAuthStore } from './auth';

type FilterMode = 'all' | 'pinned' | 'archive' | 'trash' | { labelId: string };

interface NotesState {
  notes: Note[];
  labels: Label[];
  filter: FilterMode;
  loading: boolean;
}

export const useNotesStore = defineStore('notes', {
  state: (): NotesState => ({
    notes: [],
    labels: [],
    filter: 'all',
    loading: false
  }),
  getters: {
    activeNotes(state): Note[] {
      const now = Date.now();
      // auto purge trash older than 30 dní
      state.notes = state.notes.filter((n) => {
        if (!n.isDeleted || !n.deletedAt) return true;
        const ageDays = (now - new Date(n.deletedAt).getTime()) / (1000 * 60 * 60 * 24);
        return ageDays < 30;
      });

      let filtered = state.notes.filter((n) => !n.isDeleted);
      if (state.filter === 'pinned') {
        filtered = filtered.filter((n) => n.isPinned && !n.isArchived);
      } else if (state.filter === 'archive') {
        filtered = filtered.filter((n) => n.isArchived);
      } else if (typeof state.filter === 'object') {
        filtered = filtered.filter((n) => n.labels.includes(state.filter.labelId) && !n.isArchived);
      } else if (state.filter === 'trash') {
        filtered = state.notes.filter((n) => n.isDeleted);
      } else {
        filtered = filtered.filter((n) => !n.isArchived);
      }
      return filtered.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
    }
  },
  actions: {
    async init() {
      const auth = useAuthStore();
      if (!auth.userId || !supabase) return;
      this.loading = true;
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', auth.userId)
        .order('updated_at', { ascending: false });
      if (!error && data) {
        this.notes = data.map((row: any) => ({
          id: row.id,
          userId: row.user_id,
          title: row.title ?? '',
          bodyType: row.body_type ?? 'text',
          textBody: row.text_body ?? '',
          checklist: row.checklist ?? [],
          color: row.color ?? '#fff475',
          labels: row.labels ?? [],
          isPinned: row.is_pinned ?? false,
          isArchived: row.is_archived ?? false,
          isDeleted: row.is_deleted ?? false,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          deletedAt: row.deleted_at
        }));
      }
      this.loading = false;
    },
    setFilter(filter: FilterMode) {
      this.filter = filter;
    },
    upsertNote(partial: Partial<Note> & { id?: string }): Note {
      const auth = useAuthStore();
      if (!auth.userId) {
        throw new Error('Uživatel není přihlášen.');
      }
      if (!supabase) {
        throw new Error('Supabase není dostupný.');
      }
      const now = new Date().toISOString();
      let existing = this.notes.find((n) => n.id === partial.id);
      if (!existing) {
        existing = {
          id: partial.id ?? uuidv4(),
          userId: auth.userId,
          title: '',
          bodyType: 'text',
          textBody: '',
          checklist: [],
          color: '#fff475',
          labels: [],
          isPinned: false,
          isArchived: false,
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
          deletedAt: null
        };
        this.notes.push(existing);
      }
      Object.assign(existing, partial, { updatedAt: now });

      const row = {
        id: existing.id,
        user_id: existing.userId,
        // důležité: vždy posíláme title a text_body jako textové sloupce
        title: existing.title ?? '',
        body_type: existing.bodyType,
        text_body: existing.textBody ?? '',
        checklist: existing.checklist ?? [],
        color: existing.color,
        labels: existing.labels,
        is_pinned: existing.isPinned,
        is_archived: existing.isArchived,
        is_deleted: existing.isDeleted,
        created_at: existing.createdAt,
        updated_at: existing.updatedAt,
        deleted_at: existing.deletedAt
      };

      void supabase
        .from('notes')
        .upsert(row)
        .then(({ error }) => {
          if (error) {
            // eslint-disable-next-line no-console
            console.error('Supabase upsert error', error);
          }
        });

      return existing;
    },
    archiveNote(id: string) {
      const n = this.notes.find((x) => x.id === id);
      if (!n) return;
      n.isArchived = true;
      n.isPinned = false;
      n.updatedAt = new Date().toISOString();
      void this.upsertNote(n);
    },
    togglePin(id: string) {
      const n = this.notes.find((x) => x.id === id);
      if (!n) return;
      n.isPinned = !n.isPinned;
      n.updatedAt = new Date().toISOString();
      void this.upsertNote(n);
    },
    moveToTrash(id: string) {
      const n = this.notes.find((x) => x.id === id);
      if (!n) return;
      n.isDeleted = true;
      n.deletedAt = new Date().toISOString();
      n.isArchived = false;
      n.isPinned = false;
      n.updatedAt = n.deletedAt;
      void this.upsertNote(n);
    },
    restoreFromTrash(id: string) {
      const n = this.notes.find((x) => x.id === id);
      if (!n) return;
      n.isDeleted = false;
      n.deletedAt = null;
      n.updatedAt = new Date().toISOString();
      void this.upsertNote(n);
    },
    upsertLabel(name: string): Label {
      const auth = useAuthStore();
      if (!auth.userId) {
        throw new Error('Uživatel není přihlášen.');
      }
      const existing = this.labels.find(
        (l) => l.name.toLowerCase() === name.toLowerCase() && l.userId === auth.userId
      );
      if (existing) return existing;
      const label: Label = { id: uuidv4(), userId: auth.userId, name };
      this.labels.push(label);
      return label;
    },
    attachLabelToNote(noteId: string, labelId: string) {
      const note = this.notes.find((n) => n.id === noteId);
      if (!note) return;
      if (!note.labels.includes(labelId)) {
        note.labels.push(labelId);
        note.updatedAt = new Date().toISOString();
        void this.upsertNote(note);
      }
    },
    detachLabelFromNote(noteId: string, labelId: string) {
      const note = this.notes.find((n) => n.id === noteId);
      if (!note) return;
      note.labels = note.labels.filter((id) => id !== labelId);
      note.updatedAt = new Date().toISOString();
      void this.upsertNote(note);
    },
    reorderChecklist(noteId: string, items: ChecklistItem[]) {
      const note = this.notes.find((n) => n.id === noteId);
      if (!note) return;
      note.checklist = items;
      note.updatedAt = new Date().toISOString();
      void this.upsertNote(note);
    }
  }
});

