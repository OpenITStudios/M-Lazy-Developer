# Google Docs Formatting — Technical Documents

Use this reference only when the requested artifact is a native Google Doc or a document explicitly intended for Google Docs. The [Technical Document Standard](technical-documentation.md) owns writing, information architecture, evidence, visual identity and acceptance. This reference owns format-specific application. It creates no new Skill, workflow, renderer, source schema or permission.

## Page setup and styles

All Google Docs technical documents in this standard use **Pages mode**, never Pageless. Use A4 portrait and 2 cm margins on all sides as the baseline. For a justified landscape section or other explicitly required paper size, preserve Pages and confirm the applicable document contract. Do not change an existing document outside the authorized formatting scope. If a requested template conflicts with Pages, resolve the conflict with its owner; do not silently use Pageless.

Apply the Modern Technical Editorial character: white paper, navy headings, dark slate text and restrained accents. Preserve the shared language rules (ASD-STE100 principles adapted, not certified; ISO 24495-1 plain language). Do not reproduce web CSS or convert a document into a dashboard.

Set native Named Styles before formatting content. Use these defaults for new documents without an approved format-specific contract; do not use the editor's or connector's generic defaults in place of these values:

| Role | Native style / formatting | Size | Color |
| --- | --- | --- | --- |
| Document title | Title, bold | 28 pt | #17334D |
| Optional subtitle | Subtitle, regular | 12 pt | #526375 |
| Section | Heading 1, bold | 18 pt | #17334D |
| Subsection | Heading 2, bold | 14 pt | #17334D |
| Detail | Heading 3, bold | 12 pt | #17334D |
| Body | Normal text, regular | 11 pt | #243142 |
| Caption / secondary metadata | Normal text with consistent local formatting | 9 pt | #526375 |

Use Arial for prose; use an available monospace font only for exact code, paths and logs. Align prose left, use 1.3 line spacing and 6 pt after body paragraphs. Apply heading spacing through styles (before/after: H1 14/6 pt, H2 10/6 pt, H3 8/4 pt). Use the shared accent #245E89 for links, #DCE3EA for quiet borders and #F5F8FA for a subtle table-header fill when useful. Use semantic color only with explicit text. Keep essential warnings and instructions in readable body text, not tiny captions.

Preserve semantic heading levels and use the document outline; do not simulate headings by changing font size alone. Use a real Title, not Heading 1 as a cover substitute. Use native bullets, numbering, tables and links. Make a native table of contents only when navigation through a long document needs it. Use short labels and selective bold, not excessive emphasis or all-caps prose.

## Page flow and content fit

