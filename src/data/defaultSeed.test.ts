import { describe, expect, it } from 'vitest';
import { createDefaultModels, DEFAULT_SECTORS, generateId } from './defaultSeed';

describe('defaultSeed', () => {
  it('provides the 6 standard operational sectors without duplicates', () => {
    expect(DEFAULT_SECTORS).toHaveLength(6);
    expect(new Set(DEFAULT_SECTORS).size).toBe(DEFAULT_SECTORS.length);
  });

  it('creates 2 consulting models with valid opening and closing tasks', () => {
    const models = createDefaultModels();
    expect(models).toHaveLength(2);
    expect(models[0].modelName).toBe('Bar & Coquetelaria — Padrão Completo');
    expect(models[0].openTasks).toHaveLength(7);
    expect(models[0].closeTasks).toHaveLength(7);

    expect(models[1].modelName).toBe('Operação Enxuta — Bar Rápido');
    expect(models[1].openTasks).toHaveLength(3);
    expect(models[1].closeTasks).toHaveLength(3);
  });

  it('assigns unique IDs and valid default sectors to every seeded task', () => {
    const models = createDefaultModels();
    const allTasks = models.flatMap((m) => [...m.openTasks, ...m.closeTasks]);
    const ids = allTasks.map((t) => t.id);

    expect(new Set(ids).size).toBe(allTasks.length);
    allTasks.forEach((task) => {
      expect(DEFAULT_SECTORS).toContain(task.sector);
      expect(task.text.trim().length).toBeGreaterThan(0);
      expect(task.completed).toBe(false);
    });
  });

  it('generates prefixed unique IDs', () => {
    const a = generateId('task');
    const b = generateId('task');
    expect(a.startsWith('task_')).toBe(true);
    expect(b.startsWith('task_')).toBe(true);
    expect(a).not.toBe(b);
  });
});
