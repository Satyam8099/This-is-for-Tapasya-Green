import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { SiteDataProvider } from "@/contexts/SiteDataContext";
import Home from "@/pages/Home";
import ProductPage from "@/pages/ProductPage";
import AboutPage from "@/pages/AboutPage";
import CapabilitiesPage from "@/pages/CapabilitiesPage";
import GlobalPage from "@/pages/GlobalPage";
import SparesPage from "@/pages/SparesPage";
import ContactPage from "@/pages/ContactPage";
import BlogPage from "@/pages/BlogPage";
import BlogPostPage from "@/pages/BlogPostPage";
import NewsPage from "@/pages/NewsPage";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminShell, { PermissionGate } from "@/pages/admin/AdminShell";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminEnquiries from "@/pages/admin/AdminEnquiries";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminRoles from "@/pages/admin/AdminRoles";
import AdminSettings from "@/pages/admin/AdminSettings";
import AdminBlog from "@/pages/admin/AdminBlog";
import AdminNews from "@/pages/admin/AdminNews";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminPages from "@/pages/admin/AdminPages";
import AdminMedia from "@/pages/admin/AdminMedia";

function App() {
  return (
    <AuthProvider>
      <SiteDataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/capabilities" element={<CapabilitiesPage />} />
            <Route path="/global" element={<GlobalPage />} />
            <Route path="/spares" element={<SparesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/news" element={<NewsPage />} />

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminShell />}>
              <Route index element={<PermissionGate anyPerms={["dashboard.view", "enquiries.view"]} redirectIfDenied><AdminDashboard /></PermissionGate>} />
              <Route path="enquiries" element={<PermissionGate anyPerms={["enquiries.view"]}><AdminEnquiries /></PermissionGate>} />
              <Route path="products" element={<PermissionGate anyPerms={["products.view"]}><AdminProducts /></PermissionGate>} />
              <Route path="blog" element={<PermissionGate anyPerms={["blog.view", "blog.draft", "blog.publish"]}><AdminBlog /></PermissionGate>} />
              <Route path="news" element={<PermissionGate anyPerms={["news.view"]}><AdminNews /></PermissionGate>} />
              <Route path="pages" element={<PermissionGate anyPerms={["pages.view"]}><AdminPages /></PermissionGate>} />
              <Route path="media" element={<PermissionGate anyPerms={["media.view"]}><AdminMedia /></PermissionGate>} />
              <Route path="roles" element={<PermissionGate adminOnly><AdminRoles /></PermissionGate>} />
              <Route path="users" element={<PermissionGate adminOnly><AdminUsers /></PermissionGate>} />
              <Route path="settings" element={<PermissionGate anyPerms={["settings.view", "settings.edit"]}><AdminSettings /></PermissionGate>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SiteDataProvider>
    </AuthProvider>
  );
}

export default App;
