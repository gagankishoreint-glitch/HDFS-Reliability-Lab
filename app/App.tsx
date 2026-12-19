import { useMemo, useState, type ChangeEvent } from 'react';
import model from './model.json';
import './App.css';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import resultsData from './data/research/results.json';
import scoreHistogram from './data/research/score_hist.json';
import reliabilityData from './data/research/reliability.json';
import sweepData from './data/research/sweep.json';
import splitData from './data/research/splits.json';
import signatureData from './data/research/signatures.json';
import manifestData from './data/research/MANIFEST.json';

type Feature = { name: string; label: string; group: string };

const features: Feature[] = [
  { name: 'event_receiving_block', label: 'Receiving block', group: 'Core transfer' },
  { name: 'event_block_map_updated', label: 'Block map updated', group: 'Core transfer' },
  { name: 'event_packetresponder_terminating', label: 'Packet responder ended', group: 'Core transfer' },
  { name: 'event_block_received', label: 'Block received', group: 'Core transfer' },
  { name: 'event_block_file_deletion', label: 'Block file deletion', group: 'Deletion' },
  { name: 'event_delete', label: 'Delete', group: 'Deletion' },
  { name: 'event_allocateBlock', label: 'Allocate block', group: 'Core transfer' },
  { name: 'event_block_served', label: 'Block served', group: 'Serving' },
  { name: 'event_block_serving_exception', label: 'Serving exception', group: 'Serving' },
  { name: 'event_block_verification_succeeded', label: 'Verification succeeded', group: 'Serving' },
  { name: 'event_block_transfer_received', label: 'Transfer received', group: 'Replication' },
  { name: 'event_transfer_thread_started', label: 'Transfer thread started', group: 'Replication' },
  { name: 'event_replication_request', label: 'Replication request', group: 'Replication' },
  { name: 'event_block_transmitted', label: 'Block transmitted', group: 'Replication' },
  { name: 'event_writeblock_exception', label: 'Write block exception', group: 'Exceptions' },
  { name: 'event_empty_packet_received', label: 'Empty packet received', group: 'Exceptions' },
  { name: 'event_unowned_block_registration_request', label: 'Unowned block registration', group: 'Registration' },
  { name: 'event_redundant_registration_request', label: 'Redundant registration', group: 'Registration' },
  { name: 'event_block_receiver_exception', label: 'Block receiver exception', group: 'Exceptions' },
  { name: 'event_packet_responder_interrupted', label: 'Packet responder interrupted', group: 'Exceptions' },
  { name: 'event_packetresponder_exception', label: 'Packet responder exception', group: 'Exceptions' },
  { name: 'event_block_file_offset_changed', label: 'Block file offset changed', group: 'Metadata' },
  { name: 'event_replication_timeout', label: 'Replication timeout', group: 'Exceptions' },
  { name: 'event_existing_block_detected', label: 'Existing block detected', group: 'Registration' },
  { name: 'event_block_transfer_failed', label: 'Block transfer failed', group: 'Exceptions' },
  { name: 'event_remove_from_needed_replications', label: 'Removed from needed replications', group: 'Replication' },
];

const empty: Record<string, number> = Object.fromEntries(features.map((feature) => [feature.name, 0]));

// No row-level feature dataset is bundled with this site. These are explicitly hypothetical profiles.
const profiles = [
  {
    name: 'Routine transfer (hypothetical)',
    description: 'A routine-looking trace with transfer activity and no exception events.',
    values: {
      event_receiving_block: 3,
      event_block_map_updated: 3,
      event_packetresponder_terminating: 3,
      event_block_received: 3,
      event_block_file_deletion: 2,
      event_delete: 2,
      event_allocateBlock: 1,
      event_block_served: 1,
      event_block_serving_exception: 1,
    },
  },
  {
    name: 'Deletion activity (hypothetical)',
    description: 'A trace emphasizing file deletion and delete events.',
    values: {
      event_receiving_block: 3,
      event_block_map_updated: 3,
      event_packetresponder_terminating: 3,
      event_block_received: 3,
      event_block_file_deletion: 4,
      event_delete: 4,
      event_allocateBlock: 1,
      event_block_served: 1,
      event_block_serving_exception: 1,
    },
  },
  {
    name: 'Exception-heavy trace (hypothetical)',
    description: 'A deliberately constructed example with several exception and timeout events.',
    values: {
      event_receiving_block: 3,
      event_block_map_updated: 3,
      event_packetresponder_terminating: 3,
      event_block_received: 3,
      event_block_file_deletion: 2,
      event_delete: 2,
      event_allocateBlock: 1,
      event_block_served: 1,
      event_block_serving_exception: 2,
      event_writeblock_exception: 1,
      event_empty_packet_received: 1,
      event_block_receiver_exception: 1,
      event_packetresponder_exception: 1,
      event_replication_timeout: 1,
      event_block_transfer_failed: 1,
    },
  },
] as const;

