import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  LayoutDashboard,
  Search,
  Trash2,
  Clock,
  TrendingUp,
  ArrowRight,
  Plus,
  Sparkles,
} from "lucide-react";
import { listDashboards, deleteDashboard, type DashboardMeta } from "@/lib/api";
import { toast } from "sonner";

interface DashboardsPageProps {
  onNavigate: (path: string) => void;
}

export function DashboardsPage({ onNavigate }: DashboardsPageProps) {
  const [dashboards, setDashboards] = useState<DashboardMeta[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  const loadDashboards = async () => {
    setIsLoading(true);
    try {
      const data = await listDashboards();
      setDashboards(data);
    } catch (error) {
      toast.error("Failed to load dashboards");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboards();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteDashboard(deleteTarget);
      toast.success("Dashboard deleted");
      setDashboards((prev) => prev.filter((d) => d.name !== deleteTarget));
    } catch (error: any) {
      toast.error(error.message || "Failed to delete dashboard");
    } finally {
      setDeleteTarget(null);
    }
  };

  const filteredDashboards = dashboards.filter(
    (d) =>
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.description?.toLowerCase().includes(search.toLowerCase()) ||
      d.tags?.some((t) => t.toLowerCase().includes(search.toLowerCase()))
  );

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboards</h1>
          <p className="text-muted-foreground mt-1">
            Your saved visualizations and insights
          </p>
        </div>
        <Button onClick={() => onNavigate("/ask")} className="shadow-lg shadow-primary/20">
          <Plus className="h-4 w-4 mr-2" />
          Create Dashboard
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md mb-8">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search dashboards..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 bg-card/50 border-border/50"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card
              key={i}
              className="p-6 border-border/50 bg-card/50"
            >
              <div className="flex items-start gap-4">
                <Skeleton className="w-12 h-12 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : filteredDashboards.length === 0 ? (
        <EmptyState
          hasSearch={search.length > 0}
          hasDashboards={dashboards.length > 0}
          onNavigate={onNavigate}
          onClearSearch={() => setSearch("")}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDashboards.map((dashboard, i) => (
            <DashboardCard
              key={dashboard.name}
              dashboard={dashboard}
              formatDate={formatDate}
              onClick={() => onNavigate(`/dashboards/${dashboard.name}`)}
              onDelete={() => setDeleteTarget(dashboard.name)}
              delay={i * 50}
            />
          ))}
        </div>
      )}

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent
          className="bg-card border-border"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            deleteButtonRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Dashboard</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this dashboard? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border">Cancel</AlertDialogCancel>
            <AlertDialogAction
              ref={deleteButtonRef}
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyState({
  hasSearch,
  hasDashboards,
  onNavigate,
  onClearSearch,
}: {
  hasSearch: boolean;
  hasDashboards: boolean;
  onNavigate: (path: string) => void;
  onClearSearch: () => void;
}) {
  return (
    <Card className="border-border/50 bg-card/30 backdrop-blur-sm">
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-primary/10 rounded-2xl blur-xl" />
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-muted to-muted/80 flex items-center justify-center">
            <LayoutDashboard className="h-8 w-8 text-muted-foreground" />
          </div>
        </div>

        {hasSearch ? (
          <>
            <h3 className="text-xl font-semibold mb-2">No matching dashboards</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              No dashboards match your search criteria. Try a different search term.
            </p>
            <Button variant="outline" onClick={onClearSearch}>
              Clear search
            </Button>
          </>
        ) : (
          <>
            <h3 className="text-xl font-semibold mb-2">No dashboards yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              Create your first dashboard by asking questions and saving visualizations.
            </p>
            <Button onClick={() => onNavigate("/ask")} className="shadow-lg shadow-primary/20">
              <Sparkles className="h-4 w-4 mr-2" />
              Start Exploring
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

function DashboardCard({
  dashboard,
  formatDate,
  onClick,
  onDelete,
  delay,
}: {
  dashboard: DashboardMeta;
  formatDate: (date?: string) => string;
  onClick: () => void;
  onDelete: () => void;
  delay: number;
}) {
  return (
    <Card
      className="group relative overflow-hidden cursor-pointer border-border/50 bg-card/50 backdrop-blur-sm hover:bg-card hover:border-primary/30 transition-all duration-300 stagger-item"
      style={{ animationDelay: `${delay}ms` }}
      onClick={onClick}
    >
      {/* Hover gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="relative p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-chart-1/20 to-chart-3/20 flex items-center justify-center group-hover:scale-105 transition-transform">
            <TrendingUp className="h-6 w-6 text-chart-1" />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Title & Description */}
        <h3 className="font-semibold text-lg mb-1 line-clamp-1 group-hover:text-primary transition-colors">
          {dashboard.title}
        </h3>
        {dashboard.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {dashboard.description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-border/30">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {formatDate(dashboard.modified || dashboard.created)}
          </div>

          {dashboard.tags && dashboard.tags.length > 0 && (
            <div className="flex gap-1">
              {dashboard.tags.slice(0, 2).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="text-[10px] px-1.5 py-0 bg-muted/50"
                >
                  {tag}
                </Badge>
              ))}
              {dashboard.tags.length > 2 && (
                <Badge
                  variant="secondary"
                  className="text-[10px] px-1.5 py-0 bg-muted/50"
                >
                  +{dashboard.tags.length - 2}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* View indicator */}
        <div className="absolute bottom-5 right-5 flex items-center text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
          View
          <ArrowRight className="ml-1 h-3 w-3" />
        </div>
      </div>
    </Card>
  );
}
