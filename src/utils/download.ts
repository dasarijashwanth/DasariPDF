/**
 * Helper to download file in the browser
 */
export function downloadFile(content: Uint8Array | Blob | string, fileName: string, contentType: string) {
  const blob = content instanceof Blob ? content : new Blob([content as any], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
