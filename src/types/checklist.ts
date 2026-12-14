export type SheetKey = 'open' | 'close';

export type ViewMode = 'open' | 'close' | 'split';

export interface Task {
  id: string;
  sector: string;
  text: string;
  note: string;
  completed: boolean;
}

export interface ChecklistModel {
  id: string;
  modelName: string;
  date: string; // ISO "YYYY-MM-DD" or ""
  responsible: string;
  openObservations: string;
  closeObservations: string;
  openTasks: Task[];
  closeTasks: Task[];
  updatedAt?: unknown;
}

export interface UserProfile {
  name: string;
  email: string;
  activeModelId: string;
  viewMode: ViewMode;
  sectors: string[];
  createdAt?: unknown;
}

export interface SharedTemplate {
  id: string;
  authorId: string;
  authorName: string;
  modelName: string;
  sectors: string[];
  openTasks: Task[];
  closeTasks: Task[];
  createdAt?: unknown;
}

export interface DeletedTaskUndo {
  modelId: string;
  sheet: SheetKey;
  task: Task;
  index: number;
}

export interface ClientAccountSummary {
  uid: string;
  name: string;
  email: string;
}
