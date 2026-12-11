import guidelines from "../../CONTRIBUTING.md?raw";
export function GET() {
  return new Response(guidelines, {
    headers: { "Content-Type": "text/plain; charset=UTF-8" },
  });
}
