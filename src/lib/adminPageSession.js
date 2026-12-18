import "server-only";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/adminSecurity";

export async function adminPageSession() {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const result = await verifyAdminToken(token);
  if (!result.ok) return null;
  const { user, tenant } = result.payload.data;
  return {
    user: { full_name: user.full_name, email: user.email, role: user.role },
    tenant: { name: tenant?.name },
  };
}
