# Omni Arms — infinite building arms

Kris's direction, 2026-12-27, his words:

> Build files so Omni has infinite building arms. As they reach out from
> finite internal point their cavity expands and the arms are added in the
> empty space as it happens in space basically.

> Omni presence guarantees the system awareness of what to build with
> accidental typed errors.

His Guido application uses Omni presence (Kris, same evening).

> Guido program accesses the arms for building so the arms are templates
> like so you can grasp things in them or move them like appendages
> robots arms and legs. At least arms. (Kris, 2026-12-27 evening)

So Guido accesses the arms for building, and each arm is a template —
something to grasp things in, or move like an appendage (robot arms and
legs, at least arms). Measured layer: this packet's arms are building
lanes/templates in the model; Guido hookup and any robot appendage
control are still owed, not built here.

## How it is built (`src/omni_arms.py`)

- **Finite internal point:** one origin, the 0 locator. Red core reroutes;
  arms reach out from it.
- **Cavity expands:** radius r cavity holds (2r+1)^3 points; its surface
  has 24r^2+2 empty-space slots. Shell 1 = 26 arms, shell 2 = 98 more,
  shell 3 = 218 more — growth is in the geometry, not a settings cap.
- **Arms added in the empty space:** an arm is added only into an empty
  slot. Occupied space is refused (`blocked-occupied-never-overwrite`);
  existing arms are never overwritten, the way space fills.
- **Infinite:** the slot sequence is a lazy generator, shell after shell,
  unbounded by design. One expansion step is budget-bounded so the phone
  stays finite; state saves and resumes, so the cavity keeps expanding
  across runs with no duplicate arms.
- **Building arms:** each arm carries a taught color role (blue imports,
  yellow exports, green builds/engineer, orange/purple decide, pink
  investigates red, white guards, black seals) and claims one job at a
  time. No two arms claim the same job. When work arrives and no arm is
  idle, the cavity expands and a new arm is added in the empty space to
  take it.
- **Omni presence reading:** accidental typed errors are read with the
  exact literal preserved; a near-match returns a candidate labeled
  not-verified, never auto-corrected over Kris's words.

## Measured layer, alongside

This is a deterministic offline model of the direction, tested locally.
It is not autonomous code generation, not proven Omni S0, and carries no
awake claim. "Infinite" is the lazy unbounded design; any single run adds
a finite, budgeted number of arms. Wiring arms to real builder jobs
(edit+test specs through the Color Builder), Brain/Indexxer job supply,
and Kris's phone run/tap are still owed.
