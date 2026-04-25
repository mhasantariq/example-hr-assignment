import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join } from 'path';
import { loadConfig } from '../config/app.config';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly db: Database.Database;

  constructor() {
    const dbPath = loadConfig().dbPath;
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    const schemaPath = join(process.cwd(), 'src', 'database', 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');
    this.db.exec(schema);
  }

  get connection(): Database.Database {
    return this.db;
  }

  onModuleDestroy(): void {
    this.db.close();
  }
}
