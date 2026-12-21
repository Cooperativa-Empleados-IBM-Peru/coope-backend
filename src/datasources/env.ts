// Connection settings are read from environment variables so that no
// credentials are committed to the repository. In IBM Code Engine they are
// injected from the configmaps/secrets (see .github/workflows/deploy-code-engine.yml).
// Cloudant is accessed through the @ibm-cloud/cloudant SDK (not a LoopBack
// datasource). Use CLOUDANT_APIKEY (IAM, preferred) or CLOUDANT_USERNAME +
// CLOUDANT_PASSWORD (Basic). CLOUDANT_URL must be https://.
export const cloudantconfig = {
  url: process.env.CLOUDANT_URL,
  apikey: process.env.CLOUDANT_APIKEY,
  username: process.env.CLOUDANT_USERNAME,
  password: process.env.CLOUDANT_PASSWORD,
};

export const db2config = {
  name: process.env.DB2_NAME,
  connector: process.env.DB2_CONNECTOR,
  database: process.env.DB2_DATABASE,
  host: process.env.DB2_HOSTNAME,
  password: process.env.DB2_PASSWORD,
  port: Number(process.env.DB2_PORT ?? 50000),
  dsn: process.env.DB2_DSN,
  user: process.env.DB2_USERNAME,
  schema: process.env.DB2_SCHEMA,
};

const DEFAULT_BACKUP_CRON = '0 0 */12 * * *';
const DEFAULT_BACKUP_RETENTION_DAYS = 45;

function positiveInteger(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed > 0) return parsed;
  console.warn(`Invalid positive integer "${value}", using ${fallback}`);
  return fallback;
}

// Scheduled backup of COOPESOCIOS and USERSLOGIN to the Cloudant database
// socios-backups (created manually). BACKUP_CRON uses the 6-field cron
// syntax (with seconds) and the clock of the server running the task.
export const backupconfig = {
  enabled: process.env.BACKUP_ENABLED !== 'false',
  cron: process.env.BACKUP_CRON?.trim() || DEFAULT_BACKUP_CRON,
  retentionDays: positiveInteger(
    process.env.BACKUP_RETENTION_DAYS,
    DEFAULT_BACKUP_RETENTION_DAYS,
  ),
  database: 'socios-backups',
};
