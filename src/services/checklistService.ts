import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
  type Unsubscribe,
  type WriteBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import { createDefaultModels, DEFAULT_SECTORS, generateId } from '../data/defaultSeed';
import type {
  ChecklistModel,
  ClientAccountSummary,
  SharedTemplate,
  Task,
  UserProfile,
  ViewMode,
} from '../types/checklist';

export const CONSULTANT_EMAIL = 'fabioeufrazio20@gmail.com';

export function isConsultantEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === CONSULTANT_EMAIL;
}

function requireDb() {
  if (!db) {
    throw new Error(
      'Firebase não configurado. Preencha as variáveis VITE_FIREBASE_* no arquivo .env.'
    );
  }
  return db;
}

/**
 * Ensures first-time users get their user profile, default sectors,
 * and the 2 initial consulting checklist models seeded in Firestore.
 */
export async function ensureUserInitialized(user: User): Promise<void> {
  const firestore = requireDb();
  const userRef = doc(firestore, 'users', user.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return;
  }

  const batch = writeBatch(firestore);
  const defaultModels = createDefaultModels();
  const modelsCol = collection(firestore, 'users', user.uid, 'models');

  let firstModelId = '';

  defaultModels.forEach((seedModel, index) => {
    const modelRef = doc(modelsCol);
    if (index === 0) {
      firstModelId = modelRef.id;
    }
    batch.set(modelRef, {
      ...seedModel,
      updatedAt: serverTimestamp(),
    });
  });

  batch.set(userRef, {
    name: user.displayName || user.email?.split('@')[0] || 'Usuário',
    email: user.email || '',
    activeModelId: firstModelId,
    viewMode: 'open' as ViewMode,
    sectors: [...DEFAULT_SECTORS],
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}

export function subscribeUserProfile(
  userId: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const userRef = doc(firestore, 'users', userId);
  return onSnapshot(
    userRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        name: data.name || '',
        email: data.email || '',
        activeModelId: data.activeModelId || '',
        viewMode: (data.viewMode as ViewMode) || 'open',
        sectors: Array.isArray(data.sectors) && data.sectors.length > 0
          ? data.sectors
          : [...DEFAULT_SECTORS],
        createdAt: data.createdAt,
      });
    },
    (error) => onError(error)
  );
}

export function subscribeUserModels(
  userId: string,
  onData: (models: ChecklistModel[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const modelsQuery = query(
    collection(firestore, 'users', userId, 'models'),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    modelsQuery,
    (snap) => {
      const models: ChecklistModel[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          modelName: d.modelName || 'Modelo sem título',
          date: typeof d.date === 'string' ? d.date : '',
          responsible: typeof d.responsible === 'string' ? d.responsible : '',
          openObservations: typeof d.openObservations === 'string' ? d.openObservations : '',
          closeObservations: typeof d.closeObservations === 'string' ? d.closeObservations : '',
          openTasks: Array.isArray(d.openTasks) ? d.openTasks : [],
          closeTasks: Array.isArray(d.closeTasks) ? d.closeTasks : [],
          updatedAt: d.updatedAt,
        };
      });
      onData(models);
    },
    (error) => onError(error)
  );
}

export async function updateUserPreferences(
  userId: string,
  updates: Partial<Pick<UserProfile, 'activeModelId' | 'viewMode' | 'sectors' | 'name'>>
): Promise<void> {
  const firestore = requireDb();
  const userRef = doc(firestore, 'users', userId);
  await updateDoc(userRef, updates);
}

