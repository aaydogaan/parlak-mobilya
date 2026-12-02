import { createFileRoute } from "@tanstack/react-router";
import { BizLedgerView } from "@/components/admin/BizLedgerView";

export const Route = createFileRoute("/admin/isletme/alacaklar")({
  component: () => <BizLedgerView type="receivable" />,
  head: () => ({
    meta: [
      { title: "Alacaklar - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});
