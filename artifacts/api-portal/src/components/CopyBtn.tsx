import { Check, Copy } from "lucide-react";

interface CopyBtnProps {
  text: string;
  id: string;
  copied: string | null;
  copy: (t: string, k: string) => void;
  label?: string;
}

export function CopyBtn({ text, id, copied, copy, label = "内容" }: CopyBtnProps) {
  const ok = copied === id;
  return (
    <button
      onClick={() => copy(text, id)}
      className={`copy-btn${ok ? " copied" : ""}`}
      aria-label={ok ? `已复制 ${label}` : `复制 ${label}`}
    >
      {ok ? (
        <><Check size={12} strokeWidth={2.5} />已复制</>
      ) : (
        <><Copy size={12} strokeWidth={2} />复制</>
      )}
    </button>
  );
}
