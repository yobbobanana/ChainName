import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#34d399";

const ABI = [
  { name: "register", type: "function", stateMutability: "payable", inputs: [{ name: "name", type: "string" }, { name: "years", type: "uint256" }], outputs: [] },
  { name: "setResolver", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "target", type: "address" }], outputs: [] },
  { name: "transfer", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "to", type: "address" }], outputs: [] },
  { name: "resolve", type: "function", stateMutability: "view", inputs: [{ name: "name", type: "string" }], outputs: [{ type: "address" }] },
  { name: "getName", type: "function", stateMutability: "view", inputs: [{ name: "name", type: "string" }], outputs: [{ type: "tuple", components: [{ name: "owner", type: "address" }, { name: "resolver", type: "address" }, { name: "expiresAt", type: "uint256" }, { name: "registeredAt", type: "uint256" }] }] },
  { name: "getMyNames", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "string[]" }] },
  { name: "totalNames", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const YEAR_PRICE = "0.01";

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type NameRecord = { owner: string; resolver: string; expiresAt: bigint; registeredAt: bigint };

function NameCard({ name, onManage }: { name: string; onManage?: boolean }) {
  const { address } = useAccount();
  const [newResolver, setNewResolver] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getName", args: [name] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const rec = data as NameRecord;
  const expired = Date.now() / 1000 > Number(rec.expiresAt);
  const isOwner = address?.toLowerCase() === rec.owner.toLowerCase();
  return (
    <div style={{ ...s.card, opacity: expired ? 0.5 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: ACCENT }}>{name}.arc</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: expired ? "#1e2533" : "#15803d22", color: expired ? "#64748b" : "#4ade80" }}>{expired ? "Expired" : "Active"}</span>
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Owner: {rec.owner.slice(0, 14)}...</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Resolver: {rec.resolver === "0x0000000000000000000000000000000000000000" ? "Not set" : rec.resolver.slice(0, 14) + "..."}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: onManage && isOwner ? 12 : 0 }}>Expires: {new Date(Number(rec.expiresAt) * 1000).toLocaleDateString()}</div>
      {onManage && isOwner && !expired && (
        <div style={{ marginTop: 8 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input style={{ ...s.input, marginBottom: 0, flex: 1 }} value={newResolver} onChange={e => setNewResolver(e.target.value)} placeholder="Set resolver 0x..." />
            <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "setResolver", args: [name, newResolver as `0x${string}`] })} disabled={isPending || isLoading}>Set</button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input style={{ ...s.input, marginBottom: 0, flex: 1 }} value={transferTo} onChange={e => setTransferTo(e.target.value)} placeholder="Transfer to 0x..." />
            <button style={{ ...s.btn, background: "#374151", color: "#e2e8f0", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "transfer", args: [name, transferTo as `0x${string}`] })} disabled={isPending || isLoading}>Transfer</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"my" | "register" | "lookup">("my");
  const [regName, setRegName] = useState("");
  const [years, setYears] = useState("1");
  const [lookupName, setLookupName] = useState("");
  const [resolvedAddr, setResolvedAddr] = useState<string | null>(null);
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myNames } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyNames" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalNames" });
  const { data: resolved } = useReadContract({ address: ADDR, abi: ABI, functionName: "resolve", args: [lookupName] });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🌐 ChainName</div><div style={{ fontSize: 13, color: "#64748b" }}>ENS-like name registry on Arc • {total?.toString() ?? 0} names</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to claim your .arc name</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Names</button>
            <button style={s.tab(tab === "register")} onClick={() => setTab("register")}>Register</button>
            <button style={s.tab(tab === "lookup")} onClick={() => setTab("lookup")}>Lookup</button>
          </div>
          {tab === "my" && <div>{(myNames as string[])?.length ? (myNames as string[]).map((n, i) => <NameCard key={i} name={n} onManage />) : <div style={{ color: "#64748b", padding: 20 }}>You don't own any .arc names yet</div>}</div>}
          {tab === "register" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Register a .arc Name</div>
              <label style={s.label}>Name (no spaces, lowercase)</label>
              <div style={{ position: "relative" as const, marginBottom: 14 }}>
                <input style={{ ...s.input, marginBottom: 0, paddingRight: 50 }} value={regName} onChange={e => setRegName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} placeholder="yourname" />
                <span style={{ position: "absolute" as const, right: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b", fontSize: 13 }}>.arc</span>
              </div>
              <label style={s.label}>Registration Period</label>
              <select style={s.input} value={years} onChange={e => setYears(e.target.value)}>
                {[1, 2, 3, 5].map(y => <option key={y} value={y}>{y} year{y > 1 ? "s" : ""}</option>)}
              </select>
              <div style={{ fontSize: 13, color: ACCENT, marginBottom: 14 }}>Total cost: {(parseFloat(YEAR_PRICE) * parseInt(years)).toFixed(2)} ETH</div>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "register", args: [regName, BigInt(years)], value: parseEther((parseFloat(YEAR_PRICE) * parseInt(years)).toString()) })} disabled={isPending || confirming || !regName}>
                {isPending || confirming ? "Registering..." : `Register ${regName || "name"}.arc 🌐`}
              </button>
            </div>
          )}
          {tab === "lookup" && (
            <div>
              <div style={{ ...s.card, marginBottom: 16 }}>
                <label style={s.label}>Lookup a .arc name</label>
                <div style={{ position: "relative" as const }}>
                  <input style={{ ...s.input, marginBottom: 0, paddingRight: 50 }} value={lookupName} onChange={e => setLookupName(e.target.value.toLowerCase())} placeholder="name" />
                  <span style={{ position: "absolute" as const, right: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b", fontSize: 13 }}>.arc</span>
                </div>
                {resolved && resolved !== "0x0000000000000000000000000000000000000000" && (
                  <div style={{ marginTop: 8, fontSize: 13, color: ACCENT }}>Resolves to: {resolved as string}</div>
                )}
              </div>
              {lookupName && <NameCard name={lookupName} />}
            </div>
          )}
        </>
      )}
    </div>
  );
}
