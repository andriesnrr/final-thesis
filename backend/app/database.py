from supabase import create_client, Client
from app.config import settings

# Gunakan service_role key agar bisa bypass RLS untuk operasi server-side
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY,
)

def get_db() -> Client:
    return supabase
