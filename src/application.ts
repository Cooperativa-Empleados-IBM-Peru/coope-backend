import {BootMixin} from '@loopback/boot';
import {
  ApplicationConfig,
  BindingScope,
  createBindingFromClass,
} from '@loopback/core';
import {CronComponent, CronJob} from '@loopback/cron';
import {HealthComponent} from '@loopback/extension-health';
import {RepositoryMixin} from '@loopback/repository';
import {RestApplication} from '@loopback/rest';
import {CrudRestComponent} from '@loopback/rest-crud';
import {
  RestExplorerBindings,
  RestExplorerComponent,
} from '@loopback/rest-explorer';
import {ServiceMixin} from '@loopback/service-proxy';
import path from 'path';
import {backupconfig, cloudantconfig} from './datasources/env';
import {filterSanitizerInterceptor} from './interceptors/filter-sanitizer.interceptor';
import {SociosBackupJob} from './jobs/socios-backup.job';
import {MySequence} from './sequence';
import {
  CLOUDANT_CLIENT,
  CloudantClient,
  createCloudantApi,
} from './services/cloudant.service';
import {
  BACKUP_CONFIG,
  BackupConfig,
  SOCIOS_BACKUP_SERVICE,
  SociosBackupService,
} from './services/socios-backup.service';

export {ApplicationConfig};

export class CoopeibmDataapiApplication extends BootMixin(
  ServiceMixin(RepositoryMixin(RestApplication)),
) {
  constructor(options: ApplicationConfig = {}) {
    super(options);

    // Set up the custom sequence
    this.sequence(MySequence);

    // Reject filters (order/limit/skip) that could alter the SQL text
    this.interceptor(filterSanitizerInterceptor, {
      global: true,
      group: 'filterSanitizer',
    });

    // Cloudant access (credentials only live in this service)
    this.bind(CLOUDANT_CLIENT).to(
      new CloudantClient(createCloudantApi(cloudantconfig)),
    );

    // options.backup (tests) overrides the environment configuration
    this.setUpBackup({
      ...backupconfig,
      ...(options.backup as Partial<BackupConfig> | undefined),
    });

    // Set up default home page
    this.static('/', path.join(__dirname, '../public'));

    // Customize @loopback/rest-explorer configuration here
    this.configure(RestExplorerBindings.COMPONENT).to({
      path: '/explorer',
    });
    this.component(RestExplorerComponent);
    this.component(HealthComponent);

    this.projectRoot = __dirname;
    // Customize @loopback/boot Booter Conventions here
    this.bootOptions = {
      controllers: {
        // Customize ControllerBooter Conventions here
        dirs: ['controllers'],
        extensions: ['.controller.js'],
        nested: true,
      },
    };
    this.component(CrudRestComponent);
  }

  /**
   * Schedules the COOPESOCIOS/USERSLOGIN backup to Cloudant. An invalid
   * BACKUP_CRON only disables the backup, the API still starts.
   */
  private setUpBackup(config: BackupConfig): void {
    this.bind(BACKUP_CONFIG).to(config);
    this.bind(SOCIOS_BACKUP_SERVICE)
      .toClass(SociosBackupService)
      .inScope(BindingScope.SINGLETON);
    if (!config.enabled) {
      console.log('Backup to Cloudant is disabled (BACKUP_ENABLED=false)');
      return;
    }
    try {
      // Validates the expression without scheduling anything
      new CronJob({cronTime: config.cron, onTick: () => {}, start: false});
    } catch (err) {
      console.error(
        `Backup to Cloudant is disabled: invalid BACKUP_CRON "${config.cron}":`,
        (err as Error).message,
      );
      return;
    }
    this.component(CronComponent);
    this.add(createBindingFromClass(SociosBackupJob));
    console.log(
      `Backup to Cloudant scheduled: "${config.cron}", ` +
        `keeping ${config.retentionDays} days`,
    );
  }
}
