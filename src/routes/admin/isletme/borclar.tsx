import { createFileRoute } from "@tanstack/react-router";
import { BizLedgerView } from "@/components/admin/BizLedgerView";

export const Route = createFileRoute("/admin/isletme/borclar")({
  component: () => <BizLedgerView type="payable" />,
  head: () => ({
    meta: [
      { title: "Borçlar - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});
