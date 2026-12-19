import {
  getAddress,
  getNetwork,
  isConnected,
  requestAccess,
} from "@stellar/freighter-api";

export interface WalletState {
  installed: boolean;
  connected: boolean;
  publicKey: string | null;
  network: string | null;
  isTestnet: boolean;
  balanceXlm: string | null;
  error: string | null;
  demoMode: boolean;
}

const HORIZON_URL =
  import.meta.env.VITE_STELLAR_HORIZON_URL || "https://horizon-testnet.stellar.org";

export async function fetchTestnetXlmBalance(publicKey: string): Promise<string | null> {
  try {
    const res = await fetch(`${HORIZON_URL}/accounts/${publicKey}`);
    if (res.status === 404) return "0.00";
    if (!res.ok) return null;
    const data = await res.json();
    const native = (data.balances || []).find(
      (b: { asset_type: string; balance: string }) => b.asset_type === "native"
    );
    return native ? Number(native.balance).toFixed(2) : "0.00";
  } catch {
    return null;
  }
}

export async function connectStellarWallet(): Promise<WalletState> {
  try {
    const conn = await isConnected();
    if (!conn.isConnected) {
      return {
        installed: false,
        connected: false,
        publicKey: null,
        network: null,
        isTestnet: false,
        balanceXlm: null,
        error:
          "No detectamos Varial Wallet (Freighter) instalada en este navegador. Instálala en varialwallet.com o usa el Modo Demo Testnet.",
        demoMode: false,
      };
    }

    const access = await requestAccess();
    if (access.error) {
      return {
        installed: true,
        connected: false,
        publicKey: null,
        network: null,
        isTestnet: false,
        balanceXlm: null,
        error: `Acceso rechazado en la billetera: ${access.error}`,
        demoMode: false,
      };
    }

    const addrRes = await getAddress();
    const netRes = await getNetwork();
    const publicKey = addrRes.address || access.address || null;
    const network = netRes.network || "UNKNOWN";
    const isTestnet = network.toUpperCase().includes("TESTNET");
    const balanceXlm = publicKey && isTestnet ? await fetchTestnetXlmBalance(publicKey) : null;

    return {
      installed: true,
      connected: Boolean(publicKey),
      publicKey,
      network,
      isTestnet,
      balanceXlm,
      error: isTestnet
        ? null
        : `Tu billetera está en ${network}. Cambia a Stellar TESTNET antes de firmar.`,
      demoMode: false,
    };
  } catch (err) {
    return {
      installed: false,
      connected: false,
      publicKey: null,
      network: null,
      isTestnet: false,
      balanceXlm: null,
      error:
        err instanceof Error
          ? `No se pudo conectar con la billetera: ${err.message}`
          : "No se pudo conectar con Varial Wallet.",
      demoMode: false,
    };
  }
}

export async function fundWithFriendbot(publicKey: string): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`);
    if (!res.ok) {
      const text = await res.text();
      if (text.includes("createAccountAlreadyExist")) {
        return { ok: true, message: "Esta cuenta ya tiene fondos activos en Stellar Testnet." };
      }
      return { ok: false, message: "Friendbot no pudo fondear la cuenta ahora. Intenta nuevamente." };
    }
    return { ok: true, message: "Cuenta fondeada con 10,000 XLM de prueba en Stellar Testnet." };
  } catch {
    return { ok: false, message: "No se pudo conectar con Friendbot (revisa tu red)." };
  }
}

export function generateSimulatedTestnetHash(prefix: string): string {
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${prefix}_${rand}`.slice(0, 64);
}
