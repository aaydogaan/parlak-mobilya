import { createFileRoute, redirect } from "@tanstack/react-router";

// Eski adres: kalıcı olarak Türkçe sayfaya yönlendirilir (kopya içerik oluşmasın).
export const Route = createFileRoute("/contact")({
  beforeLoad: () => {
    throw redirect({ to: "/iletisim", statusCode: 301 });
  },
  component: () => null,
});
