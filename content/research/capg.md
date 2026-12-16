---
title: "Communication-Aware Potential Guidance (CAPG)"
layout: "capg"
description: "Master's research project: receiver-side corrections for a role-based particle swarm algorithm in multi-robot search under communication delay."
status: "P1 completed · P2 in progress"
---

<div class="ac-infobox">
<p><strong>Project.</strong> Master's research project (WQF7023), Universiti Malaya</p>
<p><strong>Supervisor.</strong> Dr Zati Hakim Azizul Hasan</p>
<p><strong>My role.</strong> Sole student researcher</p>
<p><strong>Status.</strong> Proposal phase completed; second phase in progress</p>
</div>

## 1. Overview

Robot teams that search by sharing reports must act on information that is already old when it arrives. This project analyses how communication delay disrupts a role-based particle swarm algorithm for multi-robot beacon search (PDML-PSO), and designs Communication-Aware Potential Guidance (CAPG), which corrects each robot's decisions according to the state of the information it holds and the role that information plays. CAPG changes neither message contents nor transmission schedules.

## 2. Problem and motivation

In cooperative beacon search, a team of robots locates a signal source in an unknown field from local readings and shared reports. Particle swarm optimisation suits such teams because each robot combines its own experience with information from its teammates. PDML-PSO adds roles: the best robots become *Elite*, robots that keep improving become *Potential*, and the remaining *Regular* robots follow Elite and Potential guides.

Multi-robot networks delay, drop and reorder reports. In PDML-PSO the age of a report affects a whole chain of decisions: who enters the Elite set, who stays eligible as a Potential guide, and where a Regular robot moves when it follows a guide. I implemented the algorithm in receiver-local form, where every robot classifies roles from its own view, and identified three failure modes that delay causes:

<figure class="ac-figure">
<img src="/images/capg-failures.svg" alt="Timeline of one robot's decision showing three failure modes: initial blackout before the first report arrives, mixed-time ranking against older teammate readings, and following a guide's outdated position" loading="lazy" width="960" height="300">
<figcaption><strong>Figure 1.</strong> Three ways in which delayed reports disrupt one robot's decision, in the order the robot meets them. Schematic, not to scale.</figcaption>
</figure>

1. **Initial blackout.** Before its first report arrives, a robot sees only itself, classifies itself as Elite and stays still.
2. **Mixed-time ranking.** A robot compares its current reading with teammates' older readings. If its own reading has improved since their reports were sent, it ranks itself too high.
3. **Stale guide positions.** A Regular robot moves towards the position its guide reported, which the guide has since left.

## 3. Contributions

- **Diagnosis.** Decision-level logs of a receiver-local PDML-PSO under delayed and lossy channels, which located the failure modes above.
- **Theory.** A proof that mixed-time self-ranking is biased in a fixed direction: a robot whose reading has risen since its teammates' reports were sent never ranks itself lower, and may rank itself higher, than a comparison on one time base allows. Under ideal communication the information-state layer is provably inactive, so CAPG coincides with its role-search base.
- **Method.** CAPG, a two-layer set of receiver-side corrections.
- **Evaluation.** Six prospective simulation studies with frozen protocols, each on previously unseen scenarios.

## 4. Algorithm architecture

<figure class="ac-figure">
<img src="/images/capg-layers.svg" alt="Block diagram of one receiving robot: incoming teammate reports with their ages pass through the information-state layer, then the role-search layer, then the motion update" loading="lazy" width="960" height="360">
<figcaption><strong>Figure 2.</strong> Simplified structure of CAPG for one receiving robot. The information-state layer acts only when reports are stale or missing; the role-search layer acts with or without delay.</figcaption>
</figure>

CAPG has two layers. **Information-state corrections** act only when reports are stale or missing, so they are inactive under ideal communication. **Role-search corrections** improve how the Potential and Elite roles search, with or without delay.

## 5. Key mechanisms

| Layer | Mechanism | Problem it addresses |
| --- | --- | --- |
| Information state | Blackout climbing | A robot with no reports yet climbs its own readings instead of standing still. |
| Information state | Time-referenced self-assessment | A robot assesses its own rank and Potential eligibility on the time base of the reports it holds. |
| Information state | Best-point resampling | A stalled Potential robot that leads the team returns to its best point. |
| Role search | Scale-invariant Potential ascent; Elite gradient climbing and memory refresh | Potential robots climb locally without depending on the signal's scale; Elites stop anchoring on an outdated best. |

## 6. Experimental methodology

- **Setting.** Ten robots in a 500 × 500 field with interference sources; one ideal channel and six restricted channels (fixed delays of 10–60 decisions, delay with 50% packet loss, and random delay).
- **Prospective evaluation.** In each of six studies, the protocol, the implementation and the analysis program were frozen before the evaluation scenarios were generated. Evaluation scenarios came from new keys that reproduced no development scenario.
- **Design.** Paired comparisons within scenarios; 95% bootstrap confidence intervals; hypotheses tested in a fixed sequence.
- **Comparators.** Receiver-local ports of RPSO, AERPSO and AR-GWOPSO, and the delay-handling methods DP-TDDM and age-based expiry ported to the same task.

## 7. Results

<div class="ac-note">Quantitative results, result figures and simulation videos will be added once they are cleared for release with my supervisor.</div>

## 8. Reproducibility

Every study used a frozen code version with a SHA-256 manifest, and results were checked by replaying runs. The code repository is currently private and will be released with the publication.

## 9. Status

| Status | Work |
| --- | --- |
| Completed | Diagnosis, CAPG design and six prospective simulation studies (research proposal phase) |
| In progress | Journal manuscript; diagnosis of role failures under range-limited communication |
| Planned | A simulation with at least five robots in ROS 2/Gazebo, and a measured gap between simulated decisions and their execution (subject to supervisor approval) |
| Future directions | Learning when to trust, predict or ignore stale information; sender-side scheduling; experiments on physical robots |
