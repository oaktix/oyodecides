/** Downloads a file made by the server. Returns an error message, or null when it was saved. */
export async function downloadFile(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return (await res.json().catch(() => null))?.error || 'The file could not be made. Please try again.';
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'download';
    const address = URL.createObjectURL(await res.blob());
    const link = document.createElement('a');
    link.href = address;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(address), 60_000);
    return null;
  } catch {
    return 'The download was interrupted. Check your connection and try again.';
  }
}
