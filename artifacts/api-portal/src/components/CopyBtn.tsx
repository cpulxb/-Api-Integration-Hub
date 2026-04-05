import { Check, Copy } from "lucide-react";
import { useApp } from "../contexts/AppContext";

interface CopyBtnProps {
  text: string;
  id: string;
  copied: string | null;
  copy: (t: string, k: string) => void;
  label?: string;
}

export function CopyBtn({ text, id, copied, copy, label = "" }: CopyBtnProps) {
  const { t } = useApp();
  const ok = copied === id;
  return (
    <button
      onClick={() => copy(text, id)}
      className={`copy-btn${ok ? " copied" : ""}`}
      aria-label={ok ? `${t.connection.copied} ${label}` : `${t.connection.copy} ${label}`}
    >
      {ok ? (
        <><Check size={12} strokeWidth={2.5} />{t.connection.copied}</>
      ) : (
        <><Copy size={12} strokeWidth={2} />{t.connection.copy}</>
      )}
    </button>
  );
}