- Use paragraph spacing, alignment, margins and native list indents. Never insert repeated blank paragraphs, spaces or tabs to position content. Avoid decorative layout tables, floating text boxes, fixed-height rows and unnecessary section breaks.
- Keep headings with the next paragraph; enable widow/orphan prevention (Prevent single lines). Use Keep lines together for short units that must stay intact, not entire long sections. Use page breaks only when the reader benefits from a deliberate boundary. Let content flow across pages; do not shrink fonts, remove evidence or compress margins merely to meet a page count.
- Keep each finding and its essential evidence, impact and action together as far as practical. If a long finding spans pages, retain its identity and reading order. Keep a figure with its caption using an inline image in its own paragraph and Keep with next where supported; do not force a whole long finding onto one page.
- Use native tables only for comparable information. Allocate width by the contents within the printable area (about 17 cm for A4 portrait with 2 cm margins). Use concise column headings, readable padding and repeated header rows for multipage tables. Prevent inappropriate row splits where useful; permit splitting long rows when otherwise they cannot fit. Split an excessively wide table by topic or use labeled text; do not cut off text or reduce it to an unreadable size.
- Apply the shared [mandatory lossless attachment contract](technical-documentation.md#image-and-attachment-handling--mandatory-lossless). Insert optimized PNG copies only for new or replaced images, including photos, using verified decoded-pixel equality before insertion. Use native inline placement. Scale images to fit the content width with their aspect ratio intact. Keep evidence legible at normal reading size. Give informative images alt text or a nearby text equivalent, captions, and durable source references. Label synthetic or annotated evidence. Preserve material context and authorized access.
- Replace web disclosures with ordinary subsections or an explicitly useful appendix linked from the main text. Keep actions, risks and proof limits visible in the reading flow. Include a simple header/footer or native page numbers only where useful or required; do not add a decorative cover or large repeated banner.

## Native production and reuse

Use the existing Understand → Solve → Verify → Close SOP. Establish the reader task, source, requested artifact, destination and permission once. Choose the current authorized project template if applicable. For a generic document, copy the user-authorized Google Docs master reference when available, or apply the style baseline above to a new native document. The master is a formatting example, not a canonical content source. Replace illustrative text, findings, dates and evidence; do not carry them into a real report.

Use the actual available Google Docs editor or connector, not an assumed capability. When an API is used:

- Resolve the document and tab identity, current revision and relevant structure. Use native document/page and named-style updates (e.g., updateDocumentStyle, updateNamedStyle) instead of manually formatting every paragraph.
- Insert or edit content, apply paragraph roles and native lists/tables, then make only necessary local style adjustments. Batch compatible operations with correct UTF-16 ranges and account for changed indexes; guard edits against concurrent revisions where supported. Inspect actual returned structure before operations that depend on table cells or other generated ranges.
- Preserve existing tabs, comments, links, controls, images, unrelated content and access settings. Do not broaden sharing, replace an existing source document or create a redundant copy without authority. Keep private master links and project data out of the public standard. If native editing or the selected reference is unavailable, state the actual limit; do not claim that a Google Doc was created or formatted.

Google Docs API image insertion currently accepts PNG, JPEG and GIF with a size below 50 MB and at most 25 megapixels. This standard selects PNG; API acceptance of another format is not permission to use it. Check the actual available insertion tool and its limits. Use authorized image transport, not a public upload workaround for private evidence. If an exact PNG exceeds the supported limits, do not downscale or recompress with loss to force insertion; report the incompatibility and preserve the original. Native readback confirms the inserted object, not Google's internal encoding or storage size.

No HTML-to-Docs conversion engine is required. The shared standard governs meaning; native styles govern editable presentation.

## Format-specific Verify checks

Use the shared Content Review, Reader Review and Output Review; do not add another harness or a mandatory iteration count.

For Output Review, read back the actual document: Pages mode in applicable tabs, paper size, margins, named-style values, title and heading hierarchy, native lists/tables, figure/caption placement, source links and complete content. Check short and representative long/dense content, especially multi-page tables and large evidence images, when relevant. Inspect actual rendered pages or a matching PDF export to verify page breaks, widow/orphan behavior, table splits, clipping, image legibility and unnecessary whitespace. Compare the actual returned named styles and page properties to the approved baseline, including effective direct formatting of headings and ordinary prose; inspect deliberate caption, code, metadata and table exceptions separately. Check every affected tab and section override. For attachments, verify the optimized PNG before insertion and actual image object, placement, aspect ratio and readability after insertion; distinguish unknown internal encoding or storage from the verified input. Use the shared deterministic comparison procedure rather than assuming a successful write preserved styles. A connector readback verifies properties and structure, not rendered pagination. A PDF generated from another source does not prove Google Docs layout.

Correct only the material defects and repeat the affected checks. Do not claim visual, print or accessibility acceptance without matching observation. A native editable document is the requested deliverable; a PDF is optional verification or an explicitly requested export, not a replacement. Preserve local holds and the actual evidence boundary.

## Official platform references

- [Google Docs paragraph and font formatting](https://support.google.com/docs/answer/1663349)
- [Google Docs tables](https://support.google.com/docs/answer/1696711)
- [Google Docs API requests](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request)

These references describe platform capabilities, not proof of execution or approval.