const threshold = model.decision_policy.threshold;
const evaluation = resultsData.evaluation;
const confusion = evaluation.confusion_matrix;

const percent = (value: number) => `${(value * 100).toFixed(2)}%`;

const scoreChartData = scoreHistogram.bins.map((bin) => ({
  range: `${bin.lower.toFixed(2)}–${bin.upper.toFixed(2)}`,
  normal: bin.normal,
  anomaly: bin.anomaly,
  normalShare: evaluation.actual_normal > 0 ? (bin.normal / evaluation.actual_normal) * 100 : 0,
  anomalyShare: evaluation.actual_anomaly > 0 ? (bin.anomaly / evaluation.actual_anomaly) * 100 : 0,
}));

const reliabilityChartData = reliabilityData.bins.map((bin) => ({
  bin: `Bin ${bin.bin}`,
  predicted: bin.mean_predicted_probability * 100,
  observed: bin.observed_anomaly_rate * 100,
  count: bin.count,
  anomalies: bin.anomalies,
  wilsonLower: bin.wilson_95_percent.lower * 100,
  wilsonUpper: bin.wilson_95_percent.upper * 100,
}));

const thresholdChartData = sweepData.rows.map((row) => ({
  threshold: row.threshold,
  precision: row.precision * 100,
  recall: row.recall * 100,
  f1: row.f1 * 100,
}));

const partitionRows = [
  { name: 'Training', ...splitData.partitions.train },
  { name: 'Calibration', ...splitData.partitions.calibration },
  { name: 'Evaluation', ...splitData.partitions.evaluation },
];

// Training-row maxima are unavailable: this website bundle contains model parameters, not the row-level training split.
const trainingMaxima: Record<string, number> = {};

function probability(values: Record<string, number>): number {
  const z = model.model_parameters.intercept+model.features.reduce((sum,name,i)=>sum+((values[name]-(model.preprocessing.means[i] as number))/(model.preprocessing.scales[i] as number))*(model.model_parameters.weights[i] as number),0);
  return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
}

