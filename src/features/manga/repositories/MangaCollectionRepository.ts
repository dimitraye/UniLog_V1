import { getDatabase } from "@/core/database/database";
import type {
    MangaCollection,
    MangaReadingStatus,
} from "../models/MangaCollection";

/**
 * Represents a manga collection row returned by SQLite.
 */
interface MangaCollectionRow {
  id: string;
  mangaId: string;
  readingStatus: MangaReadingStatus;
  rating: number | null;
  startedAt: string | null;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Data required to create a manga collection entry.
 */
export type CreateMangaCollectionInput = {
  mangaId: string;
  readingStatus?: MangaReadingStatus;
  rating?: number;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
};

export type UpdateMangaCollectionInput = {
  readingStatus?: MangaReadingStatus;
  rating?: number | null;
  startedAt?: string | null;
  completedAt?: string | null;
  notes?: string | null;
};

/**
 * Converts a SQLite row into a MangaCollection object.
 */
function mapRow(row: MangaCollectionRow): MangaCollection {
  return {
    id: row.id,
    mangaId: row.mangaId,
    readingStatus: row.readingStatus,
    rating: row.rating ?? undefined,
    startedAt: row.startedAt ?? undefined,
    completedAt: row.completedAt ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Generates a unique identifier.
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Manga collection repository.
 * Handles personal manga tracking operations.
 */
export const MangaCollectionRepository = {
  /**
   * CREATE
   * Adds a manga to the personal collection.
   */
  async create(input: CreateMangaCollectionInput): Promise<MangaCollection> {
    if (!input.mangaId.trim()) {
      throw new Error("Manga ID is required.");
    }

    if (
      input.rating !== undefined &&
      (!Number.isFinite(input.rating) || input.rating < 0 || input.rating > 10)
    ) {
      throw new Error("Rating must be between 0 and 10.");
    }

    const database = await getDatabase();

    const now = new Date().toISOString();
    const id = generateId();

    await database.runAsync(
      `INSERT INTO manga_collections (
        id,
        manga_id,
        reading_status,
        rating,
        started_at,
        completed_at,
        notes,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.mangaId,
      input.readingStatus ?? "plan_to_read",
      input.rating ?? null,
      input.startedAt ?? null,
      input.completedAt ?? null,
      input.notes ?? null,
      now,
      now,
    );

    const collection = await this.getById(id);

    if (!collection) {
      throw new Error("Failed to retrieve the created manga collection.");
    }

    return collection;
  },

  async update(
    id: string,
    input: UpdateMangaCollectionInput
    ): Promise<MangaCollection> {
    const database = await getDatabase();

    if (input.rating !== undefined &&
        input.rating !== null &&
        (!Number.isFinite(input.rating) || input.rating < 0 || input.rating > 10)
    ) {
        throw new Error('Rating must be between 0 and 10.');
    }

    const existingCollection = await this.getById(id);

    if (!existingCollection) {
        throw new Error('Manga collection not found.');
    }

    const updatedAt = new Date().toISOString();

    await database.runAsync(
        `UPDATE manga_collections
        SET
        reading_status = ?,
        rating = ?,
        started_at = ?,
        completed_at = ?,
        notes = ?,
        updated_at = ?
        WHERE id = ?`,
        input.readingStatus ?? existingCollection.readingStatus,
        input.rating !== undefined ? input.rating : existingCollection.rating ?? null,
        input.startedAt !== undefined ? input.startedAt : existingCollection.startedAt ?? null,
        input.completedAt !== undefined ? input.completedAt : existingCollection.completedAt ?? null,
        input.notes !== undefined ? input.notes : existingCollection.notes ?? null,
        updatedAt,
        id
);

    const updatedCollection = await this.getById(id);

    if (!updatedCollection) {
        throw new Error('Failed to retrieve the updated manga collection.');
    }

    return updatedCollection;
    },

  /**
   * READ
   * Retrieves an entry using its ID.
   */
  async getById(id: string): Promise<MangaCollection | null> {
    const database = await getDatabase();

    const row = await database.getFirstAsync<MangaCollectionRow>(
      `SELECT
        id,
        manga_id AS mangaId,
        reading_status AS readingStatus,
        rating,
        started_at AS startedAt,
        completed_at AS completedAt,
        notes,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM manga_collections
      WHERE id = ?`,
      id,
    );

    return row ? mapRow(row) : null;
  },

  /**
   * READ
   * Retrieves the personal tracking entry for a manga.
   */
  async getByMangaId(mangaId: string): Promise<MangaCollection | null> {
    const database = await getDatabase();

    const row = await database.getFirstAsync<MangaCollectionRow>(
      `SELECT
        id,
        manga_id AS mangaId,
        reading_status AS readingStatus,
        rating,
        started_at AS startedAt,
        completed_at AS completedAt,
        notes,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM manga_collections
      WHERE manga_id = ?`,
      mangaId,
    );

    return row ? mapRow(row) : null;
  },

  /**
   * READ
   * Retrieves all personal collection entries.
   */
  async getAll(): Promise<MangaCollection[]> {
    const database = await getDatabase();

    const rows = await database.getAllAsync<MangaCollectionRow>(
      `SELECT
        id,
        manga_id AS mangaId,
        reading_status AS readingStatus,
        rating,
        started_at AS startedAt,
        completed_at AS completedAt,
        notes,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM manga_collections
      ORDER BY created_at DESC`,
    );

    return rows.map(mapRow);
  },

    /**
   * DELETE
   * Removes an entry from the personal manga collection.
   */
  async delete(id: string): Promise<boolean> {
    const database = await getDatabase();

    const result = await database.runAsync(
      `DELETE FROM manga_collections
       WHERE id = ?`,
      id
    );

    return result.changes > 0;
  },
};
