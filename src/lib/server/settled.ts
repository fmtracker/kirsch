import { friendly } from "./errors.ts";
import { FemmeError } from "./femme/client.ts";

export type Settled<T> = { value: T; error: null } | { value: null; error: string };

/**
 * A block that streams in after its page. It never rejects, so one failure shows in its own block
 * and takes nothing else down.
 */
export function settled<T>(promise: Promise<T>): Promise<Settled<T>> {
  return promise.then(
    (value) => ({ value, error: null }),
    (error: unknown) => {
      if (!(error instanceof FemmeError)) console.error(error);
      return {
        value: null,
        error: error instanceof FemmeError ? friendly(error) : "Something broke on our side",
      };
    },
  );
}
