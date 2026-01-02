import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  MessageSquare,
  LayoutDashboard,
  Search,
  Activity,
  ArrowRight,
  Sparkles,
  Database,
  TrendingUp,
  Clock,
} from "lucide-react";
import { listDashboards, getHealth, type DashboardMeta } from "@/lib/api";

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [recentDashboards, setRecentDashboards] = useState<DashboardMeta[]>([]);
  const [health, setHealth] = useState<{ status: string; version: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    listDashboards()
      .then((dashboards) => setRecentDashboards(dashboards.slice(0, 4)))
      .catch(console.error);

    getHealth()
      .then(setHealth)
      .catch(console.error);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate(`/ask?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      onNavigate("/ask");
    }
  };

  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Grid pattern */}
        <div className="absolute inset-0 bg-grid opacity-30" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20">
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium mb-8 stagger-item"
              style={{ animationDelay: "0ms" }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Natural Language Analytics
            </div>

            {/* Heading */}
            <h1
              className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 stagger-item"
              style={{ animationDelay: "50ms" }}
            >
              Ask your data{" "}
              <span className="text-gradient">anything</span>
            </h1>

            {/* Subheading */}
            <p
              className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 stagger-item"
              style={{ animationDelay: "100ms" }}
            >
              Transform complex questions into insights. LoreBI understands your business context
              and delivers answers in seconds.
            </p>

            {/* Search bar */}
            <form
              onSubmit={handleSearch}
              className="relative max-w-2xl mx-auto stagger-item"
              style={{ animationDelay: "150ms" }}
            >
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-accent/50 rounded-2xl blur opacity-30 group-hover:opacity-50 transition-opacity" />
                <div className="relative flex items-center bg-card border border-border rounded-xl overflow-hidden">
                  <Search className="absolute left-4 h-5 w-5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="What would you like to know about your data?"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 h-14 pl-12 pr-4 text-lg border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/60"
                  />
                  <Button
                    type="submit"
                    size="lg"
                    className="mr-2 rounded-lg px-6 shadow-lg shadow-primary/20"
                  >
                    Ask
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </form>

            {/* Quick suggestions */}
            <div
              className="flex flex-wrap justify-center gap-2 mt-6 stagger-item"
              style={{ animationDelay: "200ms" }}
            >
              <span className="text-sm text-muted-foreground">Try:</span>
              {[
                "Show all tables",
                "Top 10 customers",
                "Monthly trends",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setSearchQuery(suggestion);
                  }}
                  className="text-sm px-3 py-1 rounded-full bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard
            icon={<MessageSquare className="h-6 w-6" />}
            title="Natural Language Queries"
            description="Ask questions in plain English. No SQL required—we translate your intent into precise queries."
            onClick={() => onNavigate("/ask")}
            delay={0}
          />
          <FeatureCard
            icon={<LayoutDashboard className="h-6 w-6" />}
            title="Interactive Dashboards"
            description="Save and share your insights as beautiful, interactive visualizations."
            onClick={() => onNavigate("/dashboards")}
            delay={100}
          />
          <FeatureCard
            icon={<Database className="h-6 w-6" />}
            title="Universal Data Access"
            description="Connect to any data source. DuckDB powers lightning-fast analytics on any format."
            onClick={() => onNavigate("/ask")}
            delay={200}
          />
        </div>
      </section>

      {/* Recent Dashboards */}
      {recentDashboards.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-border/50">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold">Recent Dashboards</h2>
              <p className="text-muted-foreground mt-1">
                Pick up where you left off
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => onNavigate("/dashboards")}
              className="text-muted-foreground hover:text-foreground"
            >
              View all
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentDashboards.map((dashboard, i) => (
              <DashboardCard
                key={dashboard.name}
                dashboard={dashboard}
                onClick={() => onNavigate(`/dashboards/${dashboard.name}`)}
                delay={i * 50}
              />
            ))}
          </div>
        </section>
      )}

      {/* Status Footer */}
      {health && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  health.status === "healthy" ? "bg-green-500" : "bg-red-500"
                }`}
              />
              <span>System {health.status}</span>
            </div>
            <span className="text-border">|</span>
            <span>v{health.version}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  onClick,
  delay,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  delay: number;
}) {
  return (
    <Card
      className="group relative overflow-hidden cursor-pointer border-border/50 bg-card/50 backdrop-blur-sm hover:bg-card hover:border-border transition-all duration-300 stagger-item"
      style={{ animationDelay: `${delay}ms` }}
      onClick={onClick}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="relative p-6">
        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">
          {title}
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
        <div className="mt-4 flex items-center text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
          Get started
          <ArrowRight className="ml-1 h-4 w-4" />
        </div>
      </div>
    </Card>
  );
}

function DashboardCard({
  dashboard,
  onClick,
  delay,
}: {
  dashboard: DashboardMeta;
  onClick: () => void;
  delay: number;
}) {
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Card
      className="group cursor-pointer border-border/50 bg-card/50 backdrop-blur-sm hover:bg-card hover:border-primary/30 transition-all duration-300 stagger-item"
      style={{ animationDelay: `${delay}ms` }}
      onClick={onClick}
    >
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-chart-1/20 to-chart-2/20 flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-chart-1" />
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {formatDate(dashboard.modified || dashboard.created)}
          </div>
        </div>
        <h4 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
          {dashboard.title}
        </h4>
        {dashboard.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {dashboard.description}
          </p>
        )}
      </div>
    </Card>
  );
}