export async function updateModel(
  userId: string,
  modelId: string,
  updates: Partial<Omit<ChecklistModel, 'id' | 'updatedAt'>>
): Promise<void> {
  const firestore = requireDb();
  const modelRef = doc(firestore, 'users', userId, 'models', modelId);
  await updateDoc(modelRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function createBlankModel(userId: string, modelName: string): Promise<string> {
  const firestore = requireDb();
  const modelRef = doc(collection(firestore, 'users', userId, 'models'));
  const batch = writeBatch(firestore);

  batch.set(modelRef, {
    modelName: modelName.trim() || 'Novo Modelo de Bar',
    date: '',
    responsible: '',
    openObservations: '',
    closeObservations: '',
    openTasks: [],
    closeTasks: [],
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(firestore, 'users', userId), {
    activeModelId: modelRef.id,
  });

  await batch.commit();
  return modelRef.id;
}

export async function duplicateModel(
  userId: string,
  source: ChecklistModel,
  newName: string
): Promise<string> {
  const firestore = requireDb();
  const modelRef = doc(collection(firestore, 'users', userId, 'models'));
  const batch = writeBatch(firestore);

  const cloneTasks = (tasks: Task[]): Task[] =>
    tasks.map((t) => ({
      ...t,
      id: generateId('task'),
      completed: false,
    }));

  batch.set(modelRef, {
    modelName: newName.trim() || `${source.modelName} (Cópia)`,
    date: source.date,
    responsible: source.responsible,
    openObservations: source.openObservations,
    closeObservations: source.closeObservations,
    openTasks: cloneTasks(source.openTasks),
    closeTasks: cloneTasks(source.closeTasks),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(firestore, 'users', userId), {
    activeModelId: modelRef.id,
  });

  await batch.commit();
  return modelRef.id;
}

export async function deleteModel(
  userId: string,
  modelId: string,
  fallbackModelId: string
): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, 'users', userId, 'models', modelId));
  batch.update(doc(firestore, 'users', userId), {
    activeModelId: fallbackModelId,
  });
  await batch.commit();
}

export async function clearModelChecks(userId: string, model: ChecklistModel): Promise<void> {
  const openTasks = model.openTasks.map((t) => ({ ...t, completed: false }));
  const closeTasks = model.closeTasks.map((t) => ({ ...t, completed: false }));
  await updateModel(userId, model.id, { openTasks, closeTasks });
}

export async function restoreDefaultTemplatesAndSectors(userId: string): Promise<string> {
  const firestore = requireDb();
  const modelsCol = collection(firestore, 'users', userId, 'models');
  const existingSnap = await getDocs(modelsCol);

  const batch = writeBatch(firestore);

  existingSnap.docs.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });

  const defaults = createDefaultModels();
  let firstModelId = '';

  defaults.forEach((seedModel, index) => {
    const ref = doc(modelsCol);
    if (index === 0) {
      firstModelId = ref.id;
    }
    batch.set(ref, {
      ...seedModel,
      updatedAt: serverTimestamp(),
    });
  });

  batch.update(doc(firestore, 'users', userId), {
    sectors: [...DEFAULT_SECTORS],
    activeModelId: firstModelId,
  });

  await batch.commit();
  return firstModelId;
}

