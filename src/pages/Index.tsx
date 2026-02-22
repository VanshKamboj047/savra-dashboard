import { useState, useMemo } from "react";
import { teacherData, getUniqueTeachers, type TeacherActivity } from "@/data/teacherData";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Users, BookOpen, ClipboardCheck, FileText, LayoutDashboard, ArrowLeft, Calendar } from "lucide-react";

const teachers = getUniqueTeachers();

function getWeeklyChartData(data: TeacherActivity[]) {
  const dayMap: Record<string, { date: string; "Lesson Plan": number; Quiz: number; "Question Paper": number }> = {};
  data.forEach((d) => {
    const date = d.created_at.split(" ")[0];
    if (!dayMap[date]) dayMap[date] = { date, "Lesson Plan": 0, Quiz: 0, "Question Paper": 0 };
    dayMap[date][d.activity_type]++;
  });
  return Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date));
}

function getStats(data: TeacherActivity[]) {
  let lessons = 0, quizzes = 0, papers = 0;
  data.forEach((d) => {
    if (d.activity_type === "Lesson Plan") lessons++;
    else if (d.activity_type === "Quiz") quizzes++;
    else papers++;
  });
  const teacherSet = new Set(data.map((d) => d.teacher_id));
  return { teachers: teacherSet.size, lessons, quizzes, papers, total: data.length };
}

function getTeacherBreakdown(data: TeacherActivity[]) {
  const map = new Map<string, { name: string; lessons: number; quizzes: number; papers: number; subjects: Set<string>; grades: Set<number> }>();
  data.forEach((d) => {
    if (!map.has(d.teacher_id)) map.set(d.teacher_id, { name: d.teacher_name, lessons: 0, quizzes: 0, papers: 0, subjects: new Set(), grades: new Set() });
    const t = map.get(d.teacher_id)!;
    if (d.activity_type === "Lesson Plan") t.lessons++;
    else if (d.activity_type === "Quiz") t.quizzes++;
    else t.papers++;
    t.subjects.add(d.subject);
    t.grades.add(d.grade);
  });
  return Array.from(map.values());
}

