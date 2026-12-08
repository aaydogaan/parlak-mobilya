import { createFileRoute, redirect } from "@tanstack/react-router";

// Eski adres: kalıcı olarak Türkçe sayfaya yönlendirilir (kopya içerik oluşmasın).
export const Route = createFileRoute("/privacy-policy")({
  beforeLoad: () => {
    throw redirect({ to: "/gizlilik-politikasi", statusCode: 301 });
  },
  component: () => null,
});