function replaceSectorInModelsBatch(
  firestore: Firestore,
  batch: WriteBatch,
  userId: string,
  models: ChecklistModel[],
  fromSector: string,
  toSector: string
): void {
  models.forEach((model) => {
    let changed = false;
    const openTasks = model.openTasks.map((task) => {
      if (task.sector === fromSector) {
        changed = true;
        return { ...task, sector: toSector };
      }
      return task;
    });
    const closeTasks = model.closeTasks.map((task) => {
      if (task.sector === fromSector) {
        changed = true;
        return { ...task, sector: toSector };
      }
      return task;
    });

    if (changed) {
      batch.update(doc(firestore, 'users', userId, 'models', model.id), {
        openTasks,
        closeTasks,
        updatedAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Renames a sector in the user's profile and updates every task across all user models.
 */
export async function renameSectorAcrossModels(
  userId: string,
  sectors: string[],
  oldName: string,
  newName: string,
  models: ChecklistModel[]
): Promise<void> {
  const trimmed = newName.trim();
  if (!trimmed || trimmed === oldName) return;

  const firestore = requireDb();
  const batch = writeBatch(firestore);

  const nextSectors = sectors.map((s) => (s === oldName ? trimmed : s));
  batch.update(doc(firestore, 'users', userId), { sectors: nextSectors });

  replaceSectorInModelsBatch(firestore, batch, userId, models, oldName, trimmed);

  await batch.commit();
}

/**
 * Deletes a sector and migrates any linked tasks across all user models to fallbackSector.
 */
export async function deleteSectorAndMigrateTasks(
  userId: string,
  sectors: string[],
  sectorToDelete: string,
  fallbackSector: string,
  models: ChecklistModel[]
): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);

  const nextSectors = sectors.filter((s) => s !== sectorToDelete);
  batch.update(doc(firestore, 'users', userId), { sectors: nextSectors });

  replaceSectorInModelsBatch(firestore, batch, userId, models, sectorToDelete, fallbackSector);

  await batch.commit();
}

/**
 * Restores the 6 default sectors in their original order without deleting existing tasks
 * (keeps any custom sector that is currently referenced by existing tasks appended at the end).
 */
export async function restoreDefaultSectorsOnly(
  userId: string,
  models: ChecklistModel[]
): Promise<void> {
  const usedSectors = new Set<string>();
  models.forEach((m) => {
    m.openTasks.forEach((t) => usedSectors.add(t.sector));
    m.closeTasks.forEach((t) => usedSectors.add(t.sector));
  });

  const extraInUse = Array.from(usedSectors).filter(
    (sector) => sector && !DEFAULT_SECTORS.includes(sector)
  );

  const nextSectors = [...DEFAULT_SECTORS, ...extraInUse];
  await updateUserPreferences(userId, { sectors: nextSectors });
}

/**
 * Publishes a shareable snapshot of the active model into `sharedTemplates/{shareId}`.
 */
export async function createSharedTemplate(
  user: User,
  model: ChecklistModel,
  userSectors: string[]
): Promise<string> {
  const firestore = requireDb();
  const shareRef = doc(collection(firestore, 'sharedTemplates'));

  // Collect sectors used in this model plus user's current ordered sectors
  const usedInModel = new Set<string>();
  model.openTasks.forEach((t) => usedInModel.add(t.sector));
  model.closeTasks.forEach((t) => usedInModel.add(t.sector));
  const orderedSectors = [
    ...userSectors.filter((s) => usedInModel.has(s)),
    ...Array.from(usedInModel).filter((s) => !userSectors.includes(s)),
  ];

  const cleanTasks = (tasks: Task[]): Task[] =>
    tasks.map((t) => ({
      id: t.id,
      sector: t.sector,
      text: t.text,
      note: t.note,
      completed: false,
    }));

  await setDoc(shareRef, {
    authorId: user.uid,
    authorName: user.displayName || user.email?.split('@')[0] || 'Consultor',
    modelName: model.modelName,
    sectors: orderedSectors.length > 0 ? orderedSectors : [...userSectors],
    openTasks: cleanTasks(model.openTasks),
    closeTasks: cleanTasks(model.closeTasks),
    createdAt: serverTimestamp(),
  });

  return shareRef.id;
}

export async function getSharedTemplate(shareId: string): Promise<SharedTemplate | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'sharedTemplates', shareId));
  if (!snap.exists()) return null;

  const d = snap.data();
  return {
    id: snap.id,
    authorId: d.authorId || '',
    authorName: d.authorName || 'Consultor',
    modelName: d.modelName || 'Modelo Compartilhado',
    sectors: Array.isArray(d.sectors) ? d.sectors : [],
    openTasks: Array.isArray(d.openTasks) ? d.openTasks : [],
    closeTasks: Array.isArray(d.closeTasks) ? d.closeTasks : [],
    createdAt: d.createdAt,
  };
}

export async function importSharedTemplateToUser(
  userId: string,
  currentSectors: string[],
  shared: SharedTemplate
): Promise<string> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  const modelRef = doc(collection(firestore, 'users', userId, 'models'));

  const mergedSectors = [...currentSectors];
  const candidateSectors = [
    ...shared.sectors,
    ...shared.openTasks.map((t) => t.sector),
    ...shared.closeTasks.map((t) => t.sector),
  ];

  candidateSectors.forEach((sec) => {
    if (sec && !mergedSectors.includes(sec)) {
      mergedSectors.push(sec);
    }
  });

  const cloneTasks = (tasks: Task[]): Task[] =>
    tasks.map((t) => ({
      id: generateId('task'),
      sector: t.sector || mergedSectors[0] || DEFAULT_SECTORS[0],
      text: t.text,
      note: t.note || '',
      completed: false,
    }));

  batch.set(modelRef, {
    modelName: shared.modelName,
    date: '',
    responsible: '',
    openObservations: '',
    closeObservations: '',
    openTasks: cloneTasks(shared.openTasks),
    closeTasks: cloneTasks(shared.closeTasks),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(firestore, 'users', userId), {
    sectors: mergedSectors,
    activeModelId: modelRef.id,
  });

  await batch.commit();
  return modelRef.id;
}

/**
 * Lists all registered user accounts for the authorized consultant.
 */
export async function listAllClientAccounts(): Promise<ClientAccountSummary[]> {
  const firestore = requireDb();
  const snap = await getDocs(collection(firestore, 'users'));
  const clients: ClientAccountSummary[] = snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      uid: docSnap.id,
      name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : 'Usuário sem nome',
      email: typeof data.email === 'string' ? data.email.trim() : '',
    };
  });

  return clients.sort((a, b) =>
    (a.name || a.email).localeCompare(b.name || b.email, 'pt-BR', { sensitivity: 'base' })
  );
}
