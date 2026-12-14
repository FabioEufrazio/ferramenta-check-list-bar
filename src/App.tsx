import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Check,
  Copy,
  ExternalLink,
  Printer,
  Share2,
  Undo2,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from './services/firebase';
import {
  clearModelChecks,
  createBlankModel,
  createSharedTemplate,
  deleteModel,
  deleteSectorAndMigrateTasks,
  duplicateModel,
  ensureUserInitialized,
  getSharedTemplate,
  importSharedTemplateToUser,
  isConsultantEmail,
  listAllClientAccounts,
  renameSectorAcrossModels,
  restoreDefaultSectorsOnly,
  restoreDefaultTemplatesAndSectors,
  subscribeUserModels,
  subscribeUserProfile,
  updateModel,
  updateUserPreferences,
} from './services/checklistService';
import { DEFAULT_SECTORS, generateId } from './data/defaultSeed';
import type {
  ChecklistModel,
  ClientAccountSummary,
  DeletedTaskUndo,
  SharedTemplate,
  SheetKey,
  Task,
  UserProfile,
  ViewMode,
} from './types/checklist';
import type { PrintPdfResult } from './utils/pdfGenerator';
import { AuthScreen } from './components/AuthScreen';
import { Header } from './components/Header';
import { ModelToolbar } from './components/ModelToolbar';
import { AddTaskForm } from './components/AddTaskForm';
import { SheetCard } from './components/SheetCard';
import { EditTaskModal } from './components/EditTaskModal';
import { SectorsModal } from './components/SectorsModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ImportSharedModal } from './components/ImportSharedModal';
import { ClientSelectorModal } from './components/ClientSelectorModal';

type ModelNameDialogMode = 'new' | 'duplicate' | 'rename';

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  danger: boolean;
  action: () => Promise<void>;
}

function extractShareIdFromPath(): string | null {
  const match = /^\/importar\/([^/]+)\/?$/.exec(window.location.pathname);
  return match ? decodeURIComponent(match[1]) : null;
}

function clearSharePathInBrowser(): void {
  if (window.location.pathname.startsWith('/importar/')) {
    window.history.replaceState({}, '', '/');
  }
}

