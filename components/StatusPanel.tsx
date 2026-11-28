import Link from "next/link";
import { getI18n } from "@/lib/i18n";

export async function StatusPanel({ title, message }: { title: string; message: string }) {
  const { m } = await getI18n();
  return (
    <div className="status-panel">
      <h1>{title}</h1>
      <p>{message}</p>
      <Link className="button button-primary" href="/">{m.common.returnHome}</Link>
    </div>
  );
}
