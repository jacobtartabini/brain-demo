import type { Database } from "@/integrations/supabase/types";
import {
  DEMO_USER_ID,
  SEED_USER_POSTSCRIPT_AUTHOR_ID,
  SEED_USER_MICHAEL_ID,
  SEED_USER_SARAH_ID,
} from "./constants";

type Entry = Database["public"]["Tables"]["entries"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];
type File = Database["public"]["Tables"]["files"]["Row"];
type AccessLog = Database["public"]["Tables"]["entry_access_logs"]["Row"];
type EntrySave = Database["public"]["Tables"]["entry_saves"]["Row"];

export type DemoStoreData = {
  entries: Entry[];
  profiles: Profile[];
  categories: Category[];
  files: File[];
  entry_access_logs: AccessLog[];
  entry_saves: EntrySave[];
  fileBlobs: Record<string, string>;
};

const daysAgo = (n: number) =>
  new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();

const profiles: Profile[] = [
  {
    id: DEMO_USER_ID,
    full_name: "Demo user",
    avatar_url: null,
    user_role: "Professional",
    onboarding_completed: true,
    created_at: daysAgo(90),
    updated_at: daysAgo(1),
  },
  {
    id: SEED_USER_SARAH_ID,
    full_name: "Sarah Johnson",
    avatar_url: null,
    user_role: "Researcher",
    onboarding_completed: true,
    created_at: daysAgo(120),
    updated_at: daysAgo(5),
  },
  {
    id: SEED_USER_MICHAEL_ID,
    full_name: "Michael Chen",
    avatar_url: null,
    user_role: "Educator",
    onboarding_completed: true,
    created_at: daysAgo(100),
    updated_at: daysAgo(3),
  },
  {
    id: SEED_USER_POSTSCRIPT_AUTHOR_ID,
    full_name: "Jacob Tartabini",
    avatar_url: null,
    user_role: "Creative",
    onboarding_completed: true,
    created_at: daysAgo(200),
    updated_at: daysAgo(2),
  },
];

const categories: Category[] = [
  {
    id: "cat-demo-001",
    name: "Side Projects",
    creator_id: DEMO_USER_ID,
    created_at: daysAgo(30),
  },
  {
    id: "cat-demo-002",
    name: "Reading List",
    creator_id: DEMO_USER_ID,
    created_at: daysAgo(20),
  },
];

