export type NoteBodyType = 'text' | 'checklist';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  order: number;
  parentId?: string | null;
}

export interface Note {
  id: string;
  userId: string;
  title: string;
  bodyType: NoteBodyType;
  textBody?: string;
  checklist?: ChecklistItem[];
  color: string;
  labels: string[];
  isPinned: boolean;
  isArchived: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface Label {
  id: string;
  userId: string;
  name: string;
}

