import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import type { UploadedFile } from '../domain/ports/justification.repository';

/** Datos del archivo ya escrito, listos para persistir en la BD. */
export interface StoredFile {
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
}

/**
 * Almacenamiento de adjuntos en disco local. El directorio se configura con
 * `app.uploadDir` (variable `UPLOAD_DIR`, por defecto `./uploads`).
 */
@Injectable()
export class FileStorageService {
  private readonly uploadDir: string;

  constructor(private readonly config: ConfigService) {
    this.uploadDir = resolve(this.config.get<string>('app.uploadDir') ?? './uploads');
  }

  /** Escribe todos los archivos y devuelve sus metadatos. */
  async storeMany(files: UploadedFile[]): Promise<StoredFile[]> {
    return Promise.all(files.map((file) => this.store(file)));
  }

  /** Genera un nombre seguro y guarda el buffer del archivo. */
  async store(file: UploadedFile): Promise<StoredFile> {
    const safeOriginal = basename(file.originalname || 'archivo')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(-80) || 'archivo';
    const fileName = `${randomUUID()}-${safeOriginal}`;
    const filePath = resolve(this.uploadDir, fileName);

    await mkdir(this.uploadDir, { recursive: true });
    await writeFile(filePath, file.buffer);

    return {
      fileName,
      filePath,
      mimeType: file.mimetype,
      sizeBytes: file.size ?? file.buffer.length,
    };
  }

  /** Elimina un archivo escrito; tolera que ya no exista. */
  async remove(filePath: string): Promise<void> {
    try {
      await unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
}
