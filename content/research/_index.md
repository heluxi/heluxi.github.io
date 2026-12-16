---
title: "Research"
layout: "research"
description: "Research statement: decision-making by robot teams when shared information is delayed, incomplete or out of date."
---

## Research statement

I study how autonomous agents should make decisions when the information they act on is delayed, incomplete or out of date.

Multi-robot teams coordinate by exchanging reports, but real networks delay, drop and reorder them. A robot therefore always acts on a picture of its teammates that is partly in the past. My research asks how a team of robots should act on such information: when a robot should trust a teammate's last report, when it should predict what has changed since, and when it should ignore the report and rely on its own observations.

In my master's research I studied one concrete version of this question. I showed that communication delay systematically biases how robots in a role-based particle swarm algorithm rank themselves, and designed a receiver-side correction method (CAPG) that was evaluated in frozen-protocol prospective simulation studies. I want to extend this line to range-limited communication, heterogeneous teams and physical robots.

## Related interests

- **Robot learning.** Learning such corrections instead of designing them by hand, for example multi-agent reinforcement learning that conditions on the age of the information each agent holds, and testing whether learned policies transfer from simulation to robots.
- **Simulation and reproducibility.** Fast, GPU-parallel simulation for evaluating multi-agent algorithms at scale, and evaluation pipelines whose results can be replayed exactly.

## Current project
