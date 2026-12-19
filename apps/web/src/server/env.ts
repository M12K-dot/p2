import "server-only";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL requis"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  // 32 octets en base64 : chiffrement AES-256-GCM des secrets TOTP.
  TOTP_ENCRYPTION_KEY: z
    .string()
    .refine((v) => Buffer.from(v, "base64").length === 32, "TOTP_ENCRYPTION_KEY doit faire 32 octets (base64)"),
  // Sel pour hacher les adresses IP (journalisation sans stocker l'IP en clair).
  IP_HASH_SALT: z.string().min(16),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
});

export type Env = z.infer<typeof schema>;
let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
      throw new Error(`Configuration invalide : ${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}
