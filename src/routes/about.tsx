import { createFileRoute, redirect } from "@tanstack/react-router";

// Eski adres: kalıcı olarak Türkçe sayfaya yönlendirilir (kopya içerik oluşmasın).
export const Route = createFileRoute("/about")({
  beforeLoad: () => {
    throw redirect({ to: "/hakkimizda", statusCode: 301 });
  },
  component: () => null,
});
