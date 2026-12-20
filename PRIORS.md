# Subjective prior probabilities (pre-registration)

**Recorded:** 2026-12-20, 18:00 Europe/London (UTC+00:00)
**Recorded by:** Project owner (Jamie), via structured questionnaire
**Status at time of recording:** No project dataset downloaded, inspected or modelled. No model fitted.

## Disclosure

This is **not a fully blind forecast**. The project owner had already seen some preliminary electricity-access figures for Nigeria before recording these priors. Which figures they were was not specified at recording time.

## Estimates

| Event (by end of 2076) | Prior probability | Stated confidence |
|---|---|---|
| A: Nigeria reaches >= 99% population electricity access (WB EG.ELC.ACCS.ZS) | 30% | High |
| B: Nigerian households average >= 22 hours/day of electricity | 40% | High |
| A and B both happen | 30% | High |

## Owner's stated reasoning (verbatim)

> "Persistent governance concerns, corruption across government levels, recurring national grid failures, concerns about political continuity and public expenditure priorities."

## Coherence check (computed, not a judgement)

- P(A and B) <= min(P(A), P(B)) -> 30% <= 30%: **coherent**.
- Implied P(B | A) = 0.30 / 0.30 = **1.00**: the priors say that if Nigeria reaches 99% access, it will also have reliable supply.
- Implied P(A | B) = 0.30 / 0.40 = **0.75**.
- Implied P(B and not A) = 10%: reliable supply for those connected without near-universal access.

These figures are recorded unchanged. They will be compared with the model outputs in the final writeup.
