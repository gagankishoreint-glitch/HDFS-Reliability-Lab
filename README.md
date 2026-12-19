# HDFS Reliability Lab

**Live site:** https://hdfs-reliability-lab.vercel.app/

An interactive research microsite for a Stanford Probability for AI final project. It examines whether an observed HDFS block trace matches the dataset's anomaly label using a locally executed logistic-regression model.

The project focuses on probabilistic classification of observed traces. It does **not** forecast future failures or establish that an anomaly label corresponds to a physical system failure. Reported evaluation results describe the documented held-out dataset and should be read alongside the methodology and limitations on the site.

## Project links

- **Live research site:** https://hdfs-reliability-lab.vercel.app/
- **Research code, model and experiments:** https://github.com/gagankishoreint-glitch/System-Reliability-and-Failure-Detection
- **Website source:** https://github.com/gagankishoreint-glitch/HDFS-Reliability-Lab

## Run locally

```bash
npm install
npm run dev
```

## Checks

```bash
node tools/check.mjs
node tools/test-model.mjs
npm run build
```

The interactive model runs in the browser using the checked-in `app/model.json` artifact. No runtime API or external inference service is required.

## Topics

`hdfs` `reliability` `anomaly-detection` `log-analysis` `machine-learning` `logistic-regression` `probability` `react` `vite` `research`
