# How a camp learns

New worlds now use [adaptive culture](adaptation.md). This page describes the earlier open culture baseline, still used in arm A of the [200-year experiment](generations/README.md).

Open **Watch** and use **Changes → Find the next invention**. Follow the first recorded trial that improved someone's design. The **Inventions** panel shows the operations, earlier designs, benefits, first lesson and surviving practitioners. A camp's **Signals and speakers** list counts living residents who associate the same sound with the same situation.

## Tools

A resident gains experience by working. With spare energy, wood and a lit hearth, they can choose an experiment over other work. Each trial consumes a unit of wood, seven energy points and accumulated practice. The simulator still scores competing actions with seeded variation. Once work begins, the outcome follows from the material model.

[Five operations](../src/craft.js) change properties such as mass, strength, curvature, flexibility and coverage. Order matters. Residents try extensions to their own best design, borrow steps from other familiar tasks and try combining a previously unsuccessful step with a new one. Longer sequences require more practice. Each design is identified by its task and ordered operations. Acceptance requires a higher score than the user's existing approach. No scheduled unlocks or per-invention success rolls are used.

For example, one resident on island 731 used a split, bent and tapered piece of wood for fishing. The procedure changed the skill term in an actual fishing attempt. The river still needed fish and the person still had to reach it. This small improvement counts separately from the other fishing variants. The model does not assign historical artifact names or infer archaeological dates.

The island archive records first observations. Only personal knowledge affects work. Someone nearby can learn by repeatedly observing a practitioner after separate uses. Longer designs require more demonstrations. The process can cross camps or disappear from practice. The retained count includes older versions still remembered even if their makers now prefer another design.

## Signals

Residents begin with empty vocabularies. [A visible activity, load or demonstrated operation](../src/signals.js) provides a context. After repeated exposure a resident can coin a form from the voice bank. A listener accumulates evidence for it. A competing form needs more evidence to displace an established one. Known components can be combined in a two-part expression. Residents with a shared hunting signal can coordinate. Recognition of a gathering signal can convey a remembered patch.

The observer sees labels for the situations. The model supplies those cues and their order. Listeners perceive the same cues as speakers. Recognition means the listener already associated the same form with that cue. It does not test whether a listener could infer intent from sound alone. This is a model of local conventions and simple combinations, without syntax, abstract concepts or a reconstruction of prehistoric speech.

## Scope and reproducibility

New Watch worlds, wizard worlds and new background games opt into `openCulture`. Tools also require the world's inventions setting. Existing saves, published research runs, recorded guides and the original teacher demonstration preserve their own rules. Replay carries the rule, the sound generator state and each resident's history. Coefficients, material properties and task interfaces are experimental assumptions. New materials and activities require additional simulation mechanics.

See the [one-year check on twelve islands](decision-islands/README.md#separate-one-year-culture-check) and the [regression tests](../tests/culture.test.mjs).
