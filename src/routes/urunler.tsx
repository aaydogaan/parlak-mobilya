import { createFileRoute, redirect } from "@tanstack/react-router";

// Eski adres: kalıcı olarak Türkçe sayfaya yönlendirilir (kopya içerik oluşmasın).
export const Route = createFileRoute("/urunler")({
  beforeLoad: () => {
    throw redirect({ to: "/hizmetler", statusCode: 301 });
  },
  component: () => null,
});