export default function App() {
  // Auth & User State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [initializingAccount, setInitializingAccount] = useState(false);

  // Firestore State
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [models, setModels] = useState<ChecklistModel[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  // Local UI State
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<string>('ALL');
  const [editingTaskState, setEditingTaskState] = useState<{
    sheet: SheetKey;
    task: Task;
  } | null>(null);
  const [sectorsModalOpen, setSectorsModalOpen] = useState(false);
  const [addTaskModalOpen, setAddTaskModalOpen] = useState(false);

  // Consultant Mode State (admin remote client management)
  const [managedClient, setManagedClient] = useState<ClientAccountSummary | null>(null);
  const [clientSelectorOpen, setClientSelectorOpen] = useState(false);
  const [clientsList, setClientsList] = useState<ClientAccountSummary[]>([]);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [clientsError, setClientsError] = useState<string | null>(null);

  // Model Name Modal (New / Duplicate / Rename)
  const [modelNameDialog, setModelNameDialog] = useState<{
    mode: ModelNameDialogMode;
    initialValue: string;
  } | null>(null);
  const [modelNameInput, setModelNameInput] = useState('');
  const [modelNameBusy, setModelNameBusy] = useState(false);

  // Confirm Modal (mandatory for destructive/reset actions)
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Share Modal State
  const [shareUrlModal, setShareUrlModal] = useState<{
    url: string;
    modelName: string;
  } | null>(null);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);

  // Shared Import Route (/importar/:shareId)
  const [shareId, setShareId] = useState<string | null>(() => extractShareIdFromPath());
  const [sharedTemplate, setSharedTemplate] = useState<SharedTemplate | null>(null);
  const [sharedLoading, setSharedLoading] = useState<boolean>(() =>
    Boolean(extractShareIdFromPath() && isFirebaseConfigured)
  );
  const [sharedError, setSharedError] = useState<string | null>(null);
  const [importHiddenForAuth, setImportHiddenForAuth] = useState(false);
  const [importingShared, setImportingShared] = useState(false);

  // Print Popup Fallback Modal
  const [printFallback, setPrintFallback] = useState<PrintPdfResult | null>(null);

  // Undo Delete Task Toast (5s)
  const [undoToast, setUndoToast] = useState<DeletedTaskUndo | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Status Toast
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  // Optimistic local draft fields keyed by modelId (avoids setState-in-effect)
  type ModelDraftFields = Partial<
    Pick<ChecklistModel, 'date' | 'responsible' | 'openObservations' | 'closeObservations'>
  >;
  const [modelDrafts, setModelDrafts] = useState<Record<string, ModelDraftFields>>({});
  const debounceTimersRef = useRef<Record<string, number>>({});
  const draftVersionsRef = useRef<Record<string, number>>({});

  const showStatusToast = (message: string) => {
    setStatusToast(message);
    if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusToast(null), 3500);
  };

  const runSafeAction = async (
    action: () => Promise<void>,
    errorMessage = 'Não foi possível salvar a alteração. Verifique sua conexão.'
  ): Promise<void> => {
    try {
      await action();
    } catch (err) {
      console.error(err);
      showStatusToast(errorMessage);
    }
  };

  // Load shared template preview if URL is /importar/:shareId
  useEffect(() => {
    if (!shareId || !isFirebaseConfigured) return;
    let cancelled = false;
    getSharedTemplate(shareId)
      .then((tpl) => {
        if (cancelled) return;
        if (!tpl) {
          setSharedError('Este link de modelo compartilhado não existe ou foi removido.');
        } else {
          setSharedError(null);
          setSharedTemplate(tpl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSharedError('Erro ao carregar o modelo compartilhado.');
        }
      })
      .finally(() => {
        if (!cancelled) setSharedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  // Listen to Firebase Auth
  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        setInitializingAccount(true);
        setDataError(null);
        try {
          await ensureUserInitialized(currentUser);
        } catch (err) {
          console.error(err);
          setDataError(
            'Não foi possível inicializar seus dados no Firestore. Verifique as regras de segurança e a conexão.'
          );
        } finally {
          setInitializingAccount(false);
        }
      } else {
        setProfile(null);
        setModels([]);
        setManagedClient(null);
        setClientSelectorOpen(false);
      }
    });
    return () => unsub();
  }, []);

  const isConsultant = Boolean(user?.emailVerified && isConsultantEmail(user?.email));
  const targetUserId = isConsultant && managedClient ? managedClient.uid : user?.uid ?? '';

  // Subscribe to target user profile and models in real-time (own account or managed client)
  useEffect(() => {
    if (!targetUserId || initializingAccount) return;

    const unsubProfile = subscribeUserProfile(
      targetUserId,
      (prof) => setProfile(prof),
      (err) => setDataError(`Erro ao sincronizar perfil: ${err.message}`)
    );

    const unsubModels = subscribeUserModels(
      targetUserId,
      (list) => setModels(list),
      (err) => setDataError(`Erro ao sincronizar modelos: ${err.message}`)
    );

    return () => {
      unsubProfile();
      unsubModels();
    };
  }, [targetUserId, initializingAccount]);

  const resetLocalWorkspaceState = () => {
    setModelDrafts({});
    setUndoToast(null);
    setSelectedSectorFilter('ALL');
    setEditingTaskState(null);
    setDataError(null);
  };

  const handleOpenClientSelector = async () => {
    setClientSelectorOpen(true);
    setClientsLoading(true);
    setClientsError(null);
    try {
      const list = await listAllClientAccounts();
      setClientsList(list);
    } catch (err) {
      console.error(err);
      setClientsError(
        'Não foi possível carregar as contas cadastradas. Verifique se as regras do Firestore foram publicadas.'
      );
    } finally {
      setClientsLoading(false);
    }
  };

  const handleSelectClient = (client: ClientAccountSummary) => {
    resetLocalWorkspaceState();
    setManagedClient(client);
    showStatusToast(`Modo Consultor: editando a conta de ${client.name}.`);
  };

  const handleReturnToOwnAccount = () => {
    resetLocalWorkspaceState();
    setManagedClient(null);
    showStatusToast('Você voltou para a sua própria conta.');
  };

  const activeModelId = profile?.activeModelId;
  const activeModel = useMemo(() => {
    if (models.length === 0) return null;
    if (activeModelId) {
      const found = models.find((m) => m.id === activeModelId);
      if (found) return found;
    }
    return models[0];
  }, [models, activeModelId]);

  const sectors = profile?.sectors?.length ? profile.sectors : DEFAULT_SECTORS;
  const viewMode: ViewMode = profile?.viewMode || 'open';

  // Derived draft values and effective sector filter (zero effect cascades)
  const activeDraft = activeModel ? modelDrafts[activeModel.id] : undefined;
  const localDate = activeDraft?.date ?? activeModel?.date ?? '';
  const localResponsible = activeDraft?.responsible ?? activeModel?.responsible ?? '';
  const localOpenObs = activeDraft?.openObservations ?? activeModel?.openObservations ?? '';
  const localCloseObs = activeDraft?.closeObservations ?? activeModel?.closeObservations ?? '';

  const effectiveSectorFilter =
    selectedSectorFilter === 'ALL' || sectors.includes(selectedSectorFilter)
      ? selectedSectorFilter
      : 'ALL';

  const setDraftField = (
    modelId: string,
    field: 'date' | 'responsible' | 'openObservations' | 'closeObservations',
    value: string
  ): number => {
    const key = `${modelId}_${field}`;
    const nextVersion = (draftVersionsRef.current[key] || 0) + 1;
    draftVersionsRef.current[key] = nextVersion;
    setModelDrafts((prev) => ({
      ...prev,
      [modelId]: {
        ...prev[modelId],
        [field]: value,
      },
    }));
    return nextVersion;
  };

  const clearDraftFieldIfLatest = (
    modelId: string,
    field: 'date' | 'responsible' | 'openObservations' | 'closeObservations',
    expectedVersion: number
  ) => {
    const key = `${modelId}_${field}`;
    if (draftVersionsRef.current[key] !== expectedVersion) {
      return;
    }
    setModelDrafts((prev) => {
      const existing = prev[modelId];
      if (!existing || !(field in existing)) return prev;
      const nextModelDraft = { ...existing };
      delete nextModelDraft[field];
      return { ...prev, [modelId]: nextModelDraft };
    });
  };

  // Cleanup timers on unmount
  useEffect(() => {
    const timers = debounceTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t));
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    };
  }, []);

  const scheduleModelFieldUpdate = (
    field: 'responsible' | 'openObservations' | 'closeObservations',
    value: string
  ) => {
    if (!targetUserId || !activeModel) return;
    const uid = targetUserId;
    const targetModelId = activeModel.id;
    const writeVersion = setDraftField(targetModelId, field, value);
    const key = `${uid}_${targetModelId}_${field}`;
    if (debounceTimersRef.current[key]) {
      window.clearTimeout(debounceTimersRef.current[key]);
    }
    debounceTimersRef.current[key] = window.setTimeout(() => {
      updateModel(uid, targetModelId, { [field]: value })
        .then(() => {
          clearDraftFieldIfLatest(targetModelId, field, writeVersion);
        })
        .catch((err) => {
          console.error(err);
          showStatusToast('Erro ao salvar alteração.');
        });
    }, 400);
  };

  // Filtered task lists
  const visibleOpenTasks = useMemo(() => {
    if (!activeModel) return [];
    if (effectiveSectorFilter === 'ALL') return activeModel.openTasks;
    return activeModel.openTasks.filter((t) => t.sector === effectiveSectorFilter);
  }, [activeModel, effectiveSectorFilter]);

  const visibleCloseTasks = useMemo(() => {
    if (!activeModel) return [];
    if (effectiveSectorFilter === 'ALL') return activeModel.closeTasks;
    return activeModel.closeTasks.filter((t) => t.sector === effectiveSectorFilter);
  }, [activeModel, effectiveSectorFilter]);

  // Task Actions
  const handleAddTask = async (payload: {
    sheet: SheetKey;
    sector: string;
    text: string;
    note: string;
  }) => {
    if (!targetUserId || !activeModel) return;
    const newTask: Task = {
      id: generateId('task'),
      sector: payload.sector,
      text: payload.text,
      note: payload.note,
      completed: false,
    };

    await runSafeAction(async () => {
      if (payload.sheet === 'open') {
        await updateModel(targetUserId, activeModel.id, {
          openTasks: [newTask, ...activeModel.openTasks],
        });
      } else {
        await updateModel(targetUserId, activeModel.id, {
          closeTasks: [newTask, ...activeModel.closeTasks],
        });
      }
      showStatusToast(
        `Tarefa adicionada à ${payload.sheet === 'open' ? 'Folha 01 (Abertura)' : 'Folha 02 (Fechamento)'}.`
      );
    }, 'Erro ao adicionar tarefa.');
  };

  const handleToggleTask = async (sheet: SheetKey, taskId: string) => {
    if (!targetUserId || !activeModel) return;
    const key = sheet === 'open' ? 'openTasks' : 'closeTasks';
    const nextTasks = activeModel[key].map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    await runSafeAction(
      () => updateModel(targetUserId, activeModel.id, { [key]: nextTasks }),
      'Erro ao atualizar marcação da tarefa.'
    );
  };

  const handleReorderTasks = async (sheet: SheetKey, orderedTasks: Task[]) => {
    if (!targetUserId || !activeModel) return;
    const key = sheet === 'open' ? 'openTasks' : 'closeTasks';
    await runSafeAction(
      () => updateModel(targetUserId, activeModel.id, { [key]: orderedTasks }),
      'Erro ao reordenar tarefas.'
    );
  };

  const handleMoveTask = async (
    sheet: SheetKey,
    taskId: string,
    direction: 'up' | 'down'
  ) => {
    if (!targetUserId || !activeModel) return;
    const key = sheet === 'open' ? 'openTasks' : 'closeTasks';
    const list = [...activeModel[key]];
    const idx = list.findIndex((t) => t.id === taskId);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    await runSafeAction(
      () => updateModel(targetUserId, activeModel.id, { [key]: list }),
      'Erro ao mover tarefa.'
    );
  };

  const handleTransferTask = async (fromSheet: SheetKey, taskId: string) => {
    if (!targetUserId || !activeModel) return;
    const sourceKey = fromSheet === 'open' ? 'openTasks' : 'closeTasks';
    const targetKey = fromSheet === 'open' ? 'closeTasks' : 'openTasks';
    const task = activeModel[sourceKey].find((t) => t.id === taskId);
    if (!task) return;

    const nextSource = activeModel[sourceKey].filter((t) => t.id !== taskId);
    const nextTarget = [...activeModel[targetKey], task];

    await runSafeAction(async () => {
      await updateModel(targetUserId, activeModel.id, {
        [sourceKey]: nextSource,
        [targetKey]: nextTarget,
      });
      showStatusToast(
        `Tarefa transferida para ${fromSheet === 'open' ? 'Folha 02 (Fechamento)' : 'Folha 01 (Abertura)'}.`
      );
    }, 'Erro ao transferir tarefa de folha.');
  };

  const handleSaveEditedTask = async (updated: {
    id: string;
    sector: string;
    text: string;
    note: string;
  }) => {
    if (!targetUserId || !activeModel || !editingTaskState) return;
    const key = editingTaskState.sheet === 'open' ? 'openTasks' : 'closeTasks';
    const nextTasks = activeModel[key].map((t) =>
      t.id === updated.id
        ? { ...t, sector: updated.sector, text: updated.text, note: updated.note }
        : t
    );
    await runSafeAction(async () => {
      await updateModel(targetUserId, activeModel.id, { [key]: nextTasks });
      setEditingTaskState(null);
      showStatusToast('Procedimento atualizado.');
    }, 'Erro ao salvar alterações do procedimento.');
  };

  const handleDeleteTask = async (sheet: SheetKey, taskId: string) => {
    if (!targetUserId || !activeModel) return;
    const key = sheet === 'open' ? 'openTasks' : 'closeTasks';
    const list = activeModel[key];
    const index = list.findIndex((t) => t.id === taskId);
    if (index === -1) return;

    const removed = list[index];
    const nextTasks = list.filter((t) => t.id !== taskId);

    await runSafeAction(async () => {
      await updateModel(targetUserId, activeModel.id, { [key]: nextTasks });

      // Show Undo toast for 5 seconds
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      setUndoToast({
        modelId: activeModel.id,
        sheet,
        task: removed,
        index,
      });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoToast(null);
      }, 5000);
    }, 'Erro ao remover tarefa.');
  };

  const handleUndoDeleteTask = async () => {
    if (!targetUserId || !undoToast) return;
    const targetModel = models.find((m) => m.id === undoToast.modelId);
    if (!targetModel) {
      setUndoToast(null);
      return;
    }

    const key = undoToast.sheet === 'open' ? 'openTasks' : 'closeTasks';
    const nextTasks = [...targetModel[key]];
    const insertAt = Math.min(undoToast.index, nextTasks.length);
    nextTasks.splice(insertAt, 0, undoToast.task);

    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast(null);
    await runSafeAction(async () => {
      await updateModel(targetUserId, targetModel.id, { [key]: nextTasks });
      showStatusToast('Tarefa restaurada.');
    }, 'Erro ao restaurar tarefa.');
  };

  // Model Actions
  const openModelNameDialog = (mode: ModelNameDialogMode, initialValue: string) => {
    setModelNameDialog({ mode, initialValue });
    setModelNameInput(initialValue);
  };

  const handleSubmitModelNameDialog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId || !activeModel || !modelNameDialog || !modelNameInput.trim()) return;
    setModelNameBusy(true);
    try {
      const name = modelNameInput.trim();
      if (modelNameDialog.mode === 'new') {
        await createBlankModel(targetUserId, name);
        showStatusToast(`Modelo “${name}” criado em branco.`);
      } else if (modelNameDialog.mode === 'duplicate') {
        await duplicateModel(targetUserId, activeModel, name);
        showStatusToast(`Modelo duplicado como “${name}”.`);
      } else {
        await updateModel(targetUserId, activeModel.id, { modelName: name });
        showStatusToast('Nome do modelo atualizado.');
      }
      setModelNameDialog(null);
    } catch (err) {
      console.error(err);
      showStatusToast('Erro ao salvar o modelo.');
    } finally {
      setModelNameBusy(false);
    }
  };

  const handleShareModel = async () => {
    if (!user || !activeModel) return;
    try {
      const newShareId = await createSharedTemplate(user, activeModel, sectors);
      const url = `${window.location.origin}/importar/${newShareId}`;
      setCopiedShareUrl(false);
      setShareUrlModal({ url, modelName: activeModel.modelName });
    } catch (err) {
      console.error(err);
      showStatusToast('Erro ao gerar link de compartilhamento.');
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrlModal) return;
    try {
      await navigator.clipboard.writeText(shareUrlModal.url);
      setCopiedShareUrl(true);
      window.setTimeout(() => setCopiedShareUrl(false), 2500);
    } catch {
      showStatusToast('Selecione e copie o link manualmente.');
    }
  };

  const handleRequestDeleteModel = () => {
    if (!targetUserId || !activeModel || models.length <= 1) return;
    const fallback = models.find((m) => m.id !== activeModel.id);
    if (!fallback) return;

    setConfirmState({
      title: 'Excluir Modelo',
      description: `Tem certeza que deseja excluir permanentemente o modelo “${activeModel.modelName}”?\n\nTodas as tarefas das Folhas 01 e 02 deste modelo serão removidas.`,
      confirmLabel: 'Excluir Modelo',
      danger: true,
      action: async () => {
        await deleteModel(targetUserId, activeModel.id, fallback.id);
        showStatusToast('Modelo excluído.');
      },
    });
  };

  const handleRequestRestoreDefaults = () => {
    if (!targetUserId) return;
    setConfirmState({
      title: 'Restaurar Padrões de Consultoria',
      description:
        'Esta ação substituirá seus modelos atuais e restaurará os 2 modelos originais (“Bar & Coquetelaria — Padrão Completo” e “Operação Enxuta — Bar Rápido”) junto com os 6 setores padrão.\n\nDeseja continuar?',
      confirmLabel: 'Restaurar Padrões',
      danger: true,
      action: async () => {
        await restoreDefaultTemplatesAndSectors(targetUserId);
        setSelectedSectorFilter('ALL');
        showStatusToast('Modelos e setores padrão restaurados.');
      },
    });
  };

  // Sector Actions
  const handleAddSector = async (name: string) => {
    if (!targetUserId) return;
    await runSafeAction(async () => {
      await updateUserPreferences(targetUserId, { sectors: [...sectors, name] });
      showStatusToast(`Setor “${name}” adicionado.`);
    }, 'Erro ao adicionar setor.');
  };

  const handleRenameSector = async (oldName: string, newName: string) => {
    if (!targetUserId) return;
    await runSafeAction(async () => {
      await renameSectorAcrossModels(targetUserId, sectors, oldName, newName, models);
      if (selectedSectorFilter === oldName) {
        setSelectedSectorFilter(newName);
      }
      showStatusToast(`Setor renomeado para “${newName}” em todos os modelos.`);
    }, 'Erro ao renomear setor.');
  };

  const handleReorderSector = async (index: number, direction: 'up' | 'down') => {
    if (!targetUserId) return;
    const swapIdx = direction === 'up' ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= sectors.length) return;
    const next = [...sectors];
    [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
    await runSafeAction(
      () => updateUserPreferences(targetUserId, { sectors: next }),
      'Erro ao reordenar setores.'
    );
  };

  const handleRequestDeleteSector = (
    sectorName: string,
    linkedCount: number,
    fallbackSector: string
  ) => {
    if (!targetUserId) return;
    const migrationNote =
      linkedCount > 0
        ? `\n\nExistem ${linkedCount} ${
            linkedCount === 1 ? 'tarefa vinculada' : 'tarefas vinculadas'
          } a este setor. Elas serão migradas automaticamente para “${fallbackSector}”.`
        : '';

    setConfirmState({
      title: 'Apagar Setor',
      description: `Deseja realmente apagar o setor “${sectorName}”?${migrationNote}`,
      confirmLabel: 'Apagar Setor',
      danger: true,
      action: async () => {
        await deleteSectorAndMigrateTasks(
          targetUserId,
          sectors,
          sectorName,
          fallbackSector,
          models
        );
        if (selectedSectorFilter === sectorName) {
          setSelectedSectorFilter('ALL');
        }
        showStatusToast(
          linkedCount > 0
            ? `Setor apagado e tarefas migradas para “${fallbackSector}”.`
            : `Setor “${sectorName}” apagado.`
        );
      },
    });
  };

  const handleRequestRestoreDefaultSectors = () => {
    if (!targetUserId) return;
    setConfirmState({
      title: 'Restaurar Setores Padrão',
      description:
        'A lista original de 6 setores operacionais será restaurada sem apagar nenhuma tarefa existente.\n\nSetores personalizados ainda em uso por tarefas serão preservados ao final da lista.',
      confirmLabel: 'Restaurar Setores',
      danger: false,
      action: async () => {
        await restoreDefaultSectorsOnly(targetUserId, models);
        showStatusToast('Setores padrão restaurados.');
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err) {
      console.error(err);
      showStatusToast('Não foi possível concluir a ação.');
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleDateChange = (nextDate: string) => {
    if (!targetUserId || !activeModel) return;
    const uid = targetUserId;
    const targetModelId = activeModel.id;
    const writeVersion = setDraftField(targetModelId, 'date', nextDate);
    updateModel(uid, targetModelId, { date: nextDate })
      .then(() => {
        clearDraftFieldIfLatest(targetModelId, 'date', writeVersion);
      })
      .catch((err) => {
        console.error(err);
        showStatusToast('Erro ao salvar a data.');
      });
  };

  // Export & Print PDF (using latest local draft values)
  const buildModelSnapshotForPdf = (): ChecklistModel | null => {
    if (!activeModel) return null;
    return {
      ...activeModel,
      date: localDate,
      responsible: localResponsible,
      openObservations: localOpenObs,
      closeObservations: localCloseObs,
    };
  };

  const handleExportPdf = async () => {
    const snap = buildModelSnapshotForPdf();
    if (!snap) return;
    await runSafeAction(async () => {
      const { exportChecklistPdf } = await import('./utils/pdfGenerator');
      const filename = exportChecklistPdf(snap);
      showStatusToast(`PDF gerado: ${filename}`);
    }, 'Erro ao gerar o PDF.');
  };

  const handlePrintPdf = async () => {
    const snap = buildModelSnapshotForPdf();
    if (!snap) return;
    await runSafeAction(async () => {
      const { printChecklistPdf } = await import('./utils/pdfGenerator');
      const result = printChecklistPdf(snap);
      if (!result.opened) {
        if (printFallback) {
          URL.revokeObjectURL(printFallback.blobUrl);
        }
        setPrintFallback(result);
      }
    }, 'Erro ao preparar o PDF para impressão.');
  };

  const closePrintFallback = (openedManually: boolean) => {
    if (!printFallback) return;
    const urlToRevoke = printFallback.blobUrl;
    setPrintFallback(null);
    if (openedManually) {
      window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 60_000);
    } else {
      URL.revokeObjectURL(urlToRevoke);
    }
  };

  // Import Shared Template handler
  const handleImportShared = async () => {
    if (!sharedTemplate) return;
    if (!user) {
      // Hide preview modal to reveal login screen while keeping shareId active
      setImportHiddenForAuth(true);
      return;
    }

    setImportingShared(true);
    try {
      await importSharedTemplateToUser(targetUserId || user.uid, sectors, sharedTemplate);
      setImportHiddenForAuth(false);
      setShareId(null);
      setSharedTemplate(null);
      clearSharePathInBrowser();
      showStatusToast(`Modelo “${sharedTemplate.modelName}” salvo na sua conta!`);
    } catch (err) {
      console.error(err);
      showStatusToast('Erro ao importar o modelo compartilhado.');
    } finally {
      setImportingShared(false);
    }
  };

  const handleDismissShared = () => {
    setImportHiddenForAuth(false);
    setShareId(null);
    setSharedTemplate(null);
    clearSharePathInBrowser();
  };

  // 1. Firebase not configured notice
  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-paperbg flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-sheetborder rounded-xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-accent">
            <AlertCircle className="w-6 h-6" />
            <h1 className="text-lg font-bold text-inkmain">
              Configuração do Firebase Pendente
            </h1>
          </div>
          <p className="text-sm text-inkmuted leading-relaxed">
            Para iniciar a <strong>Ferramenta de Checklist</strong>, copie o arquivo{' '}
            <code className="font-mono text-xs bg-paperbg px-1.5 py-0.5 rounded border border-sheetborder">
              .env.example
            </code>{' '}
            para{' '}
            <code className="font-mono text-xs bg-paperbg px-1.5 py-0.5 rounded border border-sheetborder">
              .env
            </code>{' '}
            na raiz do projeto e preencha suas credenciais{' '}
            <code className="font-mono text-xs bg-paperbg px-1.5 py-0.5 rounded border border-sheetborder">
              VITE_FIREBASE_*
            </code>
            .
          </p>
          <p className="text-xs text-inkmuted">
            Consulte o arquivo <strong>README.md</strong> para o passo a passo completo de
            criação do projeto no Firebase Console, ativação do Authentication e Cloud Firestore.
          </p>
        </div>
      </div>
    );
  }

  // 2. Loading auth
  if (!authReady) {
    return (
      <div className="min-h-screen bg-paperbg flex items-center justify-center">
        <p className="text-sm font-medium text-inkmuted">Carregando sessão...</p>
      </div>
    );
  }

  // 3. Unauthenticated screen (with optional shared template preview modal)
  if (!user) {
    return (
      <>
        <AuthScreen pendingShareModelName={sharedTemplate?.modelName ?? null} />
        <ImportSharedModal
          isOpen={Boolean(shareId) && !importHiddenForAuth}
          loading={sharedLoading}
          importing={false}
          error={sharedError}
          sharedTemplate={sharedTemplate}
          isAuthenticated={false}
          onImport={handleImportShared}
          onDismiss={handleDismissShared}
        />
      </>
    );
  }

  // 4. Authenticated main workspace
  return (
    <div className="min-h-screen bg-paperbg flex flex-col">
      <Header
        userName={user.displayName || (!managedClient ? profile?.name : '') || 'Usuário'}
        userEmail={user.email || ''}
        canExport={Boolean(activeModel)}
        isConsultant={isConsultant}
        isManagingClient={Boolean(managedClient)}
        onOpenClientSelector={handleOpenClientSelector}
        onPrint={handlePrintPdf}
        onExportPdf={handleExportPdf}
        onLogout={() => auth && signOut(auth)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {isConsultant && managedClient && (
          <div className="rounded-xl border border-accent/40 bg-accent-soft/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Users className="w-4 h-4 text-accent shrink-0" />
              <p className="text-xs sm:text-sm text-inkmain truncate">
                <strong className="text-accent-hover">Modo Consultor ativo</strong> — Editando a
                conta de <strong>{managedClient.name}</strong>{' '}
                {managedClient.email && (
                  <span className="text-inkmuted">({managedClient.email})</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenClientSelector}
                className="rounded-lg border border-accent/35 bg-white px-3 py-1.5 text-xs font-semibold text-inkmain hover:bg-paperbg transition-colors"
              >
                Trocar Cliente
              </button>
              <button
                type="button"
                onClick={handleReturnToOwnAccount}
                className="rounded-lg bg-inkmain px-3 py-1.5 text-xs font-semibold text-white hover:bg-inkmain/90 transition-colors"
              >
                Voltar para minha conta
              </button>
            </div>
          </div>
        )}

        {dataError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-2">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => setDataError(null)}
              className="p-1 rounded hover:bg-red-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {initializingAccount || !activeModel ? (
          <div className="bg-white border border-sheetborder rounded-xl p-12 text-center">
            <p className="text-sm font-medium text-inkmuted">
              {initializingAccount
                ? 'Preparando seus modelos iniciais de consultoria...'
                : 'Carregando checklists...'}
            </p>
          </div>
        ) : (
          <>
            <ModelToolbar
              models={models}
              activeModel={{
                ...activeModel,
                date: localDate,
                responsible: localResponsible,
              }}
              viewMode={viewMode}
              sectors={sectors}
              selectedSectorFilter={effectiveSectorFilter}
              onSelectModel={(modelId) =>
                runSafeAction(
                  () => updateUserPreferences(targetUserId, { activeModelId: modelId }),
                  'Erro ao alternar modelo.'
                )
              }
              onChangeViewMode={(mode) =>
                runSafeAction(
                  () => updateUserPreferences(targetUserId, { viewMode: mode }),
                  'Erro ao salvar modo de visualização.'
                )
              }
              onSelectSectorFilter={setSelectedSectorFilter}
              onOpenSectorsModal={() => setSectorsModalOpen(true)}
              onOpenAddTaskModal={() => setAddTaskModalOpen(true)}
              onNewModel={() => openModelNameDialog('new', '')}
              onDuplicateModel={() =>
                openModelNameDialog('duplicate', `${activeModel.modelName} (Cópia)`)
              }
              onRenameModel={() =>
                openModelNameDialog('rename', activeModel.modelName)
              }
              onShareModel={handleShareModel}
              onClearChecks={() =>
                runSafeAction(async () => {
                  await clearModelChecks(targetUserId, activeModel);
                  showStatusToast('Todas as marcações das 2 folhas foram limpas.');
                }, 'Erro ao limpar marcações.')
              }
              onRestoreDefaults={handleRequestRestoreDefaults}
              onDeleteModel={handleRequestDeleteModel}
              onDateChange={handleDateChange}
              onResponsibleChange={(val) => {
                scheduleModelFieldUpdate('responsible', val);
              }}
            />

            {/* Two Independent Sheets Rendering */}
            <section
              className={
                viewMode === 'split'
                  ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start'
                  : 'w-full'
              }
            >
              {(viewMode === 'open' || viewMode === 'split') && (
                <SheetCard
                  sheet="open"
                  date={localDate}
                  responsible={localResponsible}
                  tasks={visibleOpenTasks}
                  allSheetTasksCount={activeModel.openTasks.length}
                  isFiltered={effectiveSectorFilter !== 'ALL'}
                  observations={localOpenObs}
                  onDateChange={handleDateChange}
                  onResponsibleChange={(val) => {
                    scheduleModelFieldUpdate('responsible', val);
                  }}
                  onObservationsChange={(val) => {
                    scheduleModelFieldUpdate('openObservations', val);
                  }}
                  onToggleTask={handleToggleTask}
                  onReorderTasks={handleReorderTasks}
                  onMoveTask={handleMoveTask}
                  onTransferTask={handleTransferTask}
                  onEditTask={(sheet, task) => setEditingTaskState({ sheet, task })}
                  onDeleteTask={handleDeleteTask}
                />
              )}

              {(viewMode === 'close' || viewMode === 'split') && (
                <SheetCard
                  sheet="close"
                  date={localDate}
                  responsible={localResponsible}
                  tasks={visibleCloseTasks}
                  allSheetTasksCount={activeModel.closeTasks.length}
                  isFiltered={effectiveSectorFilter !== 'ALL'}
                  observations={localCloseObs}
                  onDateChange={handleDateChange}
                  onResponsibleChange={(val) => {
                    scheduleModelFieldUpdate('responsible', val);
                  }}
                  onObservationsChange={(val) => {
                    scheduleModelFieldUpdate('closeObservations', val);
                  }}
                  onToggleTask={handleToggleTask}
                  onReorderTasks={handleReorderTasks}
                  onMoveTask={handleMoveTask}
                  onTransferTask={handleTransferTask}
                  onEditTask={(sheet, task) => setEditingTaskState({ sheet, task })}
                  onDeleteTask={handleDeleteTask}
                />
              )}
            </section>
          </>
        )}
      </main>

      {/* Consultant Client Selector Modal */}
      {isConsultant && (
        <ClientSelectorModal
          key={clientSelectorOpen ? 'clients-open' : 'clients-closed'}
          isOpen={clientSelectorOpen}
          loading={clientsLoading}
          error={clientsError}
          clients={clientsList}
          ownUid={user.uid}
          activeClientUid={targetUserId}
          onSelectOwnAccount={handleReturnToOwnAccount}
          onSelectClient={handleSelectClient}
          onClose={() => setClientSelectorOpen(false)}
        />
      )}

      {/* Add Task Modal (stays open for batch entry; closes on X or full outside click) */}
      <AddTaskForm
        key={addTaskModalOpen ? 'add-open' : 'add-closed'}
        isOpen={addTaskModalOpen}
        sectors={sectors}
        viewMode={viewMode}
        onClose={() => setAddTaskModalOpen(false)}
        onAddTask={handleAddTask}
        onOpenSectorsModal={() => setSectorsModalOpen(true)}
      />

      {/* Edit Task Modal */}
      <EditTaskModal
        key={editingTaskState?.task.id ?? 'closed'}
        isOpen={Boolean(editingTaskState)}
        sheet={editingTaskState?.sheet || 'open'}
        task={editingTaskState?.task || null}
        sectors={sectors}
        onClose={() => setEditingTaskState(null)}
        onSave={handleSaveEditedTask}
        onOpenSectorsModal={() => setSectorsModalOpen(true)}
      />

      {/* Manage Sectors Modal */}
      <SectorsModal
        isOpen={sectorsModalOpen}
        sectors={sectors}
        models={models}
        onClose={() => setSectorsModalOpen(false)}
        onAddSector={handleAddSector}
        onRenameSector={handleRenameSector}
        onReorderSector={handleReorderSector}
        onRequestDeleteSector={handleRequestDeleteSector}
        onRequestRestoreDefaultSectors={handleRequestRestoreDefaultSectors}
      />

      {/* Model Name Modal (New / Duplicate / Rename) */}
      {modelNameDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-sheetborder flex items-center justify-between">
              <h3 className="text-base font-bold text-inkmain">
                {modelNameDialog.mode === 'new' && 'Criar Novo Modelo em Branco'}
                {modelNameDialog.mode === 'duplicate' && 'Duplicar Modelo'}
                {modelNameDialog.mode === 'rename' && 'Renomear Modelo'}
              </h3>
              <button
                type="button"
                onClick={() => setModelNameDialog(null)}
                className="p-1 rounded-lg text-inkmuted hover:text-inkmain hover:bg-paperbg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitModelNameDialog} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
                  Nome do Modelo
                </label>
                <input
                  type="text"
                  value={modelNameInput}
                  onChange={(e) => setModelNameInput(e.target.value)}
                  placeholder="Ex.: Bar Rooftop — Operação Fim de Semana"
                  required
                  autoFocus
                  className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain focus:border-accent focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModelNameDialog(null)}
                  className="rounded-lg border border-sheetborder bg-white px-4 py-2 text-sm font-medium text-inkmain hover:bg-paperbg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={modelNameBusy || !modelNameInput.trim()}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {modelNameBusy ? 'Salvando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share Link Modal */}
      {shareUrlModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-sheetborder flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-accent" />
                <h3 className="text-base font-bold text-inkmain">
                  Link de Compartilhamento Criado
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShareUrlModal(null)}
                className="p-1 rounded-lg text-inkmuted hover:text-inkmain hover:bg-paperbg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-inkmuted">
                Envie este link para o dono ou gerente do bar. Ao acessar e fazer login, ele
                poderá importar uma cópia completa de{' '}
                <strong className="text-inkmain">“{shareUrlModal.modelName}”</strong> (Folha
                01 + Folha 02 + setores) para a própria conta.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrlModal.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 rounded-lg border border-sheetborder bg-paperbg/70 px-3 py-2 font-mono text-xs text-inkmain focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover shrink-0"
                >
                  {copiedShareUrl ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copiar Link
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-sheetborder bg-paperbg/40 flex justify-end">
              <button
                type="button"
                onClick={() => setShareUrlModal(null)}
                className="rounded-lg bg-inkmain px-4 py-1.5 text-xs font-semibold text-white hover:bg-inkmain/90"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Pop-up Blocked Fallback Modal */}
      {printFallback && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-sheetborder flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-accent" />
                <h3 className="text-base font-bold text-inkmain">
                  Pop-up de Impressão Bloqueado
                </h3>
              </div>
              <button
                type="button"
                onClick={() => closePrintFallback(false)}
                className="p-1 rounded-lg text-inkmuted hover:text-inkmain hover:bg-paperbg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-inkmuted">
                O navegador bloqueou a abertura automática da janela de impressão. Clique no
                botão abaixo para abrir o PDF de 2 folhas A4 diretamente:
              </p>
              <a
                href={printFallback.blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => closePrintFallback(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir PDF para Impressão
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Shared Template Import Modal (when authenticated) */}
      <ImportSharedModal
        isOpen={Boolean(shareId)}
        loading={sharedLoading}
        importing={importingShared}
        error={sharedError}
        sharedTemplate={sharedTemplate}
        isAuthenticated={true}
        onImport={handleImportShared}
        onDismiss={handleDismissShared}
      />

      {/* Mandatory Confirm Modal for Critical Actions */}
      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        loading={confirmLoading}
        onConfirm={executeConfirm}
        onCancel={() => setConfirmState(null)}
      />

      {/* Floating Undo Toast (5 seconds on task delete) */}
      {undoToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl bg-inkmain text-paperbg px-4 py-3 shadow-lg border border-white/10 max-w-sm">
          <span className="text-xs sm:text-sm truncate">
            Tarefa “{undoToast.task.text}” removida.
          </span>
          <button
            type="button"
            onClick={handleUndoDeleteTask}
            className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-white hover:bg-accent-hover shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Desfazer
          </button>
          <button
            type="button"
            onClick={() => setUndoToast(null)}
            className="text-paperbg/60 hover:text-paperbg"
            aria-label="Fechar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subtle status feedback toast */}
      {statusToast && !undoToast && (
        <div className="fixed bottom-5 right-5 z-40 rounded-xl bg-inkmain text-paperbg px-4 py-2.5 text-xs sm:text-sm shadow-lg">
          {statusToast}
        </div>
      )}
    </div>
  );
}
