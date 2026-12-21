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
