import { DatasetProvider } from "@/lib/dataset-context";
import Sidebar from "@/components/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <DatasetProvider>{children}</DatasetProvider>
      </main>
    </div>
  );
}
