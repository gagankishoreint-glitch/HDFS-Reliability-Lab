import {useMemo, useState} from 'react';
import model from './model.json';
import './App.css';

type Feature = {name:string; label:string; group:string};
const features:Feature[] = [
  {name:'event_receiving_block',label:'Receiving block',group:'Core transfer'},
  {name:'event_block_map_updated',label:'Block map updated',group:'Core transfer'},
  {name:'event_packetresponder_terminating',label:'Packet responder ended',group:'Core transfer'},
  {name:'event_block_received',label:'Block received',group:'Core transfer'},
  {name:'event_block_file_deletion',label:'Block file deletion',group:'Deletion'},
  {name:'event_delete',label:'Delete',group:'Deletion'},
  {name:'event_allocateBlock',label:'Allocate block',group:'Core transfer'},
  {name:'event_block_served',label:'Block served',group:'Serving'},
  {name:'event_block_serving_exception',label:'Serving exception',group:'Serving'},
  {name:'event_block_verification_succeeded',label:'Verification succeeded',group:'Serving'},
  {name:'event_block_transfer_received',label:'Transfer received',group:'Replication'},
  {name:'event_transfer_thread_started',label:'Transfer thread started',group:'Replication'},
  {name:'event_replication_request',label:'Replication request',group:'Replication'},
  {name:'event_block_transmitted',label:'Block transmitted',group:'Replication'},
  {name:'event_writeblock_exception',label:'Write block exception',group:'Exceptions'},
  {name:'event_empty_packet_received',label:'Empty packet received',group:'Exceptions'},
  {name:'event_unowned_block_registration_request',label:'Unowned block registration',group:'Registration'},
  {name:'event_redundant_registration_request',label:'Redundant registration',group:'Registration'},
  {name:'event_block_receiver_exception',label:'Block receiver exception',group:'Exceptions'},
  {name:'event_packet_responder_interrupted',label:'Packet responder interrupted',group:'Exceptions'},
  {name:'event_packetresponder_exception',label:'Packet responder exception',group:'Exceptions'},
  {name:'event_block_file_offset_changed',label:'Block file offset changed',group:'Metadata'},
  {name:'event_replication_timeout',label:'Replication timeout',group:'Exceptions'},
  {name:'event_existing_block_detected',label:'Existing block detected',group:'Registration'},
  {name:'event_block_transfer_failed',label:'Block transfer failed',group:'Exceptions'},
  {name:'event_remove_from_needed_replications',label:'Removed from needed replications',group:'Replication'},
];
const empty:Record<string,number> = Object.fromEntries(features.map(f=>[f.name,0]));
// No row-level feature dataset is bundled with this site. These are explicitly hypothetical profiles.
const profiles = [
  {name:'Routine transfer (hypothetical)',description:'A routine-looking trace with transfer activity and no exception events.',values:{event_receiving_block:3,event_block_map_updated:3,event_packetresponder_terminating:3,event_block_received:3,event_block_file_deletion:2,event_delete:2,event_allocateBlock:1,event_block_served:1,event_block_serving_exception:1}},
  {name:'Deletion activity (hypothetical)',description:'A trace emphasizing file deletion and delete events.',values:{event_receiving_block:3,event_block_map_updated:3,event_packetresponder_terminating:3,event_block_received:3,event_block_file_deletion:4,event_delete:4,event_allocateBlock:1,event_block_served:1,event_block_serving_exception:1}},
  {name:'Exception-heavy trace (hypothetical)',description:'A deliberately constructed example with several exception and timeout events.',values:{event_receiving_block:3,event_block_map_updated:3,event_packetresponder_terminating:3,event_block_received:3,event_block_file_deletion:2,event_delete:2,event_allocateBlock:1,event_block_served:1,event_block_serving_exception:2,event_writeblock_exception:1,event_empty_packet_received:1,event_block_receiver_exception:1,event_packetresponder_exception:1,event_replication_timeout:1,event_block_transfer_failed:1}},
] as const;
const threshold = model.decision_policy.threshold;
// Training-row maxima are unavailable: this website bundle contains model parameters, not the row-level training split.
const trainingMaxima:Record<string,number> = {};
function probability(values:Record<string,number>):number {
  const z=model.model_parameters.intercept+model.features.reduce((sum,name,i)=>sum+((values[name]-(model.preprocessing.means[i] as number))/(model.preprocessing.scales[i] as number))*(model.model_parameters.weights[i] as number),0);
  return z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
}
function App(){
  const [counts,setCounts]=useState<Record<string,number>>({...empty,...profiles[0].values});
  const [profile,setProfile]=useState(profiles[0].name);
  const [group,setGroup]=useState('Core transfer');
  const p=useMemo(()=>probability(counts),[counts]);
  const selectedProfile=profiles.find(item=>item.name===profile)??profiles[0];
  const isEdited=features.some(feature=>(counts[feature.name]??0)!==(selectedProfile.values[feature.name]??0));
  const probabilityLabel=p>0.9999?'>99.99%':p<0.0001?'<0.01%':`${(p*100).toFixed(2)}%`;
  const shown=features.filter(f=>f.group===group);
  const setFeature=(name:string,value:number)=>setCounts(prev=>({...prev,[name]:Math.max(0,Math.min(100,value||0))}));
  const loadProfile=(name:string)=>{const selected=profiles.find(item=>item.name===name);if(selected){setCounts({...empty,...selected.values});setProfile(name);}};
  return <>
    <header className="topbar"><a className="brand" href="#overview">HDFS Reliability Lab</a><nav aria-label="Main navigation"><a href="#overview">Overview</a><a href="#dataset">Dataset</a><a href="#method">Method</a><a href="#results">Results</a><a href="#explore">Explore</a><a href="#limits">Limits</a><a href="#references">References</a></nav></header>
    <main id="overview" className="page"><article className="paper">
      <p className="kicker">Probability for AI · Research project</p>
      <h1>HDFS Reliability Lab: Anomaly Probability from Log Events</h1>
      <p className="abstract">This project studies whether event counts from an observed HDFS block trace can estimate the dataset's anomaly label. A logistic regression model maps 26 standardized event-count features to a raw probability, with a decision threshold selected on a separate calibration split. On 86,260 held-out blocks, the model achieved 96.02% precision and 71.65% recall, while its probabilities remain uncalibrated and its generalization limits are substantial.</p>
      <section aria-labelledby="question"><h2 id="question">Research question</h2><p>How well can the frequency of recognized log-event types within an HDFS block trace distinguish blocks carrying the dataset's anomaly label from those labelled normal?</p><p className="note"><strong>Scope.</strong> This is classification of observed traces, not prediction of future system failures.</p></section>
      <section id="dataset" aria-labelledby="dataset-heading"><h2 id="dataset-heading">Dataset</h2><p>The study uses LogHub HDFS_v1, a log dataset from a 203-node HDFS cluster. The raw source contains 11,175,629 log records. The processed block-level dataset contains 575,061 block IDs: 558,223 labelled Normal and 16,838 labelled Anomaly. Each model input contains 26 recognized event-count features.</p><p>Labels are dataset labels assigned using event-pattern rules; they are not independent confirmation of physical system failures.</p><p className="source-line">Data: <a href="https://zenodo.org/records/8196385">LogHub HDFS_v1 · Zenodo record 8196385</a>.</p></section>
      <section id="method" aria-labelledby="method-heading"><h2 id="method-heading">Method</h2><p>For each block, recognized log events are counted. Each feature is standardized using training-set means and scales, then multiplied by its learned logistic-regression weight. The sigmoid maps the resulting linear score to a value between zero and one.</p><figure><div className="equationDisplay">P(anomaly | x) = σ(b + Σ wᵢ · (xᵢ − μᵢ) / sᵢ)</div><figcaption>Figure 1. Logistic regression probability model. The means μᵢ and scales sᵢ are fitted on the training split; b and wᵢ are the learned intercept and weights.</figcaption></figure><p id="model-equation">The interactive explorer uses the same exported parameters and feature order in <code>model.json</code>. The output is a raw logistic probability, not a calibrated probability.</p></section>
      <section id="results" aria-labelledby="results-heading"><h2 id="results-heading">Results</h2><p>The evaluation split contains 86,260 held-out blocks, including 2,526 actual anomalies. The decision threshold was selected by maximum F1 on the separate calibration split and then frozen before evaluation.</p><table><caption>Table 1. Evaluation metrics on the held-out split.</caption><thead><tr><th scope="col">Metric</th><th scope="col">Value</th></tr></thead><tbody><tr><th scope="row">Precision</th><td>96.02%</td></tr><tr><th scope="row">Recall</th><td>71.65%</td></tr><tr><th scope="row">F1 score</th><td>0.8207</td></tr><tr><th scope="row">Brier score</th><td>0.00939181</td></tr><tr><th scope="row">Log loss</th><td>0.05006569</td></tr><tr><th scope="row">Average precision</th><td>0.74135432</td></tr><tr><th scope="row">Held-out blocks</th><td>86,260</td></tr></tbody></table>
      <table><caption>Table 2. Confusion matrix at the frozen threshold (0.224421).</caption><thead><tr><th scope="col">Actual class</th><th scope="col">Predicted anomaly</th><th scope="col">Predicted normal</th></tr></thead><tbody><tr><th scope="row">Anomaly</th><td>1,810 (true positive)</td><td className="warning">716 (false negative)</td></tr><tr><th scope="row">Normal</th><td>75 (false positive)</td><td>83,659 (true negative)</td></tr></tbody></table><p>The model identifies most flagged blocks correctly, but misses 716 anomalies at this operating threshold.</p></section>
      <section id="explore" aria-labelledby="explore-heading"><h2 id="explore-heading">Interactive model</h2><p>Choose one of the three hypothetical profiles, then adjust event counts. No row-level feature dataset is included with this website, so these examples are not presented as observed records.</p>
        <div className="profilePicker"><label htmlFor="profile">Example profile</label><select id="profile" value={profile} onChange={e=>loadProfile(e.target.value)}>{profiles.map(item=><option key={item.name} value={item.name}>{item.name}</option>)}</select><p>{isEdited?`Custom counts, edited from ${selectedProfile.name}`:selectedProfile.description}</p></div>
        <div className="explorer"><div className="controls"><div className="controlHeading"><h3>Event counts per block</h3></div><button type="button" className="textButton resetLink" onClick={()=>loadProfile(profiles[0].name)}>Reset to first profile</button><p className="rangeAvailability">Training-range warnings are unavailable because row-level training data is not included in this website bundle.</p><div className="groupTabs" role="group" aria-label="Feature category">{['Core transfer','Deletion','Serving','Replication','Exceptions','Registration','Metadata'].map(name=><button type="button" key={name} aria-pressed={group===name} className={group===name?'selected':''} onClick={()=>setGroup(name)}>{name}</button>)}</div><div className="featureList">{shown.map(feature=>{const value=counts[feature.name]??0;return <div className="featureControl" key={feature.name}><label htmlFor={`${feature.name}-number`}>{feature.label}</label><div className="inputPair"><input id={`${feature.name}-number`} type="number" min="0" max="100" step="1" value={value} onChange={e=>setFeature(feature.name,Number(e.target.value))}/><input aria-label={`${feature.label} slider`} type="range" min="0" max="100" step="1" value={value} aria-valuetext={`${value} ${feature.label} events`} onChange={e=>setFeature(feature.name,Number(e.target.value))}/></div>{trainingMaxima[feature.name]!==undefined&&value>trainingMaxima[feature.name]&&<p className="rangeWarning">Outside the range observed in training</p>}</div>;})}</div></div>
          <aside className="prediction" aria-live="polite"><h3>Model output</h3><p className="probability">{probabilityLabel}</p><p>Raw probability</p><dl><div><dt>Frozen threshold</dt><dd>{threshold.toFixed(6)}</dd></div><div><dt>Predicted label</dt><dd className={p>=threshold?'warning':''}>{p>=threshold?'Anomaly':'Normal'}</dd></div></dl><p className="calibrationNote">Raw logistic output, not calibrated.</p></aside>
        </div>
        <p className="formulaOnce"><a href="#model-equation">See the logistic regression equation in the method section.</a></p>
      </section>
      <section id="limits" aria-labelledby="limits-heading"><h2 id="limits-heading">Limitations</h2><ul><li><strong>Proxy labels:</strong> the model predicts labels assigned by event-pattern rules, not independently verified physical failures.</li><li><strong>No future prediction:</strong> inputs describe already observed block traces.</li><li><strong>Limited generalization:</strong> the evaluation uses different block IDs, but 65 of 92 event signatures overlap across splits. Unseen signatures and independent clusters were not tested.</li><li><strong>Uncalibrated probabilities:</strong> the exported artifact applies no calibration step. A low Brier score alone does not establish calibration.</li><li><strong>Threshold trade-off:</strong> 716 anomalies were missed at the selected threshold.</li></ul></section>
      <section id="reproducibility" aria-labelledby="repro-heading"><h2 id="repro-heading">Reproducibility</h2><p>The data split contains 402,542 training blocks, 86,259 calibration blocks and 86,260 evaluation blocks. Feature means and scales were learned from training data. The threshold 0.2244212418383229 was selected by maximum calibration F1 and frozen before held-out evaluation.</p><p>An API parity check compared all 86,260 evaluation blocks with offline inference and reported zero probability or label mismatches (maximum absolute probability difference approximately 4.97 × 10⁻¹³). This verifies implementation consistency, not independent predictive validity.</p><p>Model parameters and preprocessing values are included in the local <code>app/model.json</code> artifact.</p></section>
      <section id="references" aria-labelledby="references-heading"><h2 id="references-heading">References</h2><ol><li>LogHub. <em>HDFS_v1 Dataset</em>. <a href="https://zenodo.org/records/8196385">Zenodo record 8196385</a>. Consult the source record for dataset terms and license.</li><li>Project artifacts: model parameters, evaluation metrics, split manifest and API parity outputs supplied with the research project.</li></ol></section>
    </article><footer><span>HDFS Reliability Lab · Probability for AI</span><a href="#overview">Back to top</a></footer></main>
  </>;
}
export default App;
