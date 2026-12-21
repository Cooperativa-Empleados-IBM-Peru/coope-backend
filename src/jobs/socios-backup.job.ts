import {inject} from '@loopback/core';
import {CronJob, cronJob} from '@loopback/cron';
import {
  BACKUP_CONFIG,
  BackupConfig,
  SOCIOS_BACKUP_SERVICE,
  SociosBackupService,
} from '../services/socios-backup.service';

/**
 * Runs the COOPESOCIOS/USERSLOGIN backup to Cloudant on the BACKUP_CRON
 * schedule. Started and stopped with the application by the CronComponent.
 */
@cronJob()
export class SociosBackupJob extends CronJob {
  constructor(
    @inject(SOCIOS_BACKUP_SERVICE) backup: SociosBackupService,
    @inject(BACKUP_CONFIG) config: BackupConfig,
  ) {
    super({
      name: 'socios-backup',
      cronTime: config.cron,
      onTick: () => {
        // run() never rejects; the catch is a last guard for the process
        backup.run().catch(err => {
          console.error('[backup] unexpected error:', err);
        });
      },
      start: false,
    });
  }
}
