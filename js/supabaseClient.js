
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://tvxnbqknclxncbcjfnma.supabase.co";

const SUPABASE_KEY = "sb_publishable_7duqHHcACC_-AJj3mMEeyA_jSx0PlHM";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
