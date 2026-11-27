// Inserire SOLO Project URL + publishable/anon key da Supabase > Project Settings > API.
// Questi due valori sono pubblici: l'accesso ai dati e' protetto dalla RLS nel database.
// MAI usare service_role, secret key o password qui.
window.PV_ATLAS_CONFIG = {
  supabaseUrl: "",
  supabasePublishableKey: ""
};
