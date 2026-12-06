# OpenITStudios Technical Document Standard

## Scope and ownership

Read this reference before drafting, revising, rendering or reviewing a standalone technical document, including HTML reports, PRDs, specifications, audits, guides, research and handoffs. The root Technical document gate makes this a required task-specific read, not an optional Skill selection. Do not load it for ordinary chat, routine source comments or unrelated work. Use the existing SOP and primary owner; this reference creates no new Skill, work lane, renderer or approval authority.

Preserve applicable project-owned content schemas, approved templates, renderers, evidence rules, accessibility requirements and delivery gates. Use the shared baseline for new documents without an established design contract and as review guidance for existing documents. An approved local visual contract is not automatically replaced. Resolve material conflicts with its owner before changing the output; separate design approval from write permission. Distinguish standalone documentation from a source-grounded preview of an implemented UI.

## Required application and format verification

Within Understand, identify the exact applicable standard, approved local contract or canonical reference and format before drafting; recover them from source in a new session, not from memory or the name of a template. If a required source is inaccessible, report the missing source; do not represent an improvised substitute as conforming. Reuse a still-valid read within the same acceptance unit. For a generic HTML document, start from the pinned reference stylesheet and reuse its actual CSS and component patterns rather than recreating the appearance from a description. For Google Docs, read the format reference and initialize native page settings and Named Styles before placing content. A formatting-only edit preserves existing content and authorized scope.

Within Verify, compare the actual final artifact/revision against the applicable contract. For generic HTML, compare the embedded reference stylesheet to the pinned source and inspect inline, additional or computed-style overrides; check real structure, links, offline behavior and applicable rendered layout separately. For Google Docs, compare actual native readback, not the write request: Pages, paper and margins, named font/size/color/weight, spacing, heading behavior and direct overrides. Inspect intentional local caption, code, metadata and table formatting rather than treating all overrides as errors. Use exact values for the baseline unless an applicable approved contract or explicitly authorized adaptation changes them. Record a material mismatch or unknown and correct only authorized deviations; a missing or ambiguous readback is not a match.

The canonical repository provides the narrow, dependency-free `tools/document-format-check.mjs` source comparator (HTML reference stylesheet and generic Google Docs properties). Retrieve it at the same pinned canonical revision when useful and run it on the actual artifact/readback using a permitted executor, or perform equivalent deterministic comparisons with available tools. It is not a portable runtime dependency, HTML parser, full accessibility/security validator, or page renderer. It returns mismatches, unknowns and review candidates; empty mismatches alone do not establish acceptance. Resolve review candidates using the actual approved format and component role. Preserve domain-owned renderers and validators, and apply the shared reader/content review. No new mandatory report, runner, duplicated schema or public upload of private document data is required.

At Close, only claim standard conformance for the scope actually checked and accepted. If a required check fails or cannot be performed, distinguish an unverified draft/limited delivery from a conforming final document; do not silently lower the requested acceptance. Correct and recheck affected material defects when authorized; otherwise report the blocker. A source-level style match is not visual, print, reader or accessibility proof.

## Reader first

Before drafting, identify the reader, the task or decision they must complete, the required format/language, authoritative inputs, material unknowns and the expected outcome. Put purpose and decision-critical information first, then the explanation needed to act, then supporting technical detail. Do not force a cover, dashboard, summary, table of contents, appendix or empty section onto a short document.

- Follow the existing [communication standard](user-facing-communication.md) and the central Technical English Convention (`docs/standards/technical-english-convention.md`). Use ASD-STE100 clarity principles (adapted, not certified) and ISO 24495-1 plain language: readers must find, understand and use relevant information. Use English for new repository technical artifacts unless the authorized audience or artifact language requires otherwise; set the actual document language. Preserve existing localized content, quotations, exact identifiers, versions, units and commands.
- Make headings informative, use ordered steps for sequential actions, tables for comparable structured values, and diagrams only when they clarify relationships. Keep paragraphs comfortably narrow; do not shrink text to fit a fixed page or card.
- Define each rule or fact once at its semantic owner; refer back where necessary. A short overview may summarize a detail without repeating its full content. Preserve every material requirement, condition, exception and evidence limitation under the existing evidence policy.
- Keep evidence adjacent to the finding, requirement or explanation it supports. Use descriptive captions, stable identifiers and durable source references. Distinguish observed, inferred, proposed, illustrative and unverified content. Never turn missing execution into PASS or a hypothesis into a confirmed cause.
- Separate reader actions and outcomes from internal implementation details. Disclose optional detail when helpful, but never hide required actions, risks, proof limits or acceptance criteria behind a disclosure.

