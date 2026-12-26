import type { Femme } from "#lib/server/femme/client.ts";
import type { User } from "#lib/server/femme/schemas.ts";

declare global {
  namespace App {
    interface Locals {
      femme: Femme;
      /** femme without the session, for answers that are kept and shown to others. */
      anonymous: Femme;
      /** Who is signed in, asked once per request. */
      getUser: () => Promise<User | null>;
      timeZone: string;
    }
  }
}

export {};
