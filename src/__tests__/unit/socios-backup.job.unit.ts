import {CronBindings, CronComponent} from '@loopback/cron';
import {expect} from '@loopback/testlab';
import {CoopeibmDataapiApplication} from '../..';
import {SociosBackupJob} from '../../jobs/socios-backup.job';
import {
  BackupConfig,
  BackupResult,
  SociosBackupService,
} from '../../services/socios-backup.service';

const CONFIG: BackupConfig = {
  enabled: true,
  cron: '0 0 */12 * * *',
  retentionDays: 45,
  database: 'socios-backups',
};

function givenApp(backup: Partial<BackupConfig>) {
  return new CoopeibmDataapiApplication({
    rest: {port: 0},
    backup,
  });
}

describe('SociosBackupJob', () => {
  const originalError = console.error;
  const originalLog = console.log;
  let errors: unknown[][];

  beforeEach(() => {
    errors = [];
    console.error = (...args: unknown[]) => errors.push(args);
    console.log = () => {};
  });
  afterEach(() => {
    console.error = originalError;
    console.log = originalLog;
  });

  it('runs on the default schedule: 00:00 and 12:00 of the server clock', () => {
    const job = new SociosBackupJob(
      {run: async () => ({})} as unknown as SociosBackupService,
      CONFIG,
    );
    const next = (job.nextDates(3) as Array<{toJSDate(): Date}>).map(d =>
      d.toJSDate(),
    );
    for (const date of next) {
      expect(date.getHours() % 12).to.equal(0);
      expect(date.getMinutes()).to.equal(0);
      expect(date.getSeconds()).to.equal(0);
    }
    expect(next[1].getTime() - next[0].getTime()).to.equal(12 * 3600 * 1000);
  });

  it('calls the backup on each tick and contains its failures', async () => {
    let runs = 0;
    const service = {
      run: async (): Promise<BackupResult> => {
        runs++;
        throw new Error('boom');
      },
    } as unknown as SociosBackupService;
    const job = new SociosBackupJob(service, CONFIG);
    job.fireOnTick();
    await new Promise(resolve => setImmediate(resolve));
    expect(runs).to.equal(1);
    expect(errors.flat().join(' ')).to.match(/unexpected error/);
  });

  it('is registered with the CronComponent when enabled', async () => {
    const app = givenApp({enabled: true});
    expect(app.isBound(CronBindings.COMPONENT)).to.be.true();
    const component = await app.get<CronComponent>(CronBindings.COMPONENT);
    expect(component).to.be.instanceOf(CronComponent);
    const jobs = app.findByTag({namespace: CronBindings.CRON_JOB_NAMESPACE});
    expect(jobs).to.have.length(1);
  });

  it('is not scheduled when disabled', () => {
    const app = givenApp({enabled: false});
    expect(app.isBound(CronBindings.COMPONENT)).to.be.false();
  });

  it('does not stop the app when BACKUP_CRON is invalid', () => {
    const app = givenApp({enabled: true, cron: 'every 12 hours'});
    expect(app.isBound(CronBindings.COMPONENT)).to.be.false();
    expect(errors.flat().join(' ')).to.match(/invalid BACKUP_CRON/);
  });
});
