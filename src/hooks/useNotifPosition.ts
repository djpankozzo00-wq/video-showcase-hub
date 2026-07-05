import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type NotifPosition = {
  top: number;   // px offset from top
  side: "left" | "right";
  gap: number;   // px gap between stacked notifs
};

export const DEFAULT_NOTIF_POSITION: NotifPosition = {
  top: 96,
  side: "left",
  gap: 12,
};

const NOTIF_HEIGHT = 76; // altura aprox de cada card

const parsePos = (raw: string | null | undefined): NotifPosition => {
  if (!raw) return DEFAULT_NOTIF_POSITION;
  try {
    const p = JSON.parse(raw);
    return {
      top: typeof p.top === "number" ? p.top : DEFAULT_NOTIF_POSITION.top,
      side: p.side === "right" ? "right" : "left",
      gap: typeof p.gap === "number" ? p.gap : DEFAULT_NOTIF_POSITION.gap,
    };
  } catch {
    return DEFAULT_NOTIF_POSITION;
  }
};

export const useNotifPosition = () => {
  const [pos, setPos] = useState<NotifPosition>(DEFAULT_NOTIF_POSITION);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "notif_position")
      .maybeSingle()
      .then(({ data }: any) => {
        if (!cancelled && data?.value) setPos(parsePos(data.value));
      });

    const ch = supabase
      .channel("notif-position")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings", filter: "key=eq.notif_position" },
        (payload: any) => {
          const val = payload?.new?.value;
          setPos(parsePos(val));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, []);

  return pos;
};

// Estilo posicional para um slot (0,1,2,...) — empilha verticalmente
export const notifSlotStyle = (pos: NotifPosition, slot: number): React.CSSProperties => ({
  position: "fixed",
  top: pos.top + slot * (NOTIF_HEIGHT + pos.gap),
  [pos.side]: 0,
  zIndex: 50,
});
