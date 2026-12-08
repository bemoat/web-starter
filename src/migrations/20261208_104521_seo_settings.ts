import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`seo_settings\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`site_title\` text,
    \`meta_description\` text,
    \`updated_at\` text,
    \`created_at\` text
  );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`seo_settings\`;`)
}
