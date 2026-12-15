/**
 * Triggers a client-side download of text/CSV content using an in-memory Blob.
 */
export function downloadTextFile(
    filename: string,
    content: string,
    mimeType = "text/plain;charset=utf-8"
): void {
    const blob = new Blob([content], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
}

/**
 * Triggers a download for a static asset URL.
 */
export function downloadAssetUrl(url: string, filename: string): void {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
