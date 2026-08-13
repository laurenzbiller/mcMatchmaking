import { type Database } from 'better-sqlite3';
import sqlite from 'better-sqlite3';
import path from 'path';

export const db: Database = new sqlite(path.resolve('matchmaking.db'), {fileMustExist: true});
