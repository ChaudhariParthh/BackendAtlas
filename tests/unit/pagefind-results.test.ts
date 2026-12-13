import { expect, test } from "vitest";
import { searchDestination, type PagefindPage } from "../../src/lib/pagefind-results";

test("Pagefind falls back when section URLs do not match their indexed heading", () => {
  const page: PagefindPage = {
    url: "/guides/python-sqlite/",
    meta: { title: "Read SQLite records from Python" },
    excerpt: "Page excerpt",
    sub_results: [
      { url: "/guides/python-sqlite/#wrong", title: "Verify", excerpt: "Section", anchor: { id: "verify", element: "h2" } },
      { url: "/guides/another/#verify", title: "Verify", excerpt: "Section", anchor: { id: "verify", element: "h2" } },
      { url: "/guides/python-sqlite/#verify", title: "Verify", excerpt: "Section", anchor: { id: "verify", element: "div" } },
    ],
  };
  const origin = "https://backendatlas.test";
  expect(searchDestination(page, "verify", origin)).toEqual({
    href: origin + page.url, title: "", excerpt: "Page excerpt",
  });
  expect(searchDestination({ ...page, url: "javascript:alert(1)" }, "verify", origin)).toBeNull();
});
