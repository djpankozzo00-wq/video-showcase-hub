import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const DEFAULT_NUMBER = "557799927624";

const sanitize = (n: string) => n.replace(/\D/g, "");

export const useWhatsappNumber = () => {
  const [number, setNumber] = useState<string>(DEFAULT_NUMBER);

  useEffect(() => {
    let active = true;
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_number")
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        const v = sanitize(data?.value ?? "");
        if (v) setNumber(v);
      });
    const channel = supabase
      .channel("site-settings-whatsapp")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings", filter: "key=eq.whatsapp_number" },
        (payload: any) => {
          const v = sanitize(payload?.new?.value ?? "");
          if (v) setNumber(v);
        }
      )
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { number, waUrl: `https://wa.me/${number}` };
};