const entries: Entry[] = [
  // Demo user's pinned & favorite entries
  {
    id: "entry-demo-001",
    title: "Q2 Goals & OKRs",
    content:
      "<h2>Objectives</h2><ul><li>Ship Brain demo to production</li><li>Improve knowledge capture workflow</li><li>Read 6 books this quarter</li></ul><p><strong>Key result:</strong> Launch demo with full offline interactivity by June.</p>",
    entry_type: "General Note",
    creator_id: DEMO_USER_ID,
    is_favorite: true,
    is_pinned: true,
    is_public: false,
    is_postscript: false,
    password: null,
    share_id: "share-demo-001",
    save_count: 3,
    created_at: daysAgo(45),
    updated_at: daysAgo(1),
  },
  {
    id: "entry-demo-002",
    title: "Acme Corp — Company Overview",
    content:
      "<p><strong>Industry:</strong> B2B SaaS · Developer tools</p><p><strong>Stage:</strong> Series B · ~120 employees</p><p><strong>Why I'm tracking them:</strong> Potential partnership for knowledge-base integrations. Strong API culture.</p><h3>Key contacts</h3><p>See linked People entries.</p>",
    entry_type: "Company",
    creator_id: DEMO_USER_ID,
    is_favorite: true,
    is_pinned: true,
    is_public: true,
    is_postscript: false,
    password: null,
    share_id: "share-demo-002",
    save_count: 7,
    created_at: daysAgo(40),
    updated_at: daysAgo(2),
  },
  {
    id: "entry-demo-003",
    title: "Private Journal — Week 24",
    content:
      "<p>Reflections on balancing deep work with meetings. This week I blocked mornings for writing and it helped.</p><p>Grateful for: progress on the demo, a good coffee chat with Sarah, finishing <em>Thinking in Systems</em>.</p>",
    entry_type: "Reflection",
    creator_id: DEMO_USER_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: false,
    is_postscript: false,
    password: "demo123",
    share_id: "share-demo-003",
    save_count: 0,
    created_at: daysAgo(7),
    updated_at: daysAgo(3),
  },
  {
    id: "entry-demo-004",
    title: "Alex Rivera — VP Engineering",
    content:
      "<p><strong>Role:</strong> VP Engineering @ Acme Corp</p><p><strong>Met at:</strong> DevTools Summit, May 2026</p><p><strong>Notes:</strong> Interested in second-brain tooling for eng teams. Follow up in two weeks with demo link.</p>",
    entry_type: "Contact",
    creator_id: DEMO_USER_ID,
    is_favorite: true,
    is_pinned: false,
    is_public: false,
    is_postscript: false,
    password: null,
    share_id: "share-demo-004",
    save_count: 1,
    created_at: daysAgo(35),
    updated_at: daysAgo(4),
  },
  {
    id: "entry-demo-005",
    title: "Accelerator Application — Template",
    content:
      "<h2>One-liner</h2><p>Obsidian-style personal knowledge base with rich sharing and privacy controls.</p><h2>Problem</h2><p>Knowledge workers lose context across tools. Brain keeps notes, people, companies, and prep in one searchable place.</p><h2>Traction</h2><p>Demo with active testers exploring core workflows.</p>",
    entry_type: "Program",
    creator_id: DEMO_USER_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: false,
    is_postscript: false,
    password: null,
    share_id: "share-demo-005",
    save_count: 0,
    created_at: daysAgo(25),
    updated_at: daysAgo(5),
  },
  {
    id: "entry-demo-006",
    title: "Acme Corp — Interview Prep",
    content:
      "<h2>Role</h2><p>Staff Product Engineer</p><h2>Questions to ask</h2><ul><li>How does the team balance platform vs product work?</li><li>What does success look like in the first 90 days?</li></ul><h2>Stories to prepare</h2><ul><li>Led migration of monolith to modular services</li><li>Built internal docs tool adopted by 3 teams</li></ul>",
    entry_type: "Interview Prep",
    creator_id: DEMO_USER_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: false,
    is_postscript: false,
    password: null,
    share_id: "share-demo-006",
    save_count: 2,
    created_at: daysAgo(20),
    updated_at: daysAgo(6),
  },
  {
    id: "entry-demo-007",
    title: "Meeting Notes — Product Sync",
    content:
      "<p><strong>Attendees:</strong> Demo user, Alex, PM</p><p><strong>Decisions:</strong></p><ul><li>Demo mode ships first — no backend required</li><li>Shared notes discovery stays in v1</li><li>Postscript for curated community content</li></ul>",
    entry_type: "General Note",
    creator_id: DEMO_USER_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: false,
    is_postscript: false,
    password: null,
    share_id: "share-demo-007",
    save_count: 0,
    created_at: daysAgo(3),
    updated_at: daysAgo(1),
  },
  {
    id: "entry-demo-008",
    title: "Books to Read — Summer 2026",
    content:
      "<ol><li><em>The Mom Test</em> — Rob Fitzpatrick</li><li><em>Working in Public</em> — Nadia Eghbal</li><li><em>Shape Up</em> — Ryan Singer</li><li><em>Build</em> — Tony Fadell</li></ol>",
    entry_type: "General Note",
    creator_id: DEMO_USER_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: false,
    password: null,
    share_id: "share-demo-008",
    save_count: 12,
    created_at: daysAgo(15),
    updated_at: daysAgo(8),
  },
  // Public entries from other users (for Shared Notes page)
  {
    id: "entry-sarah-001",
    title: "Research Methods Cheat Sheet",
    content:
      "<h2>Qualitative</h2><ul><li>Interviews, ethnography, diary studies</li></ul><h2>Quantitative</h2><ul><li>Surveys, A/B tests, analytics</li></ul><p>Always triangulate — no single method tells the whole story.</p>",
    entry_type: "General Note",
    creator_id: SEED_USER_SARAH_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: false,
    password: null,
    share_id: "share-sarah-001",
    save_count: 24,
    created_at: daysAgo(50),
    updated_at: daysAgo(10),
  },
  {
    id: "entry-sarah-002",
    title: "Stanford HCI Lab — Program Notes",
    content:
      "<p>PhD program overview: 5-year track, emphasis on human-AI interaction. Faculty of interest: Prof. Nguyen (collaborative systems), Prof. Okonkwo (accessibility).</p>",
    entry_type: "Program",
    creator_id: SEED_USER_SARAH_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: false,
    password: null,
    share_id: "share-sarah-002",
    save_count: 8,
    created_at: daysAgo(60),
    updated_at: daysAgo(12),
  },
  {
    id: "entry-michael-001",
    title: "Lecture: Systems Thinking 101",
    content:
      "<p>Slides and talking points for intro lecture. Cover stocks & flows, feedback loops, and unintended consequences. Use the bathtub metaphor for accumulation.</p>",
    entry_type: "General Note",
    creator_id: SEED_USER_MICHAEL_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: false,
    password: "teach",
    share_id: "share-michael-001",
    save_count: 45,
    created_at: daysAgo(30),
    updated_at: daysAgo(7),
  },
  {
    id: "entry-michael-002",
    title: "Notion vs Obsidian — Comparison",
    content:
      "<table><tr><th></th><th>Notion</th><th>Obsidian</th></tr><tr><td>Storage</td><td>Cloud</td><td>Local-first</td></tr><tr><td>Collaboration</td><td>Strong</td><td>Limited</td></tr><tr><td>Linking</td><td>Basic</td><td>Excellent</td></tr></table>",
    entry_type: "General Note",
    creator_id: SEED_USER_MICHAEL_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: false,
    password: null,
    share_id: "share-michael-002",
    save_count: 31,
    created_at: daysAgo(22),
    updated_at: daysAgo(4),
  },
  // Postscript entries
  {
    id: "entry-ps-001",
    title: "Why We Built Brain",
    content:
      "<p>Teams lose context between docs, notes, and chat. Brain is one place for companies, people, prep, and reflections — with sharing when you want it and privacy when you don't.</p><p>This demo runs entirely in your browser. Edit anything. Clear storage and you're back to the starting dataset.</p>",
    entry_type: "Reflection",
    creator_id: SEED_USER_POSTSCRIPT_AUTHOR_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: true,
    password: null,
    share_id: "share-ps-001",
    save_count: 89,
    created_at: daysAgo(14),
    updated_at: daysAgo(2),
  },
  {
    id: "entry-ps-002",
    title: "The Case for Local-First Demos",
    content:
      "<p>Demos shouldn't need a backend. Seed data + localStorage gives visitors a real feel for the product without sign-up friction or polluting production data.</p><p>When storage clears, the world resets. Everyone gets the same starting point.</p>",
    entry_type: "General Note",
    creator_id: SEED_USER_POSTSCRIPT_AUTHOR_ID,
    is_favorite: false,
    is_pinned: false,
    is_public: true,
    is_postscript: true,
    password: null,
    share_id: "share-ps-002",
    save_count: 52,
    created_at: daysAgo(7),
    updated_at: daysAgo(1),
  },
];

