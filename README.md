# HDFS Reliability Lab

An interactive Stanford Probability for AI final project about estimating whether an observed HDFS block trace matches the dataset's anomaly label.

- **Research code, model and experiments:** [System Reliability and Failure Prediction](https://github.com/gagankishoreint-glitch/System-Reliability-and-Failure-Detection)
- **Website repository:** [HDFS Reliability Lab](https://github.com/gagankishoreint-glitch/HDFS-Reliability-Lab)

The website uses the exported logistic-regression model locally. It classifies observed traces; it does not predict future failures.

Run locally with `npm install` and `npm run dev`. Check the Stanford rules with `node tools/check.mjs`.

Thumbnail: `thumbnail/thumbnail.png`. The website files to submit are inside `app/`.
