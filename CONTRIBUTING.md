# Contributing to RSI-3D

[中文](CONTRIBUTING.zh-CN.md)

We welcome research questions and experiments across 3D vision. Gaussian Splatting is the first track. A new task can address any 3D representation or application.

## Propose a Task

Choose **Propose a Task** in GitHub Issues. Describe the problem, a useful improvement, what must stay fixed, and how a reviewer could test it on unseen data. A sketch is enough to start. Public code, data, a paper, an estimated GPU budget or an offer to reproduce the baseline are helpful when available. You can propose a task without supplying hardware.

For example, can a streaming mapper process 1,000 frames on a 24 GiB GPU without increasing trajectory error? A useful test could hold out complete routes and measure peak memory and trajectory error under the same input order.

The team reviews whether the question is useful, the starting point can be reproduced, the data can be used, and an independent test can distinguish a genuine improvement. A proposal opens a discussion. It does not reserve compute or guarantee a place in the benchmark.

## Share a Project

[Submission guide](open-research/submissions/README.md) · [Accepted community projects](open-research/community/README.md)

Choose **Share a Project** for an experiment you have already run. Keep the full study in your own project and link to a fixed revision. We welcome informative failures and negative results. A project can use its own evaluation protocol.

- Identify the baseline, evaluated code, model and agent framework, tools, prior work, development budget and human decisions. Include commands for setup, baseline, candidate and evaluation.
- Show paired measurements, units, hardware, inputs, seeds, variation, quality or resource constraints, failed checks and scope. Distinguish scene holdouts from held-out views of a development scene. Separate inner-loop and end-to-end timing.
- Provide machine-readable results and a redacted experiment history. Include at least one significant decision and its evidence, including failed or reverted attempts when applicable. Report changes to the evaluation protocol and which runs were repeated.
- Credit everyone involved and identify the licenses and display permissions for code, data and illustrations. Use public links. Remove credentials, personal information, private data and hidden evaluation inputs. Do not upload raw account logs or unlicensed assets.

The team may request clarifications or an independent reproduction. We distinguish author-reported measurements from independent checks. Accepted projects retain their authorship and link to the original implementation. The leaderboard has a separate evaluation process.

## Official benchmark

The RSI-3D team selects tasks, maintains the official baselines, freezes revisions and evaluation rules, and runs the hidden tests. For the Gaussian Splatting track, Dev uses seed 0. Replay uses seeds 1–3 on the same scenes. Only Test uses disjoint scenes. Community runs and replays cannot establish an official hidden-test result.

To report an evaluation issue, open a regular issue with the task, revision, minimal reproducer, expected behavior and observed behavior. Omit private inputs. For a code change, include the relevant test and document whether it affects existing scores.
