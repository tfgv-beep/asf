import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/i18nContext";
import { useListLeads } from "@workspace/api-client-react";
import { useListPlannerTasks } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { format } from "date-fns";
import {
  TrendingUp, Target, Users, Calendar,
  CheckCircle2, Clock, AlertCircle, Flame
} from "lucide-react";
import { Link } from "wouter";

function getGreeting(t: (key: string) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t("home.greeting_morning");
  if (h < 17) return t("home.greeting_afternoon");
  return t("home.greeting_evening");
}

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.08, type: "spring", stiffness: 300, damping: 28 }
  }),
};

export function HomePage() {
  const { currentUser } = useAuth();
  const { t } = useI18n();
  const { data: leads = [], isLoading: leadsLoading } = useListLeads();
  const { data: tasks = [], isLoading: tasksLoading } = useListPlannerTasks();

  if (!currentUser) return null;

  const myLeads = leads.filter((l) => l.primarySalesId === currentUser.id);
  const activeLeads = myLeads.filter((l) => !["won", "lost"].includes(l.status));
  const wonLeads = myLeads.filter((l) => l.status === "won");
  const todayTasks = tasks.filter((task) => {
    if (!task.dueDate) return false;
    const d = new Date(task.dueDate);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });
  const pendingTasks = todayTasks.filter((t) => t.status !== "done");
  const overdueTasks = myLeads.filter((l) => {
    if (!l.deadline) return false;
    return new Date(l.deadline) < new Date() && !["won", "lost"].includes(l.status);
  });

  const kpis = [
    { label: t("home.my_leads"), value: activeLeads.length, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Won", value: wonLeads.length, icon: TrendingUp, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Overdue", value: overdueTasks.length, icon: AlertCircle, color: "text-red-500", bg: "bg-red-500/10" },
    { label: t("home.todays_tasks"), value: pendingTasks.length, icon: Target, color: "text-violet-500", bg: "bg-violet-500/10" },
  ];

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="text-3xl font-bold tracking-tight">
          {getGreeting(t)}, {currentUser.name.split(" ")[0]} 👋
        </h1>
        <p className="text-muted-foreground mt-1">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </motion.div>

      {/* KPI Floating Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <motion.div key={kpi.label} custom={i} initial="hidden" animate="visible" variants={cardVariants}>
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow cursor-default">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${kpi.bg} flex items-center justify-center shrink-0`}>
                  <kpi.icon className={`w-6 h-6 ${kpi.color}`} />
                </div>
                <div>
                  {leadsLoading || tasksLoading
                    ? <Skeleton className="h-7 w-10 mb-1" />
                    : <p className="text-2xl font-bold">{kpi.value}</p>
                  }
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Active Leads */}
        <motion.div custom={4} initial="hidden" animate="visible" variants={cardVariants}>
          <Card className="h-full">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">{t("home.my_leads")}</CardTitle>
              <Link href="/leads">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {leadsLoading
                ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)
                : activeLeads.length === 0
                  ? <div className="text-center py-8 text-muted-foreground text-sm">{t("common.empty")}</div>
                  : activeLeads.slice(0, 6).map((lead) => (
                    <Link key={lead.id} href={`/leads/${lead.id}`}>
                      <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer border border-transparent hover:border-border">
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{lead.name}</p>
                          <p className="text-xs text-muted-foreground">{lead.projectName ?? "No project"}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {lead.deadline && new Date(lead.deadline) < new Date() && (
                            <Flame className="w-3.5 h-3.5 text-red-500" />
                          )}
                          <StatusBadge status={lead.status} />
                        </div>
                      </div>
                    </Link>
                  ))
              }
            </CardContent>
          </Card>
        </motion.div>

        {/* Today's Tasks */}
        <motion.div custom={5} initial="hidden" animate="visible" variants={cardVariants}>
          <Card className="h-full">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">{t("home.todays_tasks")}</CardTitle>
              <Link href="/planner">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksLoading
                ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)
                : todayTasks.length === 0
                  ? <div className="text-center py-8 text-muted-foreground text-sm">No tasks for today</div>
                  : todayTasks.slice(0, 6).map((task) => (
                    <div key={task.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      {task.status === "done"
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        : <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                      }
                      <span className={`text-sm flex-1 truncate ${task.status === "done" ? "line-through text-muted-foreground" : ""}`}>
                        {task.title}
                      </span>
                      <Badge variant="outline" className="text-xs capitalize shrink-0">
                        {task.priority}
                      </Badge>
                    </div>
                  ))
              }
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