## Technical writing

- Use familiar, concrete words and active voice when the actor matters. Prefer one main idea per sentence or paragraph; split long chains of conditions without losing their meaning. Use the same term for the same concept. Define unfamiliar terms once; do not replace established technical names with vague synonyms.
- State what happens, under which condition, and what the reader must do or verify. Use an imperative for instructions, `must` for obligations, `should` for recommendations, and `may` for permitted options. Do not change the force of an approved requirement or turn a possibility into a fact.
- Prefer specific headings and explicit quantities, units, conditions and actors. Avoid vague references such as "this issue" when several issues are possible. Use a clear antecedent, or repeat the exact term where necessary for understanding.
- Remove filler, duplicated explanations, unnecessary introductions and unsupported adjectives. Preserve exceptions, uncertainty and failure behavior. Do not impose an arbitrary sentence length or word count.

| Avoid | Prefer (illustrative only) |
| --- | --- |
| The system should function properly. | Reset capture progress to zero when a retry begins. |
| An issue was identified in the mechanism. | Capture progress does not reset after retry. |
| Further investigation may be necessary. | The root cause is not confirmed. |

Use the shorter wording only when it preserves the established evidence and requirement strength. The second example assumes an observed failure; use conditional wording for a hypothesis.

## Adaptive information structure

Choose only the sections needed by the reader; the sequence is a default, not a new semantic schema. Preserve established project structures and exact approved headings.

| Document purpose | Typical sequence |
| --- | --- |
| PRD | Overview → requirements → flow → specification → acceptance |
| Bug report | Problem and impact → expected/observed → evidence → reproduction → retest |
| Audit report | Conclusion and scope → findings → evidence and impact → recommendations/limits |
| Technical guide | Objective → prerequisites → steps → expected result → verification and recovery |
| Technical specification | Purpose → architecture/contract → behavior → constraints → acceptance |
| Progress report | Current status → completed → remaining/blockers → next action |
| Research report | Question → findings → comparison/trade-offs → conclusion → sources/limits |

Group content by reader task, not by the order in which the agent collected it: context → main information → supporting detail → action or decision, where applicable. The document must be understandable without prior chat. Include only applicable identity, scope, revision, status and source facts; do not invent missing metadata.

For repeated findings, keep each finding self-contained: identity, problem and impact, expected versus observed behavior or explicit proof limit, nearby evidence, and the applicable action or retest. Include prerequisites and outcomes in a procedure. A reader may follow a clear reference to a shared rule; do not copy the full rule into each finding. Do not separate screenshots or reproduction evidence merely for visual uniformity. Use internal navigation and stable section anchors when length warrants it. Order peer findings by decision relevance or verified severity, not arbitrary discovery order.

## Visual baseline — Modern Technical Editorial

