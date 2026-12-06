import { redirect } from "next/navigation";

// Dashboard lama dipindahkan ke /dashboard (memakai API, bukan query langsung).
export default function AdminPage() {
  redirect("/dashboard");
}
