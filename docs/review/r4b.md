# R4b — Ornament experiment (skipped)

The candidate generated 542 normal-mapped wall panels, plus friezes and shaft bracket detail, using eight original abstract motifs in a procedural relief atlas. The square-to-round column geometry incorporated carved collars and fluted shafts. The final column variants used the atlas on their curved surface, while all eight interactive hero niches retained their original sculptures and click targets. The full occupancy and obstruction block lists persisted throughout the experiment.

The 54 unit tests, lint and build passed. Final Chromium smoke reported 34 draw calls and 95,030 triangles at portrait S5, 34/93,034 at S6, and 22/61,496 at S7, with 27 stable pre-warmed programs. The final before/after contact sheets contain all 24 captures and were visually reviewed. The portraits showed legible carved details, but the central S7 region missed the required contrast metric after all three corrections.

| Shot | R0-relative Laplacian, portrait | R0-relative Laplacian, desktop |
| --- | ---: | ---: |
| S5 | 2.156× | 2.977× |
| S6 | 2.033× | 5.161× |
| S7 | 1.732× | 4.277× |

The required threshold was 2× for all six images. The final S7 portrait failed, so the candidate was reverted according to the autopilot failure policy. No R4b tag was created. The initial and corrected images, metrics and final candidate sheet are retained under `r4b/`. The final benchmark and release gates were not run for this failed candidate. Production code resumes from the previous passing R5a tag.
