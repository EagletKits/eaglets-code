/-
  Why "every part of Eaglets Code 100 times faster" is impossible.

  A task takes `old` time now. Some of that is a floor we can't remove: Electron
  starting up, a "wait 1 second" block, the screen's refresh rate. However good
  our code gets, the new time is at least the floor.

  Times and sizes are whole numbers (milliseconds, kilobytes). "k times faster"
  means `k * new ≤ old`.

  Check it: `lean SpeedLimit.lean` (prints nothing but the axioms if it's right).
-/

/-- `new` is at least `k` times faster than `old`. -/
def Faster (k old new : Nat) : Prop := k * new ≤ old

/-- If k times the floor is already more than the old time, k times faster is impossible. -/
theorem floor_limits_speed {k old floor new : Nat}
    (cannot_beat_floor : floor ≤ new) (floor_too_big : old < k * floor) :
    ¬ Faster k old new := by
  intro h
  have : k * floor ≤ k * new := Nat.mul_le_mul_left k cannot_beat_floor
  exact absurd (Nat.lt_of_lt_of_le floor_too_big (Nat.le_trans this h)) (Nat.lt_irrefl old)

/-- One part that can't get k times faster is enough to sink "every part k times faster". -/
theorem one_part_is_enough {Part : Type} {k : Nat} {old new : Part → Nat}
    (p : Part) (h : ¬ Faster k (old p) (new p)) :
    ¬ ∀ q, Faster k (old q) (new q) :=
  fun all => h (all p)

/--
  Amdahl's law. Split a task into a part we can't change and a part we can.
  Even if the second part drops to zero, the total can't go below the first.
-/
theorem amdahl {k fixed ours ours' : Nat} (h : ours < (k - 1) * fixed) (hk : 0 < k) :
    ¬ Faster k (fixed + ours) (fixed + ours') := by
  apply floor_limits_speed (floor := fixed) (Nat.le_add_right _ _)
  have : k * fixed = (k - 1) * fixed + fixed := by
    obtain ⟨m, rfl⟩ : ∃ m, k = m + 1 := ⟨k - 1, (Nat.succ_pred_eq_of_pos hk).symm⟩
    simp [Nat.succ_mul]
  omega

/--
  A "wait" block. A correct program that waits `t` ms takes at least `t` ms, and
  takes `t + overhead` now. 100 times faster would need the overhead to be at
  least 99 times the wait itself.
-/
theorem wait_blocks {t overhead new : Nat} (correct : t ≤ new) (h : overhead < 99 * t) :
    ¬ Faster 100 (t + overhead) new :=
  floor_limits_speed correct (by omega)

/-! ## The measured numbers (Apple M2, 29 December 2026)

  Lean proves the reasoning. The floors below are measurements, and they assume
  the app stays an Electron app.
-/

/-- The four things a student waits for. -/
inductive Part | launch | download | waitBlock | screen

/-- Eaglets Code 1.2.0: launch (ms), Mac download (KB), a "wait 1 second" block (ms), one screen refresh (µs). -/
def v120 : Part → Nat
  | .launch => 1481
  | .download => 121407
  | .waitBlock => 1000
  | .screen => 16667

/--
  launch: the fastest of 7 launches of an empty Electron window.
  download: the 1.2.0 installer recompressed (91,845 KB) minus all of our own files (4,500 KB, counted uncompressed).
  waitBlock: one second is one second.
  screen: a 60 Hz screen can't show a second picture sooner.
-/
def floor : Part → Nat
  | .launch => 639
  | .download => 91845 - 4500
  | .waitBlock => 1000
  | .screen => 16667

/-- No version that respects the floors makes any of these 100 times faster. -/
theorem none_can_be_100x (new : Part → Nat) (h : ∀ p, floor p ≤ new p) :
    ∀ p, ¬ Faster 100 (v120 p) (new p) := by
  intro p
  exact floor_limits_speed (h p) (by cases p <;> decide)

/-- So "every part 100 times faster" is impossible. In fact not even 3 times is. -/
theorem not_every_part_100x (new : Part → Nat) (h : ∀ p, floor p ≤ new p) :
    ¬ ∀ p, Faster 100 (v120 p) (new p) :=
  one_part_is_enough .launch (none_can_be_100x new h .launch)

theorem launch_not_even_3x (new : Nat) (h : floor .launch ≤ new) : ¬ Faster 3 (v120 .launch) new :=
  floor_limits_speed h (by decide)

#print axioms not_every_part_100x
