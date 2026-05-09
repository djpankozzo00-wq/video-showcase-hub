import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { canShowFakeNotif, markFakeNotifShown, msUntilNextSlot } from "./fakeNotifQueue";

const WHATSAPP_URL = "https://wa.me/557799927624";

const FakeWhatsappNotifications = () => {
  const [visible, setVisible] = useState(false);
  const [key, setKey] = useState(0);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let hideTimeout: ReturnType<typeof setTimeout>;
    let primeira = true;

    const _mostrar = () => {
      setKey(Date.now());
      setVisible(true);
      markFakeNotifShown();
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => setVisible(false), 4000);
    };

    const mostrar = () => {
      if (canShowFakeNotif()) _mostrar();
      else {
        clearTimeout(timeout);
        timeout = setTimeout(_mostrar, msUntilNextSlot() + 200);
      }
    };

    const agendar = () => {
      const delay = primeira
        ? Math.floor(Math.random() * 5000) + 7000
        : Math.floor(Math.random() * (3600_000 - 3000)) + 3000;
      primeira = false;
      timeout = setTimeout(() => {
        mostrar();
        agendar();
      }, delay);
    };

    agendar();

    const channel = supabase
      .channel("fake-whatsapp-notifications")
      .on("broadcast", { event: "show" }, () => mostrar())
      .subscribe();

    return () => {
      clearTimeout(timeout);
      clearTimeout(hideTimeout);
      supabase.removeChannel(channel);
    };
  }, []);

  if (!visible) return null;

  return (
    <a
      key={key}
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-60 left-5 z-50 max-w-xs rounded-xl shadow-2xl p-3 flex items-start gap-3 animate-in slide-in-from-left-5 fade-in duration-300 border-2"
      style={{
        backgroundColor: "#25D366",
        borderColor: "#1ebe5d",
        color: "#fff",
      }}
    >
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
        <MessageCircle className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-white">DÚVIDAS?</p>
        <p className="text-sm font-semibold text-white">CHAME NO WHATSAPP</p>
        <p className="text-[10px] text-white/90 mt-0.5">Toque para falar conosco</p>
      </div>
    </a>
  );
};

export default FakeWhatsappNotifications;