Use a document-first layout: calm, neutral, legible and restrained. The central visual example is `docs/templates/technical-document.html` in [M-AgentSkill](https://github.com/OpenITStudios/M-AgentSkill). Use the exact canonical source revision for the current standard (the pinned repository HEAD, or the source commit in a verified adoption lock). Fetch that path at the commit rather than using an unrelated project template or unpinned screenshot. It is an illustrative reference, not a project schema or renderer. Reuse its CSS tokens and relevant component patterns; preserve the approved local contract when one exists. If the exact reference is inaccessible, use the portable baseline below and mark reference parity unverified. Do not claim that the example was loaded or matched.

| Element | Baseline for new standalone HTML |
| --- | --- |
| Surfaces | White paper `#ffffff`, light neutral canvas `#f3f5f7` |
| Text | `#243142`; headings `#17334d`; secondary text `#526375` |
| Accent and borders | `#245e89`; subtle borders `#dce3ea`; quiet surface `#f5f8fa` |
| Typography | Native system sans-serif; monospace only for code, paths and logs |
| Body | 16px / 1.6 as default; 15–16px / 1.5–1.65 for practical adaptations |
| Hierarchy | Title 1.9–2.625rem (responsive); section 1.45rem; subsection 1.125rem; caption 0.875rem; secondary metadata 0.8125–0.9375rem. Use relative sizes and clear weight/spacing; no decorative oversized headings. |
| Reading measure | Aim for 65–80 characters per line in prose; allow wider tables and diagrams |
| Spacing | 4/8px base; use consistent 4, 8, 12, 16, 24, 32, 48, 64px steps where appropriate |
| Layout | Natural vertical flow; responsive columns only when they help comparison |
| Status | Restrained semantic color with visible text; no color-only distinction |
| Components | Use the component selection below; keep typography, semantic color and spacing consistent. |

Use the smallest useful component. Avoid gratuitous gradients, emoji decoration, animations, repeated cards, decorative icon sets, nested containers and dashboard widgets. Do not add interactivity, dark mode, fixed page heights or persistent navigation unless it serves the reader or an approved contract. Avoid fixed-width layouts that clip data or require horizontal scrolling for normal prose.

## Component selection

| Component | Use when it makes the reader's task easier |
| --- | --- |
| Heading and paragraph | Explain context or a relationship; use ordinary text by default. |
| List / ordered steps | Present parallel facts / an actual sequence with expected outcomes. |
| Table | Compare structured values using distinct headers and explicit units; mark unknown values, not zero. |
| Flow diagram | Explain a real process or dependency; label decisions and provide a text equivalent. |
| Figure / caption | Show relevant evidence or an informative illustration next to the related text. |
| Code / log | Preserve exact commands, paths, syntax or diagnostic evidence in selectable text. |
| Note / warning | Add a material clarification / risk, limit or required precaution; do not use color alone. |
| Finding group | Keep a repeated issue and its evidence, impact and action together. |
| Disclosure / navigation | Reveal optional technical detail / navigate a long document; neither may hide required information. |

Use the fewest components that communicate the meaning. Prefer a sentence to a card or table when comparison is not needed. Do not place the same fact in several visual forms unless a useful summary or accessible equivalent requires it. Keep figures proportional to their relevance; provide a readable caption, informative alt text or nearby equivalent. For real screenshots, identify the affected artifact/revision, relevant state and evidence source when known; label annotations, redactions, synthetic examples and uncertainty. Do not crop away decisive context, fabricate evidence or expose private content. Preserve the original evidence and durable reference when an annotated copy is used.

## Image and attachment handling — mandatory lossless

Apply this section to all newly inserted or replaced image attachments in HTML and Google Docs, including screenshots, evidence, diagrams, pixel art, textures, photographs and renders. Do not alter an existing image outside the authorized edit scope. Preserve stricter project-owned media and delivery contracts; resolve an incompatible required format before changing it. Do not add a separate image engine, asset database or workflow.

**One source → verified lossless presentation copy → native embedding → actual output check.**

| Destination | Required image format |
| --- | --- |
| HTML raster image | Optimized PNG or true lossless WebP. Choose the smaller verified compatible result. |
| Google Docs raster image | Optimized PNG, including photographs and rendered diagrams. |
| HTML native vector diagram | Safe, self-contained SVG; preserve vector geometry and readable labels. |
| Original attachment | Preserve original bytes and format in the authorized source location. |

### Prepare once, before insertion

- Identify the actual source bytes, image type, dimensions, frame count, relevant color/bit depth, transparency and purpose. Use an existing authorized attachment rather than recapturing or generating evidence. Preserve the original, especially for QA and technical evidence; identify it by its existing reference or digest when material.
- Do not introduce lossy compression, near-lossless preprocessing, palette quantization that changes pixels, resolution reduction, upscaling, alpha removal or color-depth reduction to meet a size target. Scale the display box, not the encoded raster. Keep orientation, meaningful color profiles and pixel information. For a previously lossy source such as JPEG, preserve its original file and encode its available decoded pixels without additional loss; PNG or WebP cannot restore detail already lost. A required vector-to-PNG rendition for Docs is a presentation derivative, not a lossless replacement for the vector original. Choose a sufficient raster size once and check the result.
- Use available trusted image tools. For PNG, optimize lossless encoding/filtering without changing decoded samples. For WebP, explicitly enable lossless and exact preservation of RGB in fully transparent pixels (for example, cwebp with `-lossless -exact`); do not assume quality 100 or a WebP extension proves losslessness. Preserve applicable metadata or color interpretation; if unsupported, retain a compatible PNG or report the limitation. Strip only unnecessary private metadata from an authorized presentation copy when doing so does not alter meaning or color interpretation; preserve original evidence separately.
- Compare the actual encoded byte counts of compatible verified candidates. Reuse an already suitable source encoding when smaller; do not re-encode repeatedly. For HTML, choose the smaller valid PNG/WebP after considering the actual embedding cost. For Docs, use the smallest verified PNG among the bounded candidates. A typical 100–500 KB per image is a soft preference, never a limit that overrides fidelity. Stop when another encoding attempt is unlikely to change delivery materially. Lossless may be larger than a previously compressed source.
- Reuse the selected optimized bytes for repeated placements and compatible exports when practical. Identify byte-identical copies using a digest if needed. Avoid redundant placements and duplicate payloads where the existing renderer supports reuse; do not remove a necessary figure or add scripts, a store or remote dependencies solely to deduplicate. For HTML, optimize before base64 embedding; base64 adds approximately one third to raster byte size. For Google Docs, display resizing does not establish stored-byte savings.
- Keep necessary images local to the authorized artifact or native document. Use self-contained HTML image data and native inline images in Google Docs. Keep the figure, caption, evidence identity and associated finding together. Preserve aspect ratio and use a larger readable view or authorized reference to original evidence when small details cannot be read. Keep annotations or redactions as explicitly labeled derivatives with original evidence retained; do not describe their altered pixels as lossless equality with the original.
- Use bounded decoding and existing security/privacy rules; do not execute active SVG content, follow untrusted external references or publicly host a private attachment for insertion. If the source is animated, high-bit-depth, color-managed, unusually large, or otherwise cannot be represented faithfully in the required format, preserve it and report the specific incompatibility. Do not flatten animation, silently truncate samples, reduce resolution or substitute a lossy format. Resolve any material exception before claiming acceptance.

### Verify in the existing Document Quality Gate

For each distinct raster presentation copy, use the actual source and output bytes with a trusted decoder. Confirm the encoded format and explicit lossless mode where applicable, successful decoding, unchanged dimensions and exact decoded samples (including transparent RGB and alpha, at sufficient bit depth). Compare using a common equivalent channel representation without masking differences by reducing bit depth, discarding alpha or silently changing color space. Check orientation/color interpretation and any material metadata separately. For animated inputs, equivalent frames and timing are required if supported; otherwise report the limitation. Compare byte counts after encoding and retain the selected verified copy. A filename, MIME label, encoder option, file hash alone, or smaller size is not pixel-equivalence evidence. For an unchanged byte-identical compatible source, reuse identity rather than re-encode.

Inspect the final HTML or native document for required images, correct placement, intact aspect ratio, readable details/captions and no broken or unauthorized references. For HTML, check the embedded image decodes and corresponds to the selected copy; for Docs, check native insertion/readback and rendered placement when available. The pre-insertion lossless check does not establish the application's internal image encoding, final storage size or printed fidelity. If actual bytes, decoder, insertion or visual evidence are inaccessible, identify the missing check and do not claim full attachment acceptance. Correct only material deviations and repeat affected checks. Use the existing receipt when material; no separate mandatory manifest or report.

Implementation references: [WebP encoder options](https://developers.google.com/speed/webp/docs/cwebp) and [Google Docs API image insertion](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request). These are capability references, not execution evidence.

## HTML output contract

For a new standalone HTML deliverable without a stronger local format contract:

- Use a single self-contained `.html` file with UTF-8, document title, appropriate `lang`, viewport, inline CSS and embedded required local media. Avoid CDN, remote fonts, tracking, remote scripts and runtime framework dependencies. Ordinary outbound source hyperlinks may remain links; the core document must be readable offline. Do not unnecessarily embed private, oversized or redundant assets. Apply mandatory lossless image preparation and attachment verification above to every newly inserted or replaced image.
- Use semantic HTML: `main`, meaningful heading hierarchy, `section`/`article` where appropriate, ordered/unordered lists, `figure`/`figcaption`, table headers/captions and unique stable IDs. Keep material text in the DOM and logical reading order; no image-only text or canvas-only document. Preserve domain-owned IDs and machine data when required; do not introduce an extra canonical JSON schema solely for HTML.
- Use meaningful links, appropriate alt text for informative images, keyboard-operable controls and visible focus. Target WCAG 2.2 AA contrast for text (4.5:1 normal, 3:1 large), and relevant non-text contrast/reflow requirements; do not claim conformance without sufficient review. Use responsive images with preserved aspect ratio and a readable alternative for meaningful details. Let ordinary tables wrap; use a labeled, keyboard-accessible local scroll region only for a genuinely wide table or code block. Do not force the whole page to scroll horizontally. Respect user zoom and reduced-motion preferences where relevant; check narrow layouts at 320 CSS px or equivalent zoom for applicable reflow. Allow the WCAG two-dimensional content exception only for content that requires it.
- Use native HTML disclosures for optional detail where sufficient. No JavaScript by default; approved interactive reports may use the smallest necessary offline script. Preserve canonical facts separately from mutable tester/user state when the local contract requires it.
- Escape untrusted text and attribute values; restrict untrusted URLs, sanitize any allowed rich markup and avoid executable input. Do not embed secrets or private evidence outside the authorized audience. Do not permit active remote content merely because it appears in a source document.
- Include print styles when print is a relevant consumer; default to print-friendly A4 for standalone documents. Keep headings with following text, repeat table headers when supported, avoid clipped figures and expose material collapsed details in the print path. Do not force physical page breaks or fixed heights at the expense of meaning. Print-media emulation is not verified pagination.
- Where an existing canonical source/renderer governs delivery, regenerate from that owner rather than hand-editing derived HTML. Do not substitute a generic HTML document when the requested domain renderer is unavailable. Preserve project workflow and actual proof boundaries.

## Google Docs output contract

For native Google Docs, apply [Google Docs Formatting](google-docs-formatting.md) instead of the HTML-specific mechanics. Pages mode is mandatory; do not use Pageless. Use the same writing, structure, evidence, visual character and quality outcomes with native page styles and editable elements. Preserve any applicable project format and delivery contract; resolve conflicts before changing the artifact. Do not create an HTML-to-Docs conversion engine or a second acceptance process.

## Quality and completion

Use the existing Understand → Solve → Verify → Close acceptance contract. Mandatory outcomes are accurate and complete meaning, reader comprehension, consistent terminology and visual identity, accessible and safe delivery, and truthful proof. Adapt the number of sections, layout, components, density, navigation and interaction to the reader and authorized project contract. Review the following checks through three perspectives within Verify, not as separate workflow stages or a new test suite.

| Perspective | Acceptance |
| --- | --- |
| Content review | Facts, requirements, IDs, units, exceptions and evidence survive the projection; exclusions are justified, proof limits are visible, and no unverified claim becomes a fact. |
| Reader review | The intended reader can find the main answer, understand terms and dependencies, and identify or perform the next action without prior chat; remove filler and needless duplication, not material information. |
| Output review | Meaningful heading order, working navigation, consistent styles/components, authorized media and approved local contracts. Verify required image losslessness before insertion, actual byte sizes, evidence integrity and final image presence/readability when applicable. Check normal and long/dense content; no clipping, overlap or broken wrapping. Apply format-specific checks: HTML semantics, unique IDs, offline content, safe interpolation, relevant reflow (including 320 CSS px), zoom, keyboard, disclosures and local state; Google Docs native structure, Pages settings, editable elements and actual page flow. Check print pagination when applicable. |

Use the smallest representative artifact and relevant checks that can falsify the claim. Attempt the reader task using the document alone; for material defects, correct the responsible content or presentation owner and repeat affected checks. Stop when acceptance is met or the available proof boundary is reached; no fixed number of passes or cosmetic loop. Actual visual, browser, print and interaction acceptance require matching observations when claimed; do not infer them from CSS, markup, mockups or unexecuted tests. A source-only reader walkthrough is not measured reader comprehension. Follow local holds and do not dispatch CI or demand an unauthorized execution surface. Report missing proof near the affected claim.
