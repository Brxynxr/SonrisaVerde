const COP_PER_USDC = Number(import.meta.env.VITE_COP_PER_USDC || 4000);

export function formatCOP(amount: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUSDC(amountCop: number): string {
  const usdc = amountCop / COP_PER_USDC;
  return `${usdc.toFixed(2)} USDC`;
}

export function shortHash(hash?: string | null, head = 8, tail = 6): string {
  if (!hash) return "Pendiente";
  if (hash.length <= head + tail + 3) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function stellarExpertTxUrl(txHash?: string | null): string {
  if (!txHash) return "https://stellar.expert/explorer/testnet";
  return `https://stellar.expert/explorer/testnet/tx/${encodeURIComponent(txHash)}`;
}

export function stellarExpertAccountUrl(publicKey?: string | null): string {
  if (!publicKey) return "https://stellar.expert/explorer/testnet";
  return `https://stellar.expert/explorer/testnet/account/${encodeURIComponent(publicKey)}`;
}

export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
