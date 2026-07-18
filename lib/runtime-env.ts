export type RuntimeBindings = {
  DB?: D1Database;
  BUCKET?: R2Bucket;
  ADMIN_EMAIL?: string;
  EMAIL_WEBHOOK_URL?: string;
  EMAIL_WEBHOOK_TOKEN?: string;
};

let bindings: RuntimeBindings = {};

export function setRuntimeEnv(next: RuntimeBindings) {
  bindings = next;
}

export function getRuntimeEnv() {
  return bindings;
}
