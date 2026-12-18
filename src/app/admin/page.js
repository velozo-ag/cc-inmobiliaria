import { redirect } from "next/navigation";
import { adminPageSession } from "@/lib/adminPageSession";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Panel de Administración",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  redirect((await adminPageSession()) ? "/admin/inmuebles" : "/login");
}