const entry_access_logs: AccessLog[] = [
  {
    id: "log-001",
    entry_id: "entry-demo-002",
    accessed_by: SEED_USER_SARAH_ID,
    user_display_name: "sarah.j",
    accessed_at: daysAgo(2),
  },
  {
    id: "log-002",
    entry_id: "entry-demo-002",
    accessed_by: null,
    user_display_name: "Unknown",
    accessed_at: daysAgo(3),
  },
  {
    id: "log-003",
    entry_id: "entry-demo-008",
    accessed_by: SEED_USER_MICHAEL_ID,
    user_display_name: "m.chen",
    accessed_at: daysAgo(1),
  },
  {
    id: "log-004",
    entry_id: "entry-sarah-001",
    accessed_by: DEMO_USER_ID,
    user_display_name: "demo",
    accessed_at: daysAgo(0),
  },
];

const entry_saves: EntrySave[] = [
  {
    id: "save-001",
    entry_id: "entry-sarah-001",
    saved_by: DEMO_USER_ID,
    saved_at: daysAgo(5),
  },
];

export function createSeedData(): DemoStoreData {
  return {
    profiles: structuredClone(profiles),
    categories: structuredClone(categories),
    entries: structuredClone(entries),
    files: [],
    entry_access_logs: structuredClone(entry_access_logs),
    entry_saves: structuredClone(entry_saves),
    fileBlobs: {},
  };
}
