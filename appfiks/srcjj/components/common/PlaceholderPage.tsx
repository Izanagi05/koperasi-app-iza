import { useLocation } from "react-router-dom";

export default function PlaceholderPage({ title }: { title: string }) {
  const { pathname } = useLocation();
  return (
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-gray-500">{pathname}</p>
      <p className="mt-4">Ini halaman {title}. Isi halaman menyusul.</p>
    </div>
  );
}
