import { supabase } from "./supabaseClient.js";

const { data, error } = await supabase.auth.getSession();

if (error) {
    console.error("Koneksi gagal:", error.message);
} else {
    console.log("Supabase berhasil terhubung!");
    console.log("Session:", data.session);
}