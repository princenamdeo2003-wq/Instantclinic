import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchDoctors from "./tools/search-doctors";
import getDoctor from "./tools/get-doctor";
import listSpecialties from "./tools/list-specialties";
import listBlogPosts from "./tools/list-blog-posts";
import getBlogPost from "./tools/get-blog-post";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "instant-clinic-mcp",
  title: "Instant Clinic",
  version: "0.1.0",
  instructions:
    "Tools for Instant Clinic, an online doctor consultation platform. Use `search_doctors` to find verified doctors by specialty or city, `get_doctor` for a public profile, `list_specialties` to discover what's offered, and `list_blog_posts` / `get_blog_post` for health articles. Callers must sign in to Instant Clinic.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchDoctors, getDoctor, listSpecialties, listBlogPosts, getBlogPost],
});
