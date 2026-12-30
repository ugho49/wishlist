/** What search engines read about the page, in the words of schema.org. Always built from what the page shows. */
export const StructuredData = ({ data }: { data: Record<string, unknown> }) => (
  // Rendered in place: they read it anywhere in the page, <head> adds nothing
  <script type="application/ld+json">
    {JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}
  </script>
);
