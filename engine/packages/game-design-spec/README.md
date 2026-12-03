# Game Design

Typed contracts for explicit map/mode intended gameplay.

This package does not infer design from map implementation. Reconstruction belongs to `gameplay-intent`; Minecraft facts belong to `knowledge`; implementation safety requirements belong to `engine/contracts/engineering`.


## Compiler boundary

Game Design may declare design-owned constraints. The deterministic compiler never invents defaults.

Inventory/spatial contracts can be emitted when their design rules are explicit. Combat/economy currently also contain engineering-owned safety fields in their runtime contract shapes, so the compiler records design constraints but intentionally leaves the full runtime contract unresolved until Engineering Contract input is composed.

## Approved selected-map input

`bindApprovedGameDesign()` in `src/load.ts` binds exact approved GameDesignSpec JSON bytes and selected intent-rule IDs to the selected map SHA-256 using operator-attested approval. It returns only those rules with their JSON pointers and `NOT_EVALUATED` coverage. It neither parses external PRD prose nor grants implementation or defect proof. See the [Authority Model](../../../docs/system/authority-model.md#approved-design-binding-for-chatgpt-source-review).
