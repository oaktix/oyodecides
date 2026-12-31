import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// A real Postgres in memory behind the few supabase-js calls the partner code makes, so tests run
// supabase/partner_integration.sql itself and never touch the live database.

export const pg = new PGlite();

export async function setUpDatabase(): Promise<void> {
  await pg.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE system_settings (key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE evidence_log (id BIGSERIAL, event TEXT, subject TEXT, actor JSONB, payload JSONB);
  `);
  const sql = readFileSync('supabase/partner_integration.sql', 'utf8');
  await pg.exec(sql);
  await pg.exec(sql); // must be safe to run again
}

type Row = Record<string, unknown>;
interface Reply { data: unknown; error: { message: string; code?: string } | null; count?: number }

const param = (v: unknown) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

class Query implements PromiseLike<Reply> {
  private verb: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private values: Row[] = [];
  private conflict: string | null = null;
  private filters: string[] = [];
  private params: unknown[] = [];
  private tail = '';
  private returning = false;
  private one: 'single' | 'maybe' | null = null;

  constructor(private table: string) {}

  select() { if (this.verb !== 'select') this.returning = true; return this; }
  insert(v: Row | Row[]) { this.verb = 'insert'; this.values = [v].flat(); return this; }
  upsert(v: Row | Row[], o: { onConflict: string }) { this.insert(v); this.conflict = o.onConflict; return this; }
  update(v: Row) { this.verb = 'update'; this.values = [v]; return this; }
  delete() { this.verb = 'delete'; return this; }
  private where(sql: string, v: unknown) { this.params.push(param(v)); this.filters.push(sql.replace('?', `$${this.params.length}`)); return this; }
  eq(c: string, v: unknown) { return this.where(`${c} = ?`, v); }
  neq(c: string, v: unknown) { return this.where(`${c} <> ?`, v); }
  gt(c: string, v: unknown) { return this.where(`${c} > ?`, v); }
  like(c: string, v: string) { return this.where(`${c} LIKE ?`, v); }
  in(c: string, v: unknown[]) { this.params.push(v); this.filters.push(`${c} = ANY($${this.params.length})`); return this; }
  order(c: string, o?: { ascending: boolean }) { this.tail += ` ORDER BY ${c} ${o?.ascending === false ? 'DESC' : 'ASC'}`; return this; }
  limit(n: number) { this.tail += ` LIMIT ${n}`; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }

  private async run(): Promise<Reply> {
    const args = [...this.params];
    const bind = (v: unknown) => { args.push(param(v)); return `$${args.length}`; };
    const where = this.filters.length ? ` WHERE ${this.filters.join(' AND ')}` : '';
    let sql: string;
    if (this.verb === 'insert') {
      const cols = Object.keys(this.values[0]);
      sql = `INSERT INTO ${this.table} (${cols.join(', ')}) VALUES ${this.values.map((r) => `(${cols.map((c) => bind(r[c])).join(', ')})`).join(', ')}`;
      if (this.conflict) sql += ` ON CONFLICT (${this.conflict}) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}`;
    } else if (this.verb === 'update') {
      sql = `UPDATE ${this.table} SET ${Object.entries(this.values[0]).map(([c, v]) => `${c} = ${bind(v)}`).join(', ')}${where}`;
    } else sql = this.verb === 'delete' ? `DELETE FROM ${this.table}${where}` : `SELECT * FROM ${this.table}${where}${this.tail}`;
    if (this.returning) sql += ' RETURNING *';
    try {
      const { rows } = await pg.query<Row>(sql, args);
      if (this.one === 'single' && rows.length !== 1) return { data: null, error: { message: 'Expected one row' } };
      return { data: this.one ? rows[0] ?? null : rows, error: null, count: rows.length };
    } catch (err) {
      return { data: null, error: { message: (err as Error).message, code: (err as { code?: string }).code } };
    }
  }

  then<A, B>(ok?: ((r: Reply) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, fail);
  }
}

export const fakeSupabase = {
  from: (table: string) => new Query(table),
  async rpc(name: string, args: Row): Promise<Reply> {
    try {
      const names = Object.keys(args);
      const { rows } = await pg.query<Row>(
        `SELECT * FROM ${name}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')})`,
        names.map((n) => param(args[n])),
      );
      return { data: rows, error: null };
    } catch (err) {
      return { data: null, error: { message: (err as Error).message } };
    }
  },
};
