import { createBrowserClient } from "@supabase/ssr";
import { env } from "../env";

let client: ReturnType<typeof createBrowserClient> | undefined;

/** Cliente para componentes de cliente (browser). Só a chave anon. */
export function createClient() {
  client ??= createBrowserClient(env().SUPABASE_URL, env().SUPABASE_ANON_KEY);
  return client;
}
