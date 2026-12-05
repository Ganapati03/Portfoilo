import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ReactLenis } from "@studio-freight/react-lenis";
import Portfolio from "./pages/Portfolio";

// Lazy-load secondary and admin routes so they don't bloat the initial bundle
const PublicBlogPage = lazy(() => import("./pages/PublicBlogPage"));
const PublicServicesPage = lazy(() => import("./pages/PublicServicesPage"));
const PublicProjectsPage = lazy(() => import("./pages/PublicProjectsPage"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const RateWork = lazy(() => import("./pages/RateWork"));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const HeroPage = lazy(() => import("./pages/admin/HeroPage"));
const AboutPage = lazy(() => import("./pages/admin/AboutPage"));
const SkillsPage = lazy(() => import("./pages/admin/SkillsPage"));
const ProjectsPage = lazy(() => import("./pages/admin/ProjectsPage"));
const BlogPage = lazy(() => import("./pages/admin/BlogPage"));
const CertificationsPage = lazy(() => import("./pages/admin/CertificationsPage"));
const ExperiencePage = lazy(() => import("./pages/admin/ExperiencePage"));
const EducationPage = lazy(() => import("./pages/admin/EducationPage"));
const AIKnowledgePage = lazy(() => import("./pages/admin/AIKnowledgePage"));
const MessagesPage = lazy(() => import("./pages/admin/MessagesPage"));
const SettingsPage = lazy(() => import("./pages/admin/SettingsPage"));
const Analytics = lazy(() => import("./pages/Analytics"));
const ReviewsPage = lazy(() => import("./pages/admin/ReviewsPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
  </div>
);

const App = () => (
  <ReactLenis root>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Portfolio />} />
              <Route path="/blog" element={<PublicBlogPage />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/services" element={<PublicServicesPage />} />
              <Route path="/projects" element={<PublicProjectsPage />} />
              <Route path="/rate" element={<RateWork />} />
              <Route path="/reviews" element={<RateWork />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<Admin />}>
                <Route index element={<Dashboard />} />
                <Route path="hero" element={<HeroPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="skills" element={<SkillsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="blog" element={<BlogPage />} />
                <Route path="certifications" element={<CertificationsPage />} />
                <Route path="experience" element={<ExperiencePage />} />
                <Route path="education" element={<EducationPage />} />
                <Route path="ai-knowledge" element={<AIKnowledgePage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="reviews" element={<ReviewsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ReactLenis>
);

export default App;
