export const MAX_UPLOAD = 5 * 1024 * 1024;

export async function uploadEvidence(file: File, token: string | null) {
  if (file.size > MAX_UPLOAD) throw new Error("too_large");
  const res = await fetch("/rt/evidence", { method: "POST", headers: { authorization: `Bearer ${token ?? ""}` }, body: file });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? String(res.status));
}
