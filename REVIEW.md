# Review guide for release and replay evidence

When a change touches a check that proves which build is deployed or which replay engine produced a receipt, confirm the expected identity still comes from the caller. Compare the observed value with that identity even when its format is valid. A different commit can serve identical HTML bytes, and two replay engines at the same commit can differ in card data or proposal seals.

A finding should name the changed comparison and the wrong evidence it would now accept. Accept a refactor that preserves which inputs pass and fail.
