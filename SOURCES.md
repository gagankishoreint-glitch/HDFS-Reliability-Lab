# Sources

| Data or source | Where it came from | License / notes |
| --- | --- | --- |
| HDFS_v1 dataset | https://zenodo.org/records/8196385 and https://github.com/logpai/loghub | Follow the terms and license shown on the source record/repository. The site uses project-reported aggregate statistics; raw log data is not bundled. |
| Model parameters | `models/artifacts/hdfs_logistic_v1.json` in the user's System-Reliability project | User-provided project artifact; included locally as `app/model.json` for offline inference. |
| Evaluation and validation | `reports/api_evaluation_validation.json` and `docs/METHODOLOGY.md` in the user's project | User-provided project outputs; The website uses the verified API evaluation snapshot and its matching methodology table; a separate metrics CSV in the repository contains a different evaluation snapshot and is not used here. Results are reported, not independently rerun for this website. |
| Method and limitations | `docs/METHODOLOGY.md`, `docs/EXPERIMENTS.md`, `docs/REPRODUCIBILITY.md` in the user's project | User-provided research documentation. |