function App() {
  const [counts, setCounts] = useState<Record<string, number>>({ ...empty, ...profiles[0].values });
  const [profile, setProfile] = useState<string>(profiles[0].name);
  const [group, setGroup] = useState('Core transfer');

  const p = useMemo(() => probability(counts), [counts]);
  const selectedProfile = profiles.find((item) => item.name === profile) ?? profiles[0];
  const isEdited = features.some(
    (feature) => (counts[feature.name] ?? 0) !== (selectedProfile.values[feature.name as keyof typeof selectedProfile.values] ?? 0),
  );
  const probabilityLabel = p > 0.9999 ? '>99.99%' : p < 0.0001 ? '<0.01%' : `${(p * 100).toFixed(2)}%`;
  const shown = features.filter((feature) => feature.group === group);

  const setFeature = (name: string, value: number) => {
    setCounts((previous) => ({ ...previous, [name]: Math.max(0, Math.min(100, value || 0)) }));
  };

  const loadProfile = (name: string) => {
    const selected = profiles.find((item) => item.name === name);
    if (selected) {
      setCounts({ ...empty, ...selected.values });
      setProfile(name);
    }
  };

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#overview">HDFS Reliability Lab</a>
        <nav aria-label="Main navigation">
          <a href="#overview">Overview</a>
          <a href="#dataset">Dataset</a>
          <a href="#method">Method</a>
          <a href="#results">Results</a>
          <a href="#explore">Explore</a>
          <a href="#limits">Limits</a>
          <a href="#reproducibility">Reproducibility</a>
          <a href="#references">References</a>
        </nav>
      </header>

      <main id="overview" className="page">
        <article className="paper">
          <p className="kicker">Probability for AI · Research project</p>
          <h1>HDFS Reliability Lab: Anomaly Probability from Log Events</h1>
          <p className="abstract">
            This project studies whether event counts from an observed HDFS block trace can estimate the dataset's
            anomaly label. A logistic regression model maps 26 standardized event-count features to a raw probability,
            with a decision threshold selected on a separate calibration split. On {evaluation.count.toLocaleString()}
            {' '}held-out blocks, the model achieved {percent(evaluation.precision)} precision and{' '}
            {percent(evaluation.recall)} recall, while its probabilities remain uncalibrated and its generalization
            limits are substantial.
          </p>

          <section aria-labelledby="question">
            <h2 id="question">Research question</h2>
            <p>
              How well can the frequency of recognized log-event types within an HDFS block trace distinguish blocks
              carrying the dataset's anomaly label from those labelled normal?
            </p>
            <p className="note">
              <strong>Scope.</strong> This is classification of observed traces, not prediction of future system
              failures.
            </p>
          </section>

          <section id="dataset" aria-labelledby="dataset-heading">
            <h2 id="dataset-heading">Dataset</h2>
            <p>
              The study uses LogHub HDFS_v1, a log dataset from a 203-node HDFS cluster. The raw source contains
              11,175,629 log records. The processed block-level dataset contains{' '}
              {splitData.total_blocks.toLocaleString()} block IDs: {splitData.class_counts.normal.toLocaleString()}
              {' '}labelled Normal and {splitData.class_counts.anomaly.toLocaleString()} labelled Anomaly. Each model
              input contains 26 recognized event-count features.
            </p>
            <p>
              Labels are dataset labels assigned using event-pattern rules; they are not independent confirmation of
              physical system failures.
            </p>
            <p className="source-line">
              Data: <a href="https://zenodo.org/records/8196385">LogHub HDFS_v1 · Zenodo record 8196385</a>.
            </p>
          </section>

          <section id="method" aria-labelledby="method-heading">
            <h2 id="method-heading">Method</h2>
            <p>
              For each block, recognized log events are counted. Each feature is standardized using training-set means
              and scales, then multiplied by its learned logistic-regression weight. The sigmoid maps the resulting
              linear score to a value between zero and one.
            </p>
            <figure>
              <div className="equationDisplay">P(anomaly | x) = σ(b + Σ wᵢ · (xᵢ − μᵢ) / sᵢ)</div>
              <figcaption>
                Figure 1. Logistic regression probability model. The means μᵢ and scales sᵢ are fitted on the training
                split; b and wᵢ are the learned intercept and weights.
              </figcaption>
            </figure>
            <p id="model-equation">
              The interactive explorer uses the same exported parameters and feature order in <code>model.json</code>.
              The output is a raw logistic probability, not a calibrated probability.
            </p>
          </section>

          <section id="results" aria-labelledby="results-heading">
            <h2 id="results-heading">Results</h2>
            <p>
              The evaluation split contains {evaluation.count.toLocaleString()} held-out blocks, including{' '}
              {evaluation.actual_anomaly.toLocaleString()} actual anomalies. The decision threshold was selected on the
              separate calibration split and then frozen before evaluation.
            </p>
            <p>{resultsData.interpretation}</p>

            <table>
              <caption>Table 1. Evaluation metrics on the held-out split.</caption>
              <thead>
                <tr>
                  <th scope="col">Metric</th>
                  <th scope="col">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Precision</th><td>{percent(evaluation.precision)}</td></tr>
                <tr><th scope="row">Recall</th><td>{percent(evaluation.recall)}</td></tr>
                <tr><th scope="row">F1 score</th><td>{evaluation.f1.toFixed(4)}</td></tr>
                <tr><th scope="row">Brier score</th><td>{evaluation.brier_score.toFixed(8)}</td></tr>
                <tr><th scope="row">Log loss</th><td>{evaluation.log_loss.toFixed(8)}</td></tr>
                <tr>
                  <th scope="row">Average precision (tie-corrected)</th>
                  <td>{evaluation.average_precision_tie_corrected.toFixed(8)}</td>
                </tr>
                <tr>
                  <th scope="row">Average precision (grouped-step)</th>
                  <td>{evaluation.average_precision_grouped_step.toFixed(8)}</td>
                </tr>
                <tr><th scope="row">Evaluation blocks</th><td>{evaluation.count.toLocaleString()}</td></tr>
                <tr><th scope="row">Frozen threshold</th><td>{evaluation.threshold.toFixed(12)}</td></tr>
              </tbody>
            </table>

            <p>
              The primary average-precision result is tie-corrected. The grouped-step calculation is reported
              separately because the two methods can differ when many observations share identical scores.
            </p>

            <table>
              <caption>Table 2. Confusion matrix at the frozen threshold.</caption>
              <thead>
                <tr>
                  <th scope="col">Actual class</th>
                  <th scope="col">Predicted anomaly</th>
                  <th scope="col">Predicted normal</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Anomaly</th>
                  <td>{confusion.TP.toLocaleString()} (true positive)</td>
                  <td className="warning">{confusion.FN.toLocaleString()} (false negative)</td>
                </tr>
                <tr>
                  <th scope="row">Normal</th>
                  <td>{confusion.FP.toLocaleString()} (false positive)</td>
                  <td>{confusion.TN.toLocaleString()} (true negative)</td>
                </tr>
              </tbody>
            </table>
            <p>
              At this operating threshold, the model identifies {confusion.TP.toLocaleString()} anomalous blocks and
              misses {confusion.FN.toLocaleString()}.
            </p>

            <h3>Prediction score distribution</h3>
            <p>
              These histograms group evaluation scores into fixed-width intervals. The first preserves the observed
              class counts; the second normalizes each class to 100% so the score-distribution shapes can be compared
              despite the dataset's class imbalance. Neither chart shows future failure risk.
            </p>
            <figure>
              <div
                className="chartFrame chartFrame--histogram"
                role="img"
                aria-label="Histogram of evaluation score counts, separated by actual Normal and Anomaly labels"
                style={{ width: '100%', height: 390 }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreChartData} margin={{ top: 8, right: 18, left: 12, bottom: 78 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="range"
                      interval={4}
                      angle={-35}
                      textAnchor="end"
                      height={88}
                      tick={{ fontSize: 16 }}
                      tickMargin={12}
                    />
                    <YAxis width={76} tick={{ fontSize: 16 }} tickFormatter={(value: number) => value.toLocaleString()} />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [Number(value).toLocaleString(), String(name)]}
                    />
                    <Legend verticalAlign="top" align="center" height={32} />
                    <Bar dataKey="normal" name="Normal" stackId="a" fill="#1F3A5F" />
                    <Bar dataKey="anomaly" name="Anomaly" stackId="a" fill="#A31F34" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <figcaption>
                Figure 2. Evaluation score counts. Normal observations dominate the count scale because they are the
                majority class; use the normalized companion chart to compare distribution shapes.
              </figcaption>
            </figure>

            <figure>
              <div
                className="chartFrame chartFrame--histogram"
                role="img"
                aria-label="Within-class percentage of Normal and Anomaly evaluation scores across the same score intervals"
                style={{ width: '100%', height: 390 }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreChartData} margin={{ top: 8, right: 18, left: 12, bottom: 78 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="range"
                      interval={4}
                      angle={-35}
                      textAnchor="end"
                      height={88}
                      tick={{ fontSize: 16 }}
                      tickMargin={12}
                    />
                    <YAxis
                      width={76}
                      tick={{ fontSize: 16 }}
                      domain={[0, 'auto']}
                      tickFormatter={(value: number) => `${value}%`}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [`${Number(value).toFixed(2)}%`, String(name)]}
                    />
                    <Legend verticalAlign="top" align="center" height={32} />
                    <Bar dataKey="normalShare" name="Share of Normal scores" fill="#1F3A5F" />
                    <Bar dataKey="anomalyShare" name="Share of Anomaly scores" fill="#A31F34" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <figcaption>
                Figure 3. Within-class score distribution. Each class is normalized independently: the bars for all
                Normal bins sum to 100%, and the bars for all Anomaly bins sum to 100%. This view compares score shapes,
                not class prevalence.
              </figcaption>
            </figure>

            <h3>Reliability analysis</h3>
            <p>
              Reliability is evaluated with tie-preserving approximately equal-frequency bins. Observations with
              identical prediction scores remain in the same bin, so bin sizes can differ substantially.
            </p>
            <p>
              Expected calibration error (ECE):{' '}
              <strong>{percent(reliabilityData.expected_calibration_error)}</strong>. This summary is calculated on
              this held-out partition only; it does not mean that the model has been calibrated.
            </p>
            <figure>
              <div
                className="chartFrame"
                role="img"
                aria-label="Mean predicted probability compared with observed anomaly rate across reliability bins"
                style={{ width: '100%', height: 320 }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={reliabilityChartData} margin={{ top: 10, right: 20, left: 15, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="bin" tick={{ fontSize: 16 }} />
                    <YAxis domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} />
                    <Tooltip
                      content={(props) => {
                        const { active, payload, label } = props;
                        if (!active || !payload || payload.length === 0) return null;
                        const point = payload[0].payload as {
                          count: number;
                          anomalies: number;
                          wilsonLower: number;
                          wilsonUpper: number;
                        };
                        return (
                          <div className="chartTooltip">
                            <strong>{String(label)}</strong>
                            <span>Observations (n): {point.count.toLocaleString()}</span>
                            <span>Anomalies: {point.anomalies.toLocaleString()}</span>
                            <span>95% Wilson interval: {point.wilsonLower.toFixed(3)}–{point.wilsonUpper.toFixed(3)}%</span>
                            {payload.map((entry) => (
                              <span key={String(entry.dataKey)}>
                                {String(entry.name)}: {Number(entry.value).toFixed(3)}%
                              </span>
                            ))}
                          </div>
                        );
                      }}
                    />
                    <Legend />
                    <Line
                      type="linear"
                      dataKey="predicted"
                      name="Mean predicted probability"
                      stroke="#1F3A5F"
                      strokeWidth={2}
                    />
                    <Line
                      type="linear"
                      dataKey="observed"
                      name="Observed anomaly rate"
                      stroke="#A31F34"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <figcaption>
                Figure 4. Mean predicted probability versus observed anomaly rate. The values are shown as percentages;
                the original JSON also contains 95% Wilson intervals for observed rates.
              </figcaption>
            </figure>

            <table>
              <caption>Table 3. Reliability-bin counts and observed-rate intervals.</caption>
              <thead>
                <tr>
                  <th scope="col">Bin</th>
                  <th scope="col">Observations</th>
                  <th scope="col">Anomalies</th>
                  <th scope="col">Mean predicted</th>
                  <th scope="col">Observed rate</th>
                  <th scope="col">95% Wilson interval</th>
                </tr>
              </thead>
              <tbody>
                {reliabilityData.bins.map((bin) => (
                  <tr key={bin.bin}>
                    <th scope="row">{bin.bin}</th>
                    <td>{bin.count.toLocaleString()}</td>
                    <td>{bin.anomalies.toLocaleString()}</td>
                    <td>{percent(bin.mean_predicted_probability)}</td>
                    <td>{percent(bin.observed_anomaly_rate)}</td>
                    <td>
                      {percent(bin.wilson_95_percent.lower)}–{percent(bin.wilson_95_percent.upper)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3>Threshold analysis</h3>
            <p>
              This descriptive sweep shows how precision, recall and F1 vary across thresholds on the evaluation split.
              It is not used to choose or retune the operating threshold; that threshold was selected on calibration
              data before evaluation.
            </p>
            <figure>
              <div
                className="chartFrame"
                role="img"
                aria-label="Precision, recall and F1 across evaluation thresholds, with the frozen threshold marked"
                style={{ width: '100%', height: 320 }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={thresholdChartData} margin={{ top: 10, right: 25, left: 15, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      dataKey="threshold"
                      domain={[0, 1]}
                      tickFormatter={(value: number) => value.toFixed(1)}
                    />
                    <YAxis domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} />
                    <Tooltip
                      labelFormatter={(value: unknown) => `Threshold: ${Number(value).toFixed(4)}`}
                      formatter={(value: unknown) => `${Number(value).toFixed(2)}%`}
                    />
                    <Legend />
                    <ReferenceLine
                      x={threshold}
                      stroke="#A31F34"
                      strokeDasharray="5 5"
                      label="Frozen threshold"
                    />
                    <Line type="linear" dataKey="precision" name="Precision" stroke="#1F3A5F" dot={false} />
                    <Line type="linear" dataKey="recall" name="Recall" stroke="#A31F34" dot={false} />
                    <Line type="linear" dataKey="f1" name="F1" stroke="#39836B" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <figcaption>
                Figure 5. Evaluation threshold sweep. The vertical marker indicates the threshold chosen using
                calibration data and frozen before held-out evaluation.
              </figcaption>
            </figure>

            <h3>Dataset partitions</h3>
            <table>
              <caption>Table 4. Dataset partition sizes and class counts.</caption>
              <thead>
                <tr>
                  <th scope="col">Partition</th>
                  <th scope="col">Normal</th>
                  <th scope="col">Anomaly</th>
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {partitionRows.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td>{row.normal.toLocaleString()}</td>
                    <td>{row.anomaly.toLocaleString()}</td>
                    <td>{row.total.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section id="explore" aria-labelledby="explore-heading">
            <h2 id="explore-heading">Interactive model</h2>
            <p>
              Choose one of the three hypothetical profiles, then adjust event counts. No row-level feature dataset is
              included with this website, so these examples are not presented as observed records.
            </p>
            <div className="profilePicker">
              <label htmlFor="profile">Example profile</label>
              <select id="profile" value={profile} onChange={(event: ChangeEvent<HTMLSelectElement>) => loadProfile(event.target.value)}>
                {profiles.map((item) => (
                  <option key={item.name} value={item.name}>{item.name}</option>
                ))}
              </select>
              <p>{isEdited ? `Custom counts, edited from ${selectedProfile.name}` : selectedProfile.description}</p>
            </div>

            <div className="explorer">
              <div className="controls">
                <div className="controlHeading">
                  <h3>Event counts per block</h3>
                </div>
                <button type="button" className="textButton resetLink" onClick={() => loadProfile(profiles[0].name)}>
                  Reset to first profile
                </button>
                <p className="rangeAvailability">
                  Training-range warnings are unavailable because row-level training data is not included in this
                  website bundle.
                </p>
                <div className="groupTabs" role="group" aria-label="Feature category">
                  {['Core transfer', 'Deletion', 'Serving', 'Replication', 'Exceptions', 'Registration', 'Metadata'].map(
                    (name) => (
                      <button
                        type="button"
                        key={name}
                        aria-pressed={group === name}
                        className={group === name ? 'selected' : ''}
                        onClick={() => setGroup(name)}
                      >
                        {name}
                      </button>
                    ),
                  )}
                </div>
                <div className="featureList">
                  {shown.map((feature) => {
                    const value = counts[feature.name] ?? 0;
                    return (
                      <div className="featureControl" key={feature.name}>
                        <label htmlFor={`${feature.name}-number`}>{feature.label}</label>
                        <div className="inputPair">
                          <input
                            id={`${feature.name}-number`}
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={value}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => setFeature(feature.name, Number(event.target.value))}
                          />
                          <input
                            aria-label={`${feature.label} slider`}
                            type="range"
                            min="0"
                            max="100"
                            step="1"
                            value={value}
                            aria-valuetext={`${value} ${feature.label} events`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => setFeature(feature.name, Number(event.target.value))}
                          />
                        </div>
                        {trainingMaxima[feature.name] !== undefined && value > trainingMaxima[feature.name] && (
                          <p className="rangeWarning">Outside the range observed in training</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <aside className="prediction" aria-live="polite">
                <h3>Model output</h3>
                <p className="probability">{probabilityLabel}</p>
                <p>Raw probability</p>
                <dl>
                  <div>
                    <dt>Frozen threshold</dt>
                    <dd>{threshold.toFixed(6)}</dd>
                  </div>
                  <div>
                    <dt>Predicted label</dt>
                    <dd className={p >= threshold ? 'warning' : ''}>{p >= threshold ? 'Anomaly' : 'Normal'}</dd>
                  </div>
                </dl>
                <p className="calibrationNote">Raw logistic output, not calibrated.</p>
              </aside>
            </div>
            <p className="formulaOnce">
              <a href="#model-equation">See the logistic regression equation in the method section.</a>
            </p>
          </section>

          <section id="limits" aria-labelledby="limits-heading">
            <h2 id="limits-heading">Limitations</h2>
            <ul>
              <li>
                <strong>Proxy labels:</strong> the model predicts labels assigned by event-pattern rules, not
                independently verified physical failures.
              </li>
              <li><strong>No future prediction:</strong> inputs describe already observed block traces.</li>
              <li>
                <strong>Limited generalization:</strong> the evaluation uses different block IDs, but{' '}
                {signatureData.signatures_present_in_multiple_partitions} of {signatureData.unique_signature_count}{' '}
                event signatures overlap across splits. Unseen signatures and independent clusters were not tested.
              </li>
              <li>
                <strong>Uncalibrated probabilities:</strong> the exported artifact applies no calibration step. A low
                Brier score alone does not establish calibration.
              </li>
              <li>
                <strong>Threshold trade-off:</strong> {confusion.FN.toLocaleString()} anomalies were missed at the
                selected threshold.
              </li>
            </ul>
          </section>

          <section id="reproducibility" aria-labelledby="repro-heading">
            <h2 id="repro-heading">Reproducibility</h2>
            <p>
              The data split contains {splitData.partitions.train.total.toLocaleString()} training blocks,{' '}
              {splitData.partitions.calibration.total.toLocaleString()} calibration blocks and{' '}
              {splitData.partitions.evaluation.total.toLocaleString()} evaluation blocks. Feature means and scales
              were learned from training data. The threshold {evaluation.threshold.toFixed(12)} was selected by{' '}
              {evaluation.threshold_selection.objective} on the calibration partition and frozen before held-out
              evaluation.
            </p>
            <p>
              The model-artifact parity check compared{' '}
              {evaluation.probability_parity.compared_predictions.toLocaleString()} evaluation predictions. The
              maximum absolute probability difference was{' '}
              {evaluation.probability_parity.maximum_absolute_difference_from_model_artifact.toExponential(3)}.
              {' '}This verifies implementation consistency, not independent predictive validity.
            </p>
            <p>
              The signature analysis found {signatureData.unique_signature_count} distinct 26-bit event-presence
              signatures, with {signatureData.signatures_present_in_multiple_partitions} present in more than one
              partition. Signature overlap is allowed by the block-ID-based partitioning strategy.
            </p>
            <p>
              Evidence source revision: <code>{manifestData.source_revision}</code>.
            </p>
            <p>Evidence generated: <code>{manifestData.generated_at_utc}</code>.</p>
            <p>
              Canonical baseline enforced: {manifestData.canonical_baseline_enforced ? 'Yes' : 'No'}.
            </p>
            <p>
              Raw log text exported: {manifestData.privacy.raw_log_text_exported ? 'Yes' : 'No'}; block IDs exported:{' '}
              {manifestData.privacy.block_ids_exported ? 'Yes' : 'No'}; row-level predictions exported:{' '}
              {manifestData.privacy.row_level_predictions_exported ? 'Yes' : 'No'}.
            </p>
            <p>
              Model parameters and preprocessing values are included in the local <code>app/model.json</code> artifact.
              Aggregate evaluation evidence is imported from the local <code>app/data/research/</code> JSON files.
            </p>
          </section>

          <section id="references" aria-labelledby="references-heading">
            <h2 id="references-heading">References</h2>
            <ol>
              <li>
                LogHub. <em>HDFS_v1 Dataset</em>.{' '}
                <a href="https://zenodo.org/records/8196385">Zenodo record 8196385</a>. Consult the source record for
                dataset terms and license.
              </li>
              <li>
                Project artifacts: model parameters, evaluation metrics, split manifest and API parity outputs supplied
                with the research project.
              </li>
              <li>
                Website evidence exports: aggregate-only metrics, score histogram, threshold sweep, tie-preserving
                reliability bins, signatures, split summary and export manifest generated by the research repository.
              </li>
            </ol>
          </section>
        </article>

        <footer>
          <span>HDFS Reliability Lab · Probability for AI</span>
          <a href="#overview">Back to top</a>
        </footer>
      </main>
    </>
  );
}

export default App;