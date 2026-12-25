import type { KeyObject } from "node:crypto";
type Lie = { type?: string; challenge?: string; origin?: string; crossOrigin?: boolean; topOrigin?: string; rpId?: string; flags?: number; count?: number; id?: string; userHandle?: string | null; privateKey?: KeyObject; cose?: Map<number, unknown>; trailing?: Buffer };
export function cbor(v: unknown): Buffer;
export class Device {
  constructor(o: { origin: string; rpId?: string; kind?: "iphone" | "windows" });
  id: Buffer; count: number; privateKey: KeyObject; userHandle?: string; readonly flags: number;
  cose(): Map<number, unknown>;
  register(options: { challenge: string; user: { id: string } }, o?: Lie): { id: string; clientDataJSON: string; attestationObject: string; transports: string[] };
  sign(options: { challenge: string }, o?: Lie): { id: string; clientDataJSON: string; authenticatorData: string; signature: string; userHandle: string | null };
}
