
import Dexie, { type EntityTable } from 'dexie';
import { SavedProgression } from './types';

interface AppSettings {
  id: string;
  lastUsedProgressionId?: string;
  volume: number;
}

const db = new Dexie('JazzcatDB') as Dexie & {
  progressions: EntityTable<SavedProgression, 'id'>;
  settings: EntityTable<AppSettings, 'id'>;
};

// Schema versioning
db.version(1).stores({
  progressions: 'id, name, timestamp, isFavorite',
  settings: 'id'
});

export { db };

export const getAllProgressions = async () => {
  return await db.progressions.orderBy('timestamp').reverse().toArray();
};

export const saveProgression = async (prog: SavedProgression) => {
  return await db.progressions.put(prog);
};

export const deleteProgression = async (id: string) => {
  return await db.progressions.delete(id);
};

export const toggleFavorite = async (id: string) => {
  const prog = await db.progressions.get(id);
  if (prog) {
    await db.progressions.update(id, { isFavorite: !prog.isFavorite });
  }
};
