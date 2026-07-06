import { useEffect, useState } from "react";
import { Gift, X, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useWhatsappNumber } from "@/hooks/useWhatsappNumber";

const CouponButton = () => {
  const [enabled, setEnabled] = useState(false);
  const [value, setValue] = useState<number>(50);
  const [open, setOpen] = useState(false);
  const [noCoupon, setNoCoupon] = useState(false);
  const { waUrl } = useWhatsappNumber();

  const applyRow = (key: string, v: string) => {
    if (key === "coupon_enabled") setEnabled(v === "true");
    else if (key === "coupon_value") {
      const n = parseInt(v, 10);
      if (!isNaN(n)) setValue(n);
    }
  };

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["coupon_enabled", "coupon_value"])
      .then(({ data }) => (data ?? []).forEach((r: any) => applyRow(r.key, r.value)));

    const ch = supabase
      .channel("site-settings-coupon")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings" },
        (payload: any) => {
          const row = payload?.new ?? payload?.old;
          if (row?.key === "coupon_enabled" || row?.key === "coupon_value") applyRow(row.key, row.value);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const handleClick = () => {
    if (!enabled) {
      setNoCoupon(true);
      setTimeout(() => setNoCoupon(false), 3500);
      return;
    }
    setOpen(true);
  };

  return (
    <>
      {/* Floating coupon button — sits above whatsapp icon (bottom-5) */}
      <button
        type="button"
        onClick={handleClick}
        aria-label="Cupom premiado"
        className="fixed bottom-20 right-5 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform coupon-pulse"
        style={{
          background: "linear-gradient(135deg, #ffb400 0%, #ff5e00 100%)",
          boxShadow: "0 8px 24px rgba(255,120,0,0.55), 0 0 0 4px rgba(255,255,255,0.08)",
        }}
      >
        <Gift className="w-7 h-7 text-white drop-shadow" />
        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full border border-white">
          NEW
        </span>
      </button>

      {/* "Sem cupom" toast */}
      {noCoupon && (
        <div
          className="fixed bottom-36 right-5 z-[60] max-w-[260px] bg-black/90 text-white text-sm font-semibold rounded-xl px-4 py-3 shadow-2xl border border-white/10 animate-in fade-in slide-in-from-bottom-2"
        >
          😔 Sem cupons disponíveis no momento. Tente novamente mais tarde!
        </div>
      )}

      {/* Coupon modal */}
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 text-center"
            style={{
              background: "linear-gradient(160deg, #ffb400 0%, #ff5e00 100%)",
              color: "#fff",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center transition-colors"
              aria-label="Fechar"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            <div className="mx-auto w-16 h-16 rounded-full bg-white/25 flex items-center justify-center mb-3">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-extrabold uppercase tracking-wide">Cupom Premiado!</h3>
            <p className="text-sm text-white/90 mt-1">Você acabou de ganhar uma oferta especial 🎉</p>

            <div className="mt-5 rounded-2xl bg-white text-foreground p-5 border-4 border-dashed border-white/70">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-600">15 dias por apenas</p>
              <p className="text-5xl font-black text-orange-600 mt-1">R$ {value}</p>
              <p className="text-xs text-muted-foreground mt-2">Válido por tempo limitado</p>
            </div>

            <a
              href={`${waUrl}?text=${encodeURIComponent(`Olá! Quero resgatar meu cupom premiado de R$ ${value} — 15 dias.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center justify-center gap-2 w-full bg-black text-white font-bold py-3 rounded-xl hover:brightness-125 transition"
            >
              Resgatar no WhatsApp
            </a>
          </div>
        </div>
      )}
    </>
  );
};

export default CouponButton;