const Index = () => {
  const [activeTab, setActiveTab] = useState<"dashboard" | "teachers">("dashboard");
  const [selectedTeacher, setSelectedTeacher] = useState<string>("all");
  const [viewingTeacher, setViewingTeacher] = useState<string | null>(null);

  const filtered = useMemo(
    () => (selectedTeacher === "all" ? teacherData : teacherData.filter((d) => d.teacher_id === selectedTeacher)),
    [selectedTeacher]
  );

  const stats = useMemo(() => getStats(filtered), [filtered]);
  const chartData = useMemo(() => getWeeklyChartData(filtered), [filtered]);
  const breakdown = useMemo(() => getTeacherBreakdown(filtered), [filtered]);

  const teacherProfiles = useMemo(() => {
    const map = new Map<string, { id: string; name: string; lessons: number; quizzes: number; papers: number; subjects: Set<string>; grades: Set<number>; recentActivity: TeacherActivity[] }>();
    teacherData.forEach((d) => {
      if (!map.has(d.teacher_id)) map.set(d.teacher_id, { id: d.teacher_id, name: d.teacher_name, lessons: 0, quizzes: 0, papers: 0, subjects: new Set(), grades: new Set(), recentActivity: [] });
      const t = map.get(d.teacher_id)!;
      if (d.activity_type === "Lesson Plan") t.lessons++;
      else if (d.activity_type === "Quiz") t.quizzes++;
      else t.papers++;
      t.subjects.add(d.subject);
      t.grades.add(d.grade);
      t.recentActivity.push(d);
    });
    map.forEach((t) => t.recentActivity.sort((a, b) => b.created_at.localeCompare(a.created_at)));
    return Array.from(map.values());
  }, []);

  const selectedProfile = viewingTeacher ? teacherProfiles.find((t) => t.id === viewingTeacher) : null;

  const statCards = [
    { label: "Active Teachers", value: stats.teachers, icon: Users, color: "text-primary" },
    { label: "Lesson Plans", value: stats.lessons, icon: BookOpen, color: "text-[hsl(var(--chart-2))]" },
    { label: "Quizzes", value: stats.quizzes, icon: ClipboardCheck, color: "text-[hsl(var(--chart-3))]" },
    { label: "Question Papers", value: stats.papers, icon: FileText, color: "text-[hsl(var(--chart-4))]" },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-60 bg-[hsl(var(--sidebar-bg))] text-[hsl(var(--sidebar-fg))] flex flex-col p-6 shrink-0">
        <h1 className="text-xl font-bold text-primary-foreground tracking-tight mb-1">SAVRA</h1>
        <p className="text-xs text-[hsl(var(--sidebar-fg))] opacity-60 mb-8">Admin Companion</p>
        <nav className="flex flex-col gap-1">
          <button onClick={() => { setActiveTab("dashboard"); setViewingTeacher(null); }} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${activeTab === "dashboard" ? "bg-[hsl(var(--sidebar-active))] text-primary-foreground" : "hover:bg-[hsl(var(--sidebar-active)/0.15)]"}`}>
            <LayoutDashboard size={18} /> Dashboard
          </button>
          <button onClick={() => { setActiveTab("teachers"); setViewingTeacher(null); }} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${activeTab === "teachers" ? "bg-[hsl(var(--sidebar-active))] text-primary-foreground" : "hover:bg-[hsl(var(--sidebar-active)/0.15)]"}`}>
            <Users size={18} /> Teachers
          </button>
          <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[hsl(var(--sidebar-active)/0.15)] text-sm transition-colors">
            <FileText size={18} /> Reports
          </a>
        </nav>
        <div className="mt-auto pt-6 border-t border-[hsl(var(--sidebar-fg)/0.15)]">
          <p className="text-xs opacity-50">SCHOOL ADMIN</p>
          <p className="text-sm text-primary-foreground font-medium mt-1">Principal Admin</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">

          {/* ===== DASHBOARD TAB ===== */}
          {activeTab === "dashboard" && (
            <>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Teacher Insights</h2>
                  <p className="text-muted-foreground text-sm mt-1">See what's happening across your school</p>
                </div>
                <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
                  <SelectTrigger className="w-52">
                    <SelectValue placeholder="All Teachers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Teachers</SelectItem>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {statCards.map((s) => (
                  <Card key={s.label} className="shadow-sm">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{s.label}</span>
                        <s.icon size={18} className={s.color} />
                      </div>
                      <p className="text-3xl font-bold text-foreground">{s.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card className="shadow-sm mb-8">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Weekly Activity</CardTitle>
                  <p className="text-xs text-muted-foreground">Content creation trends</p>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} barGap={2}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="Lesson Plan" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Quiz" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Question Paper" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Teacher Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left">
                          <th className="py-3 pr-4 font-medium text-muted-foreground">Teacher</th>
                          <th className="py-3 pr-4 font-medium text-muted-foreground">Subject</th>
                          <th className="py-3 pr-4 font-medium text-muted-foreground">Grades</th>
                          <th className="py-3 pr-4 font-medium text-muted-foreground text-center">Lessons</th>
                          <th className="py-3 pr-4 font-medium text-muted-foreground text-center">Quizzes</th>
                          <th className="py-3 font-medium text-muted-foreground text-center">Papers</th>
                        </tr>
                      </thead>
                      <tbody>
                        {breakdown.map((t) => (
                          <tr key={t.name} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                            <td className="py-3 pr-4 font-medium text-foreground">{t.name}</td>
                            <td className="py-3 pr-4 text-muted-foreground">{Array.from(t.subjects).join(", ")}</td>
                            <td className="py-3 pr-4 text-muted-foreground">{Array.from(t.grades).sort().join(", ")}</td>
                            <td className="py-3 pr-4 text-center">{t.lessons}</td>
                            <td className="py-3 pr-4 text-center">{t.quizzes}</td>
                            <td className="py-3 text-center">{t.papers}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* ===== TEACHERS TAB ===== */}
          {activeTab === "teachers" && !viewingTeacher && (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-foreground">Teachers</h2>
                <p className="text-muted-foreground text-sm mt-1">Click on a teacher to view detailed analysis</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {teacherProfiles.map((t) => (
                  <Card key={t.id} className="shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => setViewingTeacher(t.id)}>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                          {t.name.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">{t.name}</p>
                          <p className="text-xs text-muted-foreground">{Array.from(t.subjects).join(", ")}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 mb-3 flex-wrap">
                        {Array.from(t.grades).sort().map((g) => (
                          <Badge key={g} variant="secondary" className="text-xs">Grade {g}</Badge>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="bg-muted rounded-lg p-2">
                          <p className="text-lg font-bold text-foreground">{t.lessons}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">Lessons</p>
                        </div>
                        <div className="bg-muted rounded-lg p-2">
                          <p className="text-lg font-bold text-foreground">{t.quizzes}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">Quizzes</p>
                        </div>
                        <div className="bg-muted rounded-lg p-2">
                          <p className="text-lg font-bold text-foreground">{t.papers}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">Papers</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}

          {/* ===== INDIVIDUAL TEACHER VIEW ===== */}
          {activeTab === "teachers" && viewingTeacher && selectedProfile && (
            <>
              <button onClick={() => setViewingTeacher(null)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
                <ArrowLeft size={16} /> Back to all teachers
              </button>

              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                  {selectedProfile.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-foreground">{selectedProfile.name}</h2>
                  <p className="text-muted-foreground text-sm">
                    {Array.from(selectedProfile.subjects).join(", ")} · Grades {Array.from(selectedProfile.grades).sort().join(", ")}
                  </p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <Card className="shadow-sm">
                  <CardContent className="p-5 text-center">
                    <BookOpen size={20} className="mx-auto mb-2 text-[hsl(var(--chart-1))]" />
                    <p className="text-3xl font-bold text-foreground">{selectedProfile.lessons}</p>
                    <p className="text-xs text-muted-foreground mt-1">Lesson Plans</p>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-5 text-center">
                    <ClipboardCheck size={20} className="mx-auto mb-2 text-[hsl(var(--chart-2))]" />
                    <p className="text-3xl font-bold text-foreground">{selectedProfile.quizzes}</p>
                    <p className="text-xs text-muted-foreground mt-1">Quizzes</p>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-5 text-center">
                    <FileText size={20} className="mx-auto mb-2 text-[hsl(var(--chart-3))]" />
                    <p className="text-3xl font-bold text-foreground">{selectedProfile.papers}</p>
                    <p className="text-xs text-muted-foreground mt-1">Question Papers</p>
                  </CardContent>
                </Card>
              </div>

              {/* Activity Chart for this teacher */}
              <Card className="shadow-sm mb-8">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Activity Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getWeeklyChartData(selectedProfile.recentActivity)} barGap={2}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="Lesson Plan" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Quiz" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Question Paper" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {selectedProfile.recentActivity.slice(0, 10).map((a, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${a.activity_type === "Lesson Plan" ? "bg-[hsl(var(--chart-1))]" : a.activity_type === "Quiz" ? "bg-[hsl(var(--chart-2))]" : "bg-[hsl(var(--chart-3))]"}`} />
                          <div>
                            <p className="text-sm font-medium text-foreground">{a.activity_type}</p>
                            <p className="text-xs text-muted-foreground">Grade {a.grade} · {a.subject}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar size={12} />
                          {a.created_at.split(" ")[0]}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

        </div>
      </main>
    </div>
  );
};

export default Index;
