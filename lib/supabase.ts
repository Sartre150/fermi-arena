import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Exportamos esta variable para poder usarla en cualquier parte del proyecto
export const supabase = createClient(supabaseUrl, supabaseAnonKey)